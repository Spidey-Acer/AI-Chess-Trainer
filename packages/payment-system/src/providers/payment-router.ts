import {
  PaymentProvider,
  PaymentMethodType,
  PaymentProcessingConfiguration,
  PaymentProviderConfig,
  PaymentRoutingRule,
  RoutingCondition,
  RetryConfiguration,
  Payment,
  PaymentMethod
} from '../types';
import { Decimal } from 'decimal.js';

export interface PaymentRequest {
  amount: Decimal;
  currency: string;
  paymentMethodId: string;
  userId: string;
  organizationId?: string;
  description: string;
  metadata?: Record<string, any>;
  idempotencyKey: string;
}

export interface PaymentResponse {
  success: boolean;
  payment?: Payment;
  error?: PaymentError;
  requiresAction?: boolean;
  actionData?: any;
  provider: PaymentProvider;
  processingTime: number;
}

export interface PaymentError {
  code: string;
  message: string;
  type: 'card_error' | 'invalid_request' | 'authentication_error' | 'rate_limit' | 'provider_error';
  retryable: boolean;
  suggestedAction?: string;
}

export interface ProviderCapabilities {
  supportedMethods: PaymentMethodType[];
  supportedCurrencies: string[];
  supportedRegions: string[];
  features: {
    recurring: boolean;
    marketplace: boolean;
    disputes: boolean;
    refunds: boolean;
    partialRefunds: boolean;
    webhooks: boolean;
    fraud: boolean;
  };
  limits: {
    minAmount: Decimal;
    maxAmount: Decimal;
    dailyLimit: Decimal;
    monthlyLimit: Decimal;
  };
}

export interface ProcessingMetrics {
  provider: PaymentProvider;
  successRate: number;
  averageResponseTime: number;
  errorRates: Record<string, number>;
  volumeProcessed: Decimal;
  cost: {
    total: Decimal;
    percentage: number;
    fixed: Decimal;
  };
  lastUpdated: Date;
}

export class PaymentRouter {
  private readonly providers: Map<PaymentProvider, PaymentProviderInterface>;
  private readonly config: PaymentProcessingConfiguration;
  private readonly metricsCollector: PaymentMetricsCollector;
  private readonly cache: PaymentCacheService;
  private readonly logger: PaymentLogger;

  constructor(
    providers: Map<PaymentProvider, PaymentProviderInterface>,
    config: PaymentProcessingConfiguration,
    metricsCollector: PaymentMetricsCollector,
    cache: PaymentCacheService,
    logger: PaymentLogger
  ) {
    this.providers = providers;
    this.config = config;
    this.metricsCollector = metricsCollector;
    this.cache = cache;
    this.logger = logger;
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const startTime = Date.now();
    const transactionId = this.generateTransactionId();

    try {
      // Step 1: Get payment method details
      const paymentMethod = await this.getPaymentMethod(request.paymentMethodId);

      // Step 2: Select optimal provider
      const selectedProvider = await this.selectProvider(request, paymentMethod);

      // Step 3: Check for duplicate processing
      const duplicateCheck = await this.checkDuplicatePayment(request.idempotencyKey);
      if (duplicateCheck.found) {
        return duplicateCheck.response;
      }

      // Step 4: Pre-process validation
      await this.validatePaymentRequest(request, paymentMethod);

      // Step 5: Process with selected provider
      let response = await this.processWithProvider(
        selectedProvider,
        request,
        paymentMethod,
        transactionId
      );

      // Step 6: Handle provider-specific responses
      response = await this.handleProviderResponse(response, request, selectedProvider);

      // Step 7: Cache successful result
      if (response.success) {
        await this.cache.set(request.idempotencyKey, response, 300); // 5 minutes
      }

      // Step 8: Update metrics
      await this.metricsCollector.recordPayment(selectedProvider, response, Date.now() - startTime);

      // Step 9: Log transaction
      await this.logger.logPayment(transactionId, request, response, selectedProvider);

      return response;

    } catch (error) {
      // Step 10: Handle system errors
      const errorResponse = await this.handleSystemError(error, request, transactionId);

      // Step 11: Log error
      await this.logger.logError(transactionId, request, error);

      return errorResponse;
    }
  }

  async retryFailedPayment(
    originalPaymentId: string,
    retryReason: string
  ): Promise<PaymentResponse> {
    const originalPayment = await this.getPayment(originalPaymentId);

    if (!originalPayment) {
      throw new Error('Original payment not found');
    }

    // Check retry eligibility
    const retryConfig = this.config.retryLogic;
    if (!this.isRetryEligible(originalPayment, retryConfig)) {
      throw new Error('Payment is not eligible for retry');
    }

    // Create retry request
    const retryRequest: PaymentRequest = {
      amount: originalPayment.amount,
      currency: originalPayment.currency,
      paymentMethodId: originalPayment.paymentMethodId,
      userId: originalPayment.userId,
      organizationId: originalPayment.organizationId,
      description: `Retry: ${originalPayment.description}`,
      metadata: {
        ...originalPayment.metadata,
        retryOf: originalPaymentId,
        retryReason,
        retryAttempt: (originalPayment.metadata?.retryAttempt || 0) + 1
      },
      idempotencyKey: `retry_${originalPaymentId}_${Date.now()}`
    };

    return await this.processPayment(retryRequest);
  }

  async selectProvider(
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): Promise<PaymentProvider> {
    // Step 1: Filter eligible providers
    const eligibleProviders = await this.getEligibleProviders(request, paymentMethod);

    if (eligibleProviders.length === 0) {
      throw new Error('No eligible payment providers found');
    }

    // Step 2: Apply routing rules
    const routedProvider = await this.applyRoutingRules(
      request,
      paymentMethod,
      eligibleProviders
    );

    if (routedProvider) {
      return routedProvider;
    }

    // Step 3: Select based on performance metrics
    const metricsBasedProvider = await this.selectByMetrics(eligibleProviders, request);

    if (metricsBasedProvider) {
      return metricsBasedProvider;
    }

    // Step 4: Fallback to default provider
    return this.getDefaultProvider(eligibleProviders);
  }

  private async getEligibleProviders(
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): Promise<PaymentProvider[]> {
    const eligible: PaymentProvider[] = [];

    for (const [provider, config] of this.getProviderConfigs()) {
      // Check if provider is enabled
      if (!config.enabled) {
        continue;
      }

      // Check payment method support
      if (!config.methods.includes(paymentMethod.type)) {
        continue;
      }

      // Check currency support
      const capabilities = await this.getProviderCapabilities(provider);
      if (!capabilities.supportedCurrencies.includes(request.currency)) {
        continue;
      }

      // Check amount limits
      if (request.amount.lessThan(capabilities.limits.minAmount) ||
          request.amount.greaterThan(capabilities.limits.maxAmount)) {
        continue;
      }

      // Check geographic restrictions
      if (request.organizationId) {
        const orgRegion = await this.getOrganizationRegion(request.organizationId);
        if (!capabilities.supportedRegions.includes(orgRegion)) {
          continue;
        }
      }

      // Check daily/monthly limits
      const usage = await this.getProviderUsage(provider);
      if (usage.daily.plus(request.amount).greaterThan(config.limits.daily) ||
          usage.monthly.plus(request.amount).greaterThan(config.limits.monthly)) {
        continue;
      }

      eligible.push(provider);
    }

    return eligible;
  }

  private async applyRoutingRules(
    request: PaymentRequest,
    paymentMethod: PaymentMethod,
    eligibleProviders: PaymentProvider[]
  ): Promise<PaymentProvider | null> {
    const routingRules = this.config.routing
      .filter(rule => rule.enabled)
      .sort((a, b) => b.priority - a.priority);

    for (const rule of routingRules) {
      if (!eligibleProviders.includes(rule.provider)) {
        continue;
      }

      const conditionsMet = await this.evaluateRoutingConditions(
        rule.conditions,
        request,
        paymentMethod
      );

      if (conditionsMet) {
        return rule.provider;
      }
    }

    return null;
  }

  private async evaluateRoutingConditions(
    conditions: RoutingCondition[],
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): Promise<boolean> {
    for (const condition of conditions) {
      const value = this.extractConditionValue(condition.type, request, paymentMethod);
      const result = this.evaluateCondition(condition, value);

      if (!result) {
        return false;
      }
    }

    return true;
  }

  private extractConditionValue(
    type: string,
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): any {
    switch (type) {
      case 'amount':
        return request.amount.toNumber();
      case 'currency':
        return request.currency;
      case 'payment_method':
        return paymentMethod.type;
      case 'region':
        return paymentMethod.details.country;
      case 'risk_score':
        return paymentMethod.metadata.riskScore;
      case 'customer_tier':
        return request.metadata?.customerTier;
      default:
        return null;
    }
  }

  private evaluateCondition(condition: RoutingCondition, value: any): boolean {
    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'not_equals':
        return value !== condition.value;
      case 'greater_than':
        return value > condition.value;
      case 'less_than':
        return value < condition.value;
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(value);
      case 'not_in':
        return Array.isArray(condition.value) && !condition.value.includes(value);
      default:
        return false;
    }
  }

  private async selectByMetrics(
    providers: PaymentProvider[],
    request: PaymentRequest
  ): Promise<PaymentProvider | null> {
    const metrics = await Promise.all(
      providers.map(provider => this.metricsCollector.getMetrics(provider))
    );

    // Calculate score for each provider
    const scoredProviders = providers.map((provider, index) => {
      const metric = metrics[index];
      const score = this.calculateProviderScore(metric, request);
      return { provider, score };
    });

    // Sort by score (highest first)
    scoredProviders.sort((a, b) => b.score - a.score);

    return scoredProviders.length > 0 ? scoredProviders[0].provider : null;
  }

  private calculateProviderScore(metric: ProcessingMetrics, request: PaymentRequest): number {
    // Weighted scoring algorithm
    const successWeight = 0.4;
    const speedWeight = 0.3;
    const costWeight = 0.3;

    const successScore = metric.successRate;
    const speedScore = Math.max(0, 100 - metric.averageResponseTime / 10); // Penalize slow responses
    const costScore = Math.max(0, 100 - metric.cost.percentage * 10); // Penalize high costs

    return (successScore * successWeight) +
           (speedScore * speedWeight) +
           (costScore * costWeight);
  }

  private async processWithProvider(
    provider: PaymentProvider,
    request: PaymentRequest,
    paymentMethod: PaymentMethod,
    transactionId: string
  ): Promise<PaymentResponse> {
    const providerInstance = this.providers.get(provider);

    if (!providerInstance) {
      throw new Error(`Provider ${provider} not initialized`);
    }

    try {
      // Convert to provider-specific format
      const providerRequest = await this.convertToProviderFormat(
        provider,
        request,
        paymentMethod
      );

      // Process payment
      const providerResponse = await providerInstance.processPayment(providerRequest);

      // Convert response back to standard format
      return await this.convertFromProviderFormat(provider, providerResponse);

    } catch (error) {
      return this.handleProviderError(provider, error, request);
    }
  }

  private async handleProviderResponse(
    response: PaymentResponse,
    request: PaymentRequest,
    provider: PaymentProvider
  ): Promise<PaymentResponse> {
    if (response.requiresAction) {
      // Handle 3D Secure, bank redirects, etc.
      return await this.handlePaymentAction(response, request, provider);
    }

    if (!response.success && this.shouldRetryWithDifferentProvider(response)) {
      // Try with next best provider
      return await this.retryWithFallbackProvider(request, provider);
    }

    return response;
  }

  private async retryWithFallbackProvider(
    request: PaymentRequest,
    excludeProvider: PaymentProvider
  ): Promise<PaymentResponse> {
    const paymentMethod = await this.getPaymentMethod(request.paymentMethodId);
    const eligibleProviders = (await this.getEligibleProviders(request, paymentMethod))
      .filter(p => p !== excludeProvider);

    if (eligibleProviders.length === 0) {
      throw new Error('No fallback providers available');
    }

    const fallbackProvider = await this.selectByMetrics(eligibleProviders, request);

    if (!fallbackProvider) {
      throw new Error('Could not select fallback provider');
    }

    const transactionId = this.generateTransactionId();
    return await this.processWithProvider(fallbackProvider, request, paymentMethod, transactionId);
  }

  // Utility methods
  private generateTransactionId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getDefaultProvider(providers: PaymentProvider[]): PaymentProvider {
    // Return highest priority provider
    const configs = this.getProviderConfigs();
    let highestPriority = -1;
    let defaultProvider = providers[0];

    for (const provider of providers) {
      const config = configs.get(provider);
      if (config && config.priority > highestPriority) {
        highestPriority = config.priority;
        defaultProvider = provider;
      }
    }

    return defaultProvider;
  }

  private getProviderConfigs(): Map<PaymentProvider, PaymentProviderConfig> {
    const configMap = new Map<PaymentProvider, PaymentProviderConfig>();
    for (const providerConfig of this.config.providers) {
      configMap.set(providerConfig.provider, providerConfig);
    }
    return configMap;
  }

  // Additional methods would be implemented here...
  private async getPaymentMethod(paymentMethodId: string): Promise<PaymentMethod> { return {} as PaymentMethod; }
  private async checkDuplicatePayment(idempotencyKey: string): Promise<any> { return { found: false }; }
  private async validatePaymentRequest(request: PaymentRequest, paymentMethod: PaymentMethod): Promise<void> {}
  private async getProviderCapabilities(provider: PaymentProvider): Promise<ProviderCapabilities> { return {} as ProviderCapabilities; }
  private async getOrganizationRegion(organizationId: string): Promise<string> { return 'US'; }
  private async getProviderUsage(provider: PaymentProvider): Promise<any> { return { daily: new Decimal(0), monthly: new Decimal(0) }; }
  private async handleSystemError(error: any, request: PaymentRequest, transactionId: string): Promise<PaymentResponse> { return {} as PaymentResponse; }
  private async getPayment(paymentId: string): Promise<Payment> { return {} as Payment; }
  private isRetryEligible(payment: Payment, config: RetryConfiguration): boolean { return true; }
  private async convertToProviderFormat(provider: PaymentProvider, request: PaymentRequest, paymentMethod: PaymentMethod): Promise<any> { return {}; }
  private async convertFromProviderFormat(provider: PaymentProvider, response: any): Promise<PaymentResponse> { return {} as PaymentResponse; }
  private handleProviderError(provider: PaymentProvider, error: any, request: PaymentRequest): PaymentResponse { return {} as PaymentResponse; }
  private async handlePaymentAction(response: PaymentResponse, request: PaymentRequest, provider: PaymentProvider): Promise<PaymentResponse> { return response; }
  private shouldRetryWithDifferentProvider(response: PaymentResponse): boolean { return false; }
}

// Supporting interfaces and classes
export interface PaymentProviderInterface {
  processPayment(request: any): Promise<any>;
  createPaymentMethod(request: any): Promise<any>;
  refundPayment(paymentId: string, amount?: Decimal): Promise<any>;
  getPaymentStatus(paymentId: string): Promise<any>;
}

export interface PaymentMetricsCollector {
  recordPayment(provider: PaymentProvider, response: PaymentResponse, processingTime: number): Promise<void>;
  getMetrics(provider: PaymentProvider): Promise<ProcessingMetrics>;
}

export interface PaymentCacheService {
  set(key: string, value: any, ttl: number): Promise<void>;
  get(key: string): Promise<any>;
  delete(key: string): Promise<void>;
}

export interface PaymentLogger {
  logPayment(transactionId: string, request: PaymentRequest, response: PaymentResponse, provider: PaymentProvider): Promise<void>;
  logError(transactionId: string, request: PaymentRequest, error: any): Promise<void>;
}

export {
  PaymentRequest,
  PaymentResponse,
  PaymentError,
  ProviderCapabilities,
  ProcessingMetrics
};