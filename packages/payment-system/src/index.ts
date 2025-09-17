export { SubscriptionManager } from './core/subscription-manager';
export { PaymentRouter } from './providers/payment-router';
export { RevenueEngine } from './billing/revenue-engine';

export * from './types';

export type {
  SubscriptionChangeRequest,
  SubscriptionCreationRequest,
  BillingCycleResult,
  BillingError,
  UsageCharge,
  Proration,
  ProrationCalculation,
  SubscriptionAnalytics,
  UsagePattern,
  EngagementMetric,
  PaymentBehaviorMetric
} from './core/subscription-manager';

export type {
  PaymentRequest,
  PaymentResponse,
  PaymentError,
  ProviderCapabilities,
  ProcessingMetrics,
  PaymentProviderInterface,
  PaymentMetricsCollector,
  PaymentCacheService,
  PaymentLogger
} from './providers/payment-router';

export type {
  RevenueConfiguration,
  TaxConfiguration,
  RegionalTaxRate,
  VATSettings,
  CrossBorderRule,
  SalesTaxSettings,
  RevenueRecognitionRule,
  PerformanceObligation,
  ContractModification,
  RevenueRecognitionEntry,
  JournalEntry,
  ChurnAnalysis,
  ChurnReason,
  ChurnCause,
  ChurnPrediction,
  RiskFactor,
  ExpansionAnalysis,
  ExpansionOpportunity
} from './billing/revenue-engine';