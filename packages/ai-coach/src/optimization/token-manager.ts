import { z } from "zod";

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
  timestamp: number;
}

export interface TokenLimits {
  dailyLimit: number;
  monthlyLimit: number;
  perRequestLimit: number;
  burstLimit: number;
  windowSizeMs: number;
}

export interface TokenBudget {
  userId: string;
  dailyUsed: number;
  monthlyUsed: number;
  dailyLimit: number;
  monthlyLimit: number;
  lastResetDaily: number;
  lastResetMonthly: number;
}

export interface OptimizationSettings {
  enableCache: boolean;
  enableCompression: boolean;
  maxPromptLength: number;
  responseQuality: "fast" | "balanced" | "comprehensive";
  adaptiveComplexity: boolean;
  tokenSavingMode: boolean;
}

const TokenUsageSchema = z.object({
  promptTokens: z.number(),
  completionTokens: z.number(),
  totalTokens: z.number(),
  cost: z.number(),
  timestamp: z.number()
});

const TokenBudgetSchema = z.object({
  userId: z.string(),
  dailyUsed: z.number(),
  monthlyUsed: z.number(),
  dailyLimit: z.number(),
  monthlyLimit: z.number(),
  lastResetDaily: z.number(),
  lastResetMonthly: z.number()
});

export class TokenManager {
  private static readonly PRICING = {
    "claude-3-sonnet": {
      input: 0.003, // per 1K tokens
      output: 0.015 // per 1K tokens
    },
    "claude-3-haiku": {
      input: 0.00025,
      output: 0.00125
    },
    "claude-3-opus": {
      input: 0.015,
      output: 0.075
    }
  };

  private static readonly DEFAULT_LIMITS: TokenLimits = {
    dailyLimit: 50000,
    monthlyLimit: 1000000,
    perRequestLimit: 4000,
    burstLimit: 10000,
    windowSizeMs: 3600000 // 1 hour
  };

  private budgets = new Map<string, TokenBudget>();
  private usageHistory = new Map<string, TokenUsage[]>();
  private requestQueue = new Map<string, { timestamp: number; tokens: number }[]>();

  constructor(
    private limits: TokenLimits = TokenManager.DEFAULT_LIMITS
  ) {}

  /**
   * Check if user can make a request with given token estimate
   */
  async canMakeRequest(
    userId: string,
    estimatedTokens: number,
    model: keyof typeof TokenManager.PRICING = "claude-3-sonnet"
  ): Promise<{
    allowed: boolean;
    reason?: string;
    waitTimeMs?: number;
    suggestion?: string;
  }> {
    const budget = await this.getUserBudget(userId);

    // Check daily limit
    if (budget.dailyUsed + estimatedTokens > budget.dailyLimit) {
      const resetTime = this.getNextDailyReset(budget.lastResetDaily);
      return {
        allowed: false,
        reason: "Daily token limit exceeded",
        waitTimeMs: resetTime - Date.now(),
        suggestion: "Try using a more concise prompt or wait for daily reset"
      };
    }

    // Check monthly limit
    if (budget.monthlyUsed + estimatedTokens > budget.monthlyLimit) {
      const resetTime = this.getNextMonthlyReset(budget.lastResetMonthly);
      return {
        allowed: false,
        reason: "Monthly token limit exceeded",
        waitTimeMs: resetTime - Date.now(),
        suggestion: "Consider upgrading your plan or optimizing your requests"
      };
    }

    // Check per-request limit
    if (estimatedTokens > this.limits.perRequestLimit) {
      return {
        allowed: false,
        reason: "Single request token limit exceeded",
        suggestion: `Break down your request into smaller parts (max ${this.limits.perRequestLimit} tokens)`
      };
    }

    // Check burst limits
    const burstCheck = this.checkBurstLimit(userId, estimatedTokens);
    if (!burstCheck.allowed) {
      return burstCheck;
    }

    return { allowed: true };
  }

  /**
   * Record token usage for a completed request
   */
  async recordUsage(
    userId: string,
    usage: Omit<TokenUsage, "timestamp">,
    model: keyof typeof TokenManager.PRICING = "claude-3-sonnet"
  ): Promise<void> {
    const tokenUsage: TokenUsage = {
      ...usage,
      timestamp: Date.now()
    };

    // Update usage history
    if (!this.usageHistory.has(userId)) {
      this.usageHistory.set(userId, []);
    }
    this.usageHistory.get(userId)!.push(tokenUsage);

    // Update budget
    const budget = await this.getUserBudget(userId);
    budget.dailyUsed += usage.totalTokens;
    budget.monthlyUsed += usage.totalTokens;

    this.budgets.set(userId, budget);

    // Clean old usage history
    this.cleanOldUsageHistory(userId);
  }

  /**
   * Estimate tokens for a prompt
   */
  estimateTokens(prompt: string, includeResponse: boolean = true): number {
    // Rough estimation: ~4 characters per token for English text
    const promptTokens = Math.ceil(prompt.length / 4);
    const responseTokens = includeResponse ? Math.ceil(promptTokens * 0.3) : 0;
    return promptTokens + responseTokens;
  }

  /**
   * Calculate cost for token usage
   */
  calculateCost(
    usage: Omit<TokenUsage, "cost" | "timestamp">,
    model: keyof typeof TokenManager.PRICING = "claude-3-sonnet"
  ): number {
    const pricing = TokenManager.PRICING[model];
    const inputCost = (usage.promptTokens / 1000) * pricing.input;
    const outputCost = (usage.completionTokens / 1000) * pricing.output;
    return inputCost + outputCost;
  }

  /**
   * Get optimization recommendations for a prompt
   */
  getOptimizationRecommendations(
    prompt: string,
    userExperience: string,
    currentSettings: OptimizationSettings
  ): {
    optimizedPrompt?: string;
    recommendedModel?: keyof typeof TokenManager.PRICING;
    settings?: Partial<OptimizationSettings>;
    estimatedSavings?: number;
  } {
    const originalTokens = this.estimateTokens(prompt);
    const recommendations: any = {};

    // Prompt optimization
    if (prompt.length > 2000) {
      const optimizedPrompt = this.optimizePrompt(prompt, userExperience);
      const optimizedTokens = this.estimateTokens(optimizedPrompt);

      if (optimizedTokens < originalTokens * 0.8) {
        recommendations.optimizedPrompt = optimizedPrompt;
        recommendations.estimatedSavings = originalTokens - optimizedTokens;
      }
    }

    // Model recommendation
    if (originalTokens < 1000 && !prompt.includes("comprehensive")) {
      recommendations.recommendedModel = "claude-3-haiku";
    }

    // Settings optimization
    if (currentSettings.responseQuality === "comprehensive" && originalTokens > 3000) {
      recommendations.settings = {
        responseQuality: "balanced" as const,
        enableCompression: true
      };
    }

    return recommendations;
  }

  /**
   * Get user's current token budget
   */
  async getUserBudget(userId: string): Promise<TokenBudget> {
    let budget = this.budgets.get(userId);

    if (!budget) {
      budget = {
        userId,
        dailyUsed: 0,
        monthlyUsed: 0,
        dailyLimit: this.limits.dailyLimit,
        monthlyLimit: this.limits.monthlyLimit,
        lastResetDaily: Date.now(),
        lastResetMonthly: Date.now()
      };
      this.budgets.set(userId, budget);
    }

    // Check if daily reset is needed
    if (this.shouldResetDaily(budget.lastResetDaily)) {
      budget.dailyUsed = 0;
      budget.lastResetDaily = Date.now();
    }

    // Check if monthly reset is needed
    if (this.shouldResetMonthly(budget.lastResetMonthly)) {
      budget.monthlyUsed = 0;
      budget.lastResetMonthly = Date.now();
    }

    return budget;
  }

  /**
   * Get usage analytics for a user
   */
  async getUsageAnalytics(userId: string, days: number = 30): Promise<{
    totalTokens: number;
    totalCost: number;
    averageTokensPerRequest: number;
    requestCount: number;
    peakUsageHour: number;
    efficiency: number;
    trends: Array<{ date: string; tokens: number; cost: number }>;
  }> {
    const history = this.usageHistory.get(userId) || [];
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const recentHistory = history.filter(h => h.timestamp > cutoff);

    if (recentHistory.length === 0) {
      return {
        totalTokens: 0,
        totalCost: 0,
        averageTokensPerRequest: 0,
        requestCount: 0,
        peakUsageHour: 0,
        efficiency: 0,
        trends: []
      };
    }

    const totalTokens = recentHistory.reduce((sum, h) => sum + h.totalTokens, 0);
    const totalCost = recentHistory.reduce((sum, h) => sum + h.cost, 0);
    const requestCount = recentHistory.length;

    // Calculate peak usage hour
    const hourlyUsage = new Array(24).fill(0);
    recentHistory.forEach(h => {
      const hour = new Date(h.timestamp).getHours();
      hourlyUsage[hour] += h.totalTokens;
    });
    const peakUsageHour = hourlyUsage.indexOf(Math.max(...hourlyUsage));

    // Calculate efficiency (completion tokens / prompt tokens ratio)
    const totalPromptTokens = recentHistory.reduce((sum, h) => sum + h.promptTokens, 0);
    const totalCompletionTokens = recentHistory.reduce((sum, h) => sum + h.completionTokens, 0);
    const efficiency = totalPromptTokens > 0 ? totalCompletionTokens / totalPromptTokens : 0;

    // Generate daily trends
    const trends = this.generateDailyTrends(recentHistory, days);

    return {
      totalTokens,
      totalCost,
      averageTokensPerRequest: totalTokens / requestCount,
      requestCount,
      peakUsageHour,
      efficiency,
      trends
    };
  }

  /**
   * Set custom limits for a user
   */
  async setUserLimits(userId: string, limits: Partial<TokenLimits>): Promise<void> {
    const budget = await this.getUserBudget(userId);

    if (limits.dailyLimit) budget.dailyLimit = limits.dailyLimit;
    if (limits.monthlyLimit) budget.monthlyLimit = limits.monthlyLimit;

    this.budgets.set(userId, budget);
  }

  private checkBurstLimit(userId: string, estimatedTokens: number): {
    allowed: boolean;
    reason?: string;
    waitTimeMs?: number;
  } {
    const now = Date.now();
    const windowStart = now - this.limits.windowSizeMs;

    if (!this.requestQueue.has(userId)) {
      this.requestQueue.set(userId, []);
    }

    const userQueue = this.requestQueue.get(userId)!;

    // Remove old requests outside the window
    const activeRequests = userQueue.filter(req => req.timestamp > windowStart);
    this.requestQueue.set(userId, activeRequests);

    // Calculate current window usage
    const windowUsage = activeRequests.reduce((sum, req) => sum + req.tokens, 0);

    if (windowUsage + estimatedTokens > this.limits.burstLimit) {
      const oldestRequest = Math.min(...activeRequests.map(req => req.timestamp));
      const waitTime = oldestRequest + this.limits.windowSizeMs - now;

      return {
        allowed: false,
        reason: "Burst limit exceeded",
        waitTimeMs: Math.max(0, waitTime)
      };
    }

    // Add current request to queue
    activeRequests.push({ timestamp: now, tokens: estimatedTokens });
    this.requestQueue.set(userId, activeRequests);

    return { allowed: true };
  }

  private optimizePrompt(prompt: string, userExperience: string): string {
    let optimized = prompt;

    // Remove redundant phrases
    const redundantPhrases = [
      "please",
      "could you",
      "would you mind",
      "I would appreciate",
      "thank you"
    ];

    redundantPhrases.forEach(phrase => {
      const regex = new RegExp(`\\b${phrase}\\b`, "gi");
      optimized = optimized.replace(regex, "");
    });

    // Compress based on user experience
    if (userExperience === "advanced") {
      optimized = optimized.replace(/explain in detail/gi, "explain");
      optimized = optimized.replace(/step by step/gi, "");
    }

    // Remove extra whitespace
    optimized = optimized.replace(/\s+/g, " ").trim();

    return optimized;
  }

  private shouldResetDaily(lastReset: number): boolean {
    const now = new Date();
    const lastResetDate = new Date(lastReset);
    return now.getDate() !== lastResetDate.getDate() ||
           now.getMonth() !== lastResetDate.getMonth() ||
           now.getFullYear() !== lastResetDate.getFullYear();
  }

  private shouldResetMonthly(lastReset: number): boolean {
    const now = new Date();
    const lastResetDate = new Date(lastReset);
    return now.getMonth() !== lastResetDate.getMonth() ||
           now.getFullYear() !== lastResetDate.getFullYear();
  }

  private getNextDailyReset(lastReset: number): number {
    const tomorrow = new Date(lastReset);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.getTime();
  }

  private getNextMonthlyReset(lastReset: number): number {
    const nextMonth = new Date(lastReset);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);
    return nextMonth.getTime();
  }

  private cleanOldUsageHistory(userId: string): void {
    const history = this.usageHistory.get(userId);
    if (!history) return;

    const cutoff = Date.now() - (90 * 24 * 60 * 60 * 1000); // Keep 90 days
    const filtered = history.filter(h => h.timestamp > cutoff);
    this.usageHistory.set(userId, filtered);
  }

  private generateDailyTrends(
    history: TokenUsage[],
    days: number
  ): Array<{ date: string; tokens: number; cost: number }> {
    const trends: Array<{ date: string; tokens: number; cost: number }> = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayUsage = history.filter(h =>
        h.timestamp >= dayStart.getTime() && h.timestamp <= dayEnd.getTime()
      );

      const tokens = dayUsage.reduce((sum, h) => sum + h.totalTokens, 0);
      const cost = dayUsage.reduce((sum, h) => sum + h.cost, 0);

      trends.push({ date: dateStr, tokens, cost });
    }

    return trends;
  }
}

// Singleton instance for global use
export const tokenManager = new TokenManager();