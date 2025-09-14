import { ExplanationRequest } from './claude-client';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

export interface CostLimits {
  dailyLimit: number;        // Daily spending limit in dollars
  monthlyLimit: number;      // Monthly spending limit in dollars
  perRequestLimit: number;   // Maximum cost per single request in dollars
  userTierLimits: {          // Limits based on subscription tier
    free: number;            // Daily limit for free users
    basic: number;           // Daily limit for basic users
    pro: number;             // Daily limit for pro users
    enterprise: number;      // Daily limit for enterprise users
  };
}

export interface OptimizationSettings {
  enableTokenOptimization: boolean;
  maxPromptLength: number;
  maxResponseTokens: number;
  priorityLevels: {
    high: number;    // High priority requests (mistakes, urgent help)
    normal: number;  // Normal priority requests (general explanations)
    low: number;     // Low priority requests (casual questions)
  };
  adaptiveSettings: {
    enableAdaptiveLimits: boolean;
    costThresholdForReduction: number; // When to start reducing token usage
    minTokensPerRequest: number;       // Minimum tokens to maintain quality
  };
}

export class TokenCostManager {
  private dailyUsage = 0;
  private monthlyUsage = 0;
  private requestCount = 0;
  private lastResetDate = new Date().toDateString();
  private lastMonthlyReset = new Date().getMonth();

  constructor(
    private limits: CostLimits,
    private settings: OptimizationSettings
  ) {
    this.loadUsageFromStorage();
  }

  private loadUsageFromStorage(): void {
    try {
      const today = new Date().toDateString();
      const currentMonth = new Date().getMonth();

      // Reset daily usage if new day
      if (this.lastResetDate !== today) {
        this.dailyUsage = 0;
        this.lastResetDate = today;
        this.saveUsageToStorage();
      }

      // Reset monthly usage if new month
      if (this.lastMonthlyReset !== currentMonth) {
        this.monthlyUsage = 0;
        this.lastMonthlyReset = currentMonth;
        this.saveUsageToStorage();
      }
    } catch (error) {
      console.warn('Failed to load usage from storage:', error);
    }
  }

  private saveUsageToStorage(): void {
    try {
      const usage = {
        dailyUsage: this.dailyUsage,
        monthlyUsage: this.monthlyUsage,
        requestCount: this.requestCount,
        lastResetDate: this.lastResetDate,
        lastMonthlyReset: this.lastMonthlyReset,
      };

      // In a real app, this would save to persistent storage
      // For now, we'll use in-memory storage
    } catch (error) {
      console.warn('Failed to save usage to storage:', error);
    }
  }

  canMakeRequest(userTier: string, priority: 'high' | 'normal' | 'low' = 'normal'): {
    allowed: boolean;
    reason?: string;
    suggestedDelay?: number;
  } {
    // Check daily limits
    const userDailyLimit = this.limits.userTierLimits[userTier as keyof typeof this.limits.userTierLimits]
      || this.limits.userTierLimits.free;

    if (this.dailyUsage >= Math.min(this.limits.dailyLimit, userDailyLimit)) {
      return {
        allowed: false,
        reason: 'Daily cost limit reached',
        suggestedDelay: this.getTimeUntilReset('daily'),
      };
    }

    // Check monthly limits
    if (this.monthlyUsage >= this.limits.monthlyLimit) {
      return {
        allowed: false,
        reason: 'Monthly cost limit reached',
        suggestedDelay: this.getTimeUntilReset('monthly'),
      };
    }

    // Check priority-based throttling for high usage days
    if (this.dailyUsage > userDailyLimit * 0.8) {
      const priorityThreshold = this.settings.priorityLevels[priority];
      if (this.dailyUsage > userDailyLimit * priorityThreshold) {
        return {
          allowed: false,
          reason: `${priority} priority requests temporarily limited`,
          suggestedDelay: 3600, // 1 hour
        };
      }
    }

    return { allowed: true };
  }

  private getTimeUntilReset(type: 'daily' | 'monthly'): number {
    const now = new Date();

    if (type === 'daily') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      return Math.floor((tomorrow.getTime() - now.getTime()) / 1000);
    } else {
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      return Math.floor((nextMonth.getTime() - now.getTime()) / 1000);
    }
  }

  optimizeRequest(request: ExplanationRequest, userTier: string): {
    maxTokens: number;
    reducedComplexity: boolean;
    optimizationApplied: string[];
  } {
    const optimizations: string[] = [];
    let maxTokens = this.settings.maxResponseTokens;
    let reducedComplexity = false;

    // Get current usage percentage
    const userDailyLimit = this.limits.userTierLimits[userTier as keyof typeof this.limits.userTierLimits]
      || this.limits.userTierLimits.free;
    const usagePercentage = this.dailyUsage / userDailyLimit;

    // Apply adaptive token reduction based on usage
    if (this.settings.adaptiveSettings.enableAdaptiveLimits &&
        usagePercentage > this.settings.adaptiveSettings.costThresholdForReduction) {

      const reductionFactor = Math.min(0.5, usagePercentage - 0.7); // Reduce by up to 50%
      maxTokens = Math.max(
        Math.floor(maxTokens * (1 - reductionFactor)),
        this.settings.adaptiveSettings.minTokensPerRequest
      );
      optimizations.push(`Reduced max tokens by ${Math.floor(reductionFactor * 100)}%`);
    }

    // Optimize based on request type and complexity
    switch (request.type) {
      case 'move':
        if (usagePercentage > 0.8) {
          maxTokens = Math.min(maxTokens, 300);
          optimizations.push('Simplified move explanation');
          reducedComplexity = true;
        }
        break;

      case 'position':
        if (usagePercentage > 0.7) {
          maxTokens = Math.min(maxTokens, 500);
          optimizations.push('Focused position analysis');
          reducedComplexity = true;
        }
        break;

      case 'opening':
        // Opening explanations are valuable, reduce less aggressively
        if (usagePercentage > 0.9) {
          maxTokens = Math.min(maxTokens, 600);
          optimizations.push('Condensed opening explanation');
        }
        break;

      case 'tactical':
        // Tactical analysis is high priority, preserve quality
        if (usagePercentage > 0.95) {
          maxTokens = Math.min(maxTokens, 400);
          optimizations.push('Concise tactical analysis');
        }
        break;
    }

    // User tier adjustments
    switch (userTier) {
      case 'free':
        maxTokens = Math.min(maxTokens, 200);
        optimizations.push('Free tier token limit');
        reducedComplexity = true;
        break;
      case 'basic':
        maxTokens = Math.min(maxTokens, 400);
        break;
      case 'pro':
        // Pro users get full quality unless severely over budget
        break;
      case 'enterprise':
        // Enterprise users get maximum quality
        maxTokens = this.settings.maxResponseTokens;
        break;
    }

    return {
      maxTokens,
      reducedComplexity,
      optimizationApplied: optimizations,
    };
  }

  recordUsage(usage: TokenUsage, userTier: string): void {
    this.dailyUsage += usage.estimatedCost;
    this.monthlyUsage += usage.estimatedCost;
    this.requestCount++;

    this.saveUsageToStorage();

    // Log usage patterns for optimization
    this.logUsagePattern(usage, userTier);
  }

  private logUsagePattern(usage: TokenUsage, userTier: string): void {
    const pattern = {
      timestamp: Date.now(),
      userTier,
      tokenEfficiency: usage.outputTokens / usage.inputTokens,
      costPerToken: usage.estimatedCost / usage.totalTokens,
      requestSize: usage.inputTokens,
    };

    // In a real implementation, this would be sent to analytics
    console.debug('Usage pattern:', pattern);
  }

  getUsageSummary(): {
    daily: { used: number; limit: number; percentage: number };
    monthly: { used: number; limit: number; percentage: number };
    requestCount: number;
    averageCostPerRequest: number;
    projectedMonthlyCost: number;
  } {
    const dailyPercentage = (this.dailyUsage / this.limits.dailyLimit) * 100;
    const monthlyPercentage = (this.monthlyUsage / this.limits.monthlyLimit) * 100;

    // Project monthly cost based on current daily average
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const dayOfMonth = new Date().getDate();
    const projectedMonthlyCost = (this.monthlyUsage / dayOfMonth) * daysInMonth;

    return {
      daily: {
        used: this.dailyUsage,
        limit: this.limits.dailyLimit,
        percentage: dailyPercentage,
      },
      monthly: {
        used: this.monthlyUsage,
        limit: this.limits.monthlyLimit,
        percentage: monthlyPercentage,
      },
      requestCount: this.requestCount,
      averageCostPerRequest: this.requestCount > 0 ? this.monthlyUsage / this.requestCount : 0,
      projectedMonthlyCost,
    };
  }

  getCostEstimate(inputTokens: number, outputTokens: number): number {
    // Claude 3.5 Sonnet pricing (approximate)
    const inputCostPer1k = 0.003; // $3 per 1M tokens
    const outputCostPer1k = 0.015; // $15 per 1M tokens

    return (inputTokens / 1000 * inputCostPer1k) + (outputTokens / 1000 * outputCostPer1k);
  }

  updateLimits(newLimits: Partial<CostLimits>): void {
    this.limits = { ...this.limits, ...newLimits };
  }

  updateSettings(newSettings: Partial<OptimizationSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
  }

  resetDailyUsage(): void {
    this.dailyUsage = 0;
    this.lastResetDate = new Date().toDateString();
    this.saveUsageToStorage();
  }

  resetMonthlyUsage(): void {
    this.monthlyUsage = 0;
    this.lastMonthlyReset = new Date().getMonth();
    this.saveUsageToStorage();
  }
}

export const getDefaultCostLimits = (): CostLimits => ({
  dailyLimit: 5.00,        // $5 per day
  monthlyLimit: 100.00,    // $100 per month
  perRequestLimit: 0.50,   // $0.50 per request
  userTierLimits: {
    free: 1.00,           // $1 per day for free users
    basic: 3.00,          // $3 per day for basic users
    pro: 10.00,           // $10 per day for pro users
    enterprise: 50.00,    // $50 per day for enterprise users
  },
});

export const getDefaultOptimizationSettings = (): OptimizationSettings => ({
  enableTokenOptimization: true,
  maxPromptLength: 3000,
  maxResponseTokens: 1000,
  priorityLevels: {
    high: 0.95,    // Allow high priority requests until 95% of limit
    normal: 0.85,  // Allow normal requests until 85% of limit
    low: 0.70,     // Allow low priority requests until 70% of limit
  },
  adaptiveSettings: {
    enableAdaptiveLimits: true,
    costThresholdForReduction: 0.70, // Start reducing at 70% of daily limit
    minTokensPerRequest: 100,        // Minimum to maintain basic quality
  },
});