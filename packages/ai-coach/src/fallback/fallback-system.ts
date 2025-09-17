import { ChessPromptEngine, PromptContext, PromptOptions } from "../prompts/prompt-templates";
import { UserContext } from "../claude/claude-client";
import { ChessCache } from "../cache/redis-cache";

export interface FallbackProvider {
  name: string;
  priority: number;
  isAvailable(): Promise<boolean>;
  generateResponse(prompt: string, context: PromptContext, user: UserContext): Promise<string>;
  healthCheck(): Promise<{ healthy: boolean; latency?: number; error?: string }>;
}

export interface FallbackConfig {
  enableFallback: boolean;
  maxRetries: number;
  retryDelay: number;
  healthCheckInterval: number;
  fallbackTimeout: number;
  circuitBreakerThreshold: number;
  circuitBreakerWindow: number;
}

export interface FallbackStats {
  totalRequests: number;
  primaryFailures: number;
  fallbackUses: number;
  averageLatency: number;
  successRate: number;
  providerStats: Record<string, {
    requests: number;
    failures: number;
    avgLatency: number;
    lastUsed: number;
  }>;
}

export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: "closed" | "open" | "half-open" = "closed";

  constructor(
    private threshold: number,
    private windowMs: number
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (Date.now() - this.lastFailureTime > this.windowMs) {
        this.state = "half-open";
      } else {
        throw new Error("Circuit breaker is open");
      }
    }

    try {
      const result = await operation();
      if (this.state === "half-open") {
        this.reset();
      }
      return result;
    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  private recordFailure(): void {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.threshold) {
      this.state = "open";
    }
  }

  private reset(): void {
    this.failures = 0;
    this.state = "closed";
  }

  getState(): string {
    return this.state;
  }
}

export class LocalFallbackProvider implements FallbackProvider {
  name = "local";
  priority = 100; // Lowest priority

  async isAvailable(): Promise<boolean> {
    return true; // Always available
  }

  async generateResponse(
    prompt: string,
    context: PromptContext,
    user: UserContext
  ): Promise<string> {
    // Rule-based chess advice generation
    return this.generateLocalResponse(context, user);
  }

  async healthCheck(): Promise<{ healthy: boolean; latency?: number }> {
    const start = Date.now();
    await new Promise(resolve => setTimeout(resolve, 1));
    return {
      healthy: true,
      latency: Date.now() - start
    };
  }

  private generateLocalResponse(context: PromptContext, user: UserContext): string {
    const responses = [];

    // Basic position assessment
    if (context.evaluation !== undefined) {
      const eval_ = context.evaluation / 100;
      if (Math.abs(eval_) < 0.5) {
        responses.push("The position appears roughly equal.");
      } else if (eval_ > 0) {
        responses.push(`White has an advantage (${eval_ > 0 ? '+' : ''}${eval_.toFixed(2)}).`);
      } else {
        responses.push(`Black has an advantage (${eval_.toFixed(2)}).`);
      }
    }

    // Game phase advice
    switch (context.gamePhase) {
      case "opening":
        responses.push("Focus on piece development, king safety, and center control.");
        break;
      case "middlegame":
        responses.push("Look for tactical opportunities and improve piece coordination.");
        break;
      case "endgame":
        responses.push("Activate your king and focus on precise calculation.");
        break;
    }

    // Move-specific advice
    if (context.move) {
      if (context.move.flags?.includes('c')) {
        responses.push("This capture changes the material balance.");
      }
      if (context.move.flags?.includes('k') || context.move.flags?.includes('q')) {
        responses.push("Castling improves king safety - a good strategic choice.");
      }
    }

    // User-specific advice based on level
    switch (user.experience) {
      case "beginner":
        responses.push("Remember the basic principles: develop pieces, castle early, and control the center.");
        break;
      case "intermediate":
        responses.push("Consider the strategic themes and long-term planning in your moves.");
        break;
      case "advanced":
        responses.push("Analyze the position deeply and consider dynamic factors.");
        break;
    }

    return responses.join(" ");
  }
}

export class CachedFallbackProvider implements FallbackProvider {
  name = "cached";
  priority = 10; // High priority

  constructor(private cache: ChessCache) {}

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async generateResponse(
    prompt: string,
    context: PromptContext,
    user: UserContext
  ): Promise<string> {
    // Try to find a similar cached response
    const cacheKey = this.generateCacheKey(context, user);
    const cached = await this.cache.get<string>(cacheKey);

    if (cached) {
      return this.adaptCachedResponse(cached, context, user);
    }

    throw new Error("No cached response available");
  }

  async healthCheck(): Promise<{ healthy: boolean; latency?: number; error?: string }> {
    const start = Date.now();
    try {
      await this.cache.exists("health-check");
      return {
        healthy: true,
        latency: Date.now() - start
      };
    } catch (error) {
      return {
        healthy: false,
        latency: Date.now() - start,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  private generateCacheKey(context: PromptContext, user: UserContext): string {
    return `fallback:${context.position}:${user.experience}:${context.gamePhase}`;
  }

  private adaptCachedResponse(cached: string, context: PromptContext, user: UserContext): string {
    let adapted = cached;

    // Personalize the response
    adapted = adapted.replace(/\[USER_NAME\]/g, user.experience);
    adapted = adapted.replace(/\[RATING\]/g, user.rating.toString());

    // Add position-specific context
    if (context.evaluation !== undefined) {
      const eval_ = (context.evaluation / 100).toFixed(2);
      adapted += ` The current evaluation is ${eval_}.`;
    }

    return adapted;
  }
}

export class TemplateBasedFallbackProvider implements FallbackProvider {
  name = "template";
  priority = 50;

  private templates = {
    moveExplanation: [
      "This move {moveDescription} and {strategicPurpose}.",
      "The move {move} is {evaluation} because it {reason}.",
      "{move} {judgment} as it {explanation}."
    ],
    positionAnalysis: [
      "In this {gamePhase} position, {assessment}. The key factors are {factors}.",
      "This position shows {characteristics}. {player} should focus on {plan}.",
      "The position is {evaluation} with {keyFeatures}."
    ],
    tacticalAdvice: [
      "Look for {tacticType} motifs in this position.",
      "The key tactical theme here is {theme}, focusing on {target}.",
      "Consider {suggestion} to improve your position."
    ]
  };

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async generateResponse(
    prompt: string,
    context: PromptContext,
    user: UserContext
  ): Promise<string> {
    if (context.move) {
      return this.generateMoveExplanation(context, user);
    } else {
      return this.generatePositionAnalysis(context, user);
    }
  }

  async healthCheck(): Promise<{ healthy: boolean; latency?: number }> {
    const start = Date.now();
    return {
      healthy: true,
      latency: Date.now() - start
    };
  }

  private generateMoveExplanation(context: PromptContext, user: UserContext): string {
    const template = this.templates.moveExplanation[
      Math.floor(Math.random() * this.templates.moveExplanation.length)
    ];

    const variables = {
      move: context.move?.san || "the move",
      moveDescription: this.describeMoveType(context.move),
      strategicPurpose: this.getStrategicPurpose(context),
      evaluation: this.evaluateMove(context),
      reason: this.getReason(context),
      judgment: this.getJudgment(context),
      explanation: this.getExplanation(context)
    };

    return this.fillTemplate(template, variables);
  }

  private generatePositionAnalysis(context: PromptContext, user: UserContext): string {
    const template = this.templates.positionAnalysis[
      Math.floor(Math.random() * this.templates.positionAnalysis.length)
    ];

    const variables = {
      gamePhase: context.gamePhase || "current",
      assessment: this.assessPosition(context),
      factors: this.getKeyFactors(context),
      characteristics: this.getPositionCharacteristics(context),
      player: this.getActivePlayer(context),
      plan: this.suggestPlan(context, user),
      evaluation: this.getPositionEvaluation(context),
      keyFeatures: this.getKeyFeatures(context)
    };

    return this.fillTemplate(template, variables);
  }

  private fillTemplate(template: string, variables: Record<string, string>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(`{${key}}`, value);
    }
    return result;
  }

  private describeMoveType(move: any): string {
    if (!move?.flags) return "develops a piece";

    if (move.flags.includes('c')) return "captures material";
    if (move.flags.includes('k') || move.flags.includes('q')) return "castles for safety";
    if (move.flags.includes('p')) return "promotes a pawn";
    return "improves the position";
  }

  private getStrategicPurpose(context: PromptContext): string {
    switch (context.gamePhase) {
      case "opening": return "supports opening principles";
      case "middlegame": return "enhances tactical possibilities";
      case "endgame": return "improves winning chances";
      default: return "follows sound chess principles";
    }
  }

  private evaluateMove(context: PromptContext): string {
    if (context.evaluation === undefined) return "reasonable";

    const eval_ = context.evaluation / 100;
    if (eval_ > 1) return "excellent";
    if (eval_ > 0.5) return "good";
    if (eval_ > -0.5) return "acceptable";
    return "questionable";
  }

  private getReason(context: PromptContext): string {
    const reasons = [
      "improves piece activity",
      "controls important squares",
      "follows opening principles",
      "creates tactical threats",
      "improves king safety"
    ];
    return reasons[Math.floor(Math.random() * reasons.length)];
  }

  private getJudgment(context: PromptContext): string {
    if (context.bestMove && context.move?.san === context.bestMove) {
      return "is the best choice";
    }
    return "is a reasonable option";
  }

  private getExplanation(context: PromptContext): string {
    return "aligns with fundamental chess principles";
  }

  private assessPosition(context: PromptContext): string {
    if (context.evaluation === undefined) return "balanced";

    const eval_ = context.evaluation / 100;
    if (Math.abs(eval_) < 0.3) return "roughly equal";
    if (eval_ > 0) return "favorable for White";
    return "favorable for Black";
  }

  private getKeyFactors(context: PromptContext): string {
    return "piece activity, pawn structure, and king safety";
  }

  private getPositionCharacteristics(context: PromptContext): string {
    switch (context.gamePhase) {
      case "opening": return "typical opening themes";
      case "middlegame": return "complex tactical motifs";
      case "endgame": return "precise endgame technique";
      default: return "interesting strategic elements";
    }
  }

  private getActivePlayer(context: PromptContext): string {
    // Parse FEN to determine active color, fallback to context or default
    return "the active player";
  }

  private suggestPlan(context: PromptContext, user: UserContext): string {
    switch (user.experience) {
      case "beginner": return "basic development and safety";
      case "intermediate": return "improving piece coordination";
      case "advanced": return "long-term strategic planning";
      default: return "sound positional play";
    }
  }

  private getPositionEvaluation(context: PromptContext): string {
    return this.assessPosition(context);
  }

  private getKeyFeatures(context: PromptContext): string {
    return "interesting strategic and tactical elements";
  }
}

export class FallbackSystem {
  private providers: FallbackProvider[] = [];
  private circuitBreakers = new Map<string, CircuitBreaker>();
  private stats: FallbackStats = {
    totalRequests: 0,
    primaryFailures: 0,
    fallbackUses: 0,
    averageLatency: 0,
    successRate: 0,
    providerStats: {}
  };

  constructor(
    private config: FallbackConfig,
    private cache?: ChessCache
  ) {
    this.initializeProviders();
    this.startHealthChecks();
  }

  async generateResponse(
    prompt: string,
    context: PromptContext,
    user: UserContext,
    primaryError?: Error
  ): Promise<{ response: string; usedFallback: boolean; provider: string }> {
    const startTime = Date.now();
    this.stats.totalRequests++;

    if (primaryError) {
      this.stats.primaryFailures++;
    }

    // Sort providers by priority (lower number = higher priority)
    const sortedProviders = [...this.providers].sort((a, b) => a.priority - b.priority);

    for (const provider of sortedProviders) {
      const circuitBreaker = this.getCircuitBreaker(provider.name);

      try {
        if (!(await provider.isAvailable())) {
          continue;
        }

        const response = await circuitBreaker.execute(async () => {
          return await Promise.race([
            provider.generateResponse(prompt, context, user),
            this.timeout(this.config.fallbackTimeout)
          ]);
        });

        const latency = Date.now() - startTime;
        this.updateProviderStats(provider.name, latency, true);

        const usedFallback = primaryError !== undefined;
        if (usedFallback) {
          this.stats.fallbackUses++;
        }

        return {
          response,
          usedFallback,
          provider: provider.name
        };

      } catch (error) {
        this.updateProviderStats(provider.name, Date.now() - startTime, false);
        console.warn(`Fallback provider ${provider.name} failed:`, error);
        continue;
      }
    }

    throw new Error("All fallback providers failed");
  }

  addProvider(provider: FallbackProvider): void {
    this.providers.push(provider);
    this.initializeProviderStats(provider.name);
  }

  removeProvider(name: string): void {
    this.providers = this.providers.filter(p => p.name !== name);
    delete this.stats.providerStats[name];
    this.circuitBreakers.delete(name);
  }

  getStats(): FallbackStats {
    this.stats.successRate = this.stats.totalRequests > 0
      ? (this.stats.totalRequests - this.stats.primaryFailures) / this.stats.totalRequests
      : 0;

    return { ...this.stats };
  }

  async getHealthStatus(): Promise<Record<string, any>> {
    const status: Record<string, any> = {};

    for (const provider of this.providers) {
      const health = await provider.healthCheck();
      const circuitBreaker = this.getCircuitBreaker(provider.name);

      status[provider.name] = {
        ...health,
        circuitBreakerState: circuitBreaker.getState(),
        priority: provider.priority,
        stats: this.stats.providerStats[provider.name]
      };
    }

    return status;
  }

  private initializeProviders(): void {
    // Add default providers
    this.addProvider(new LocalFallbackProvider());
    this.addProvider(new TemplateBasedFallbackProvider());

    if (this.cache) {
      this.addProvider(new CachedFallbackProvider(this.cache));
    }
  }

  private getCircuitBreaker(providerName: string): CircuitBreaker {
    if (!this.circuitBreakers.has(providerName)) {
      this.circuitBreakers.set(
        providerName,
        new CircuitBreaker(
          this.config.circuitBreakerThreshold,
          this.config.circuitBreakerWindow
        )
      );
    }
    return this.circuitBreakers.get(providerName)!;
  }

  private initializeProviderStats(name: string): void {
    this.stats.providerStats[name] = {
      requests: 0,
      failures: 0,
      avgLatency: 0,
      lastUsed: 0
    };
  }

  private updateProviderStats(name: string, latency: number, success: boolean): void {
    const stats = this.stats.providerStats[name];
    if (!stats) return;

    stats.requests++;
    stats.lastUsed = Date.now();
    stats.avgLatency = (stats.avgLatency + latency) / 2;

    if (!success) {
      stats.failures++;
    }

    // Update global stats
    this.stats.averageLatency = (this.stats.averageLatency + latency) / 2;
  }

  private async timeout(ms: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Timeout")), ms);
    });
  }

  private startHealthChecks(): void {
    if (!this.config.enableFallback) return;

    setInterval(async () => {
      for (const provider of this.providers) {
        try {
          await provider.healthCheck();
        } catch (error) {
          console.warn(`Health check failed for ${provider.name}:`, error);
        }
      }
    }, this.config.healthCheckInterval);
  }
}

// Default configuration
export const defaultFallbackConfig: FallbackConfig = {
  enableFallback: true,
  maxRetries: 3,
  retryDelay: 1000,
  healthCheckInterval: 60000, // 1 minute
  fallbackTimeout: 5000, // 5 seconds
  circuitBreakerThreshold: 5,
  circuitBreakerWindow: 60000 // 1 minute
};