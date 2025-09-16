import { PostHog } from 'posthog-node';

// Initialize PostHog client
const posthog = new PostHog(
  process.env.NEXT_PUBLIC_POSTHOG_KEY!,
  {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    flushAt: 20,
    flushInterval: 30000,
  }
);

// Custom metrics for chess application
export class ChessMetrics {
  static instance: ChessMetrics;
  private metrics: Map<string, number> = new Map();
  private counters: Map<string, number> = new Map();

  static getInstance(): ChessMetrics {
    if (!ChessMetrics.instance) {
      ChessMetrics.instance = new ChessMetrics();
    }
    return ChessMetrics.instance;
  }

  // User engagement metrics
  trackUserAction(userId: string, action: string, properties?: Record<string, any>) {
    posthog.capture({
      distinctId: userId,
      event: action,
      properties: {
        ...properties,
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
      },
    });
  }

  // Chess-specific metrics
  trackGameAnalysis(data: {
    userId: string;
    gameId: string;
    analysisTime: number;
    engineDepth: number;
    accuracy?: number;
    mistakeCount?: number;
    blunderCount?: number;
  }) {
    this.trackUserAction(data.userId, 'game_analysis_completed', {
      game_id: data.gameId,
      analysis_time_ms: data.analysisTime,
      engine_depth: data.engineDepth,
      accuracy: data.accuracy,
      mistake_count: data.mistakeCount,
      blunder_count: data.blunderCount,
    });

    // Custom metrics
    this.recordMetric('chess.analysis.duration', data.analysisTime);
    this.recordMetric('chess.analysis.depth', data.engineDepth);

    if (data.accuracy) {
      this.recordMetric('chess.game.accuracy', data.accuracy);
    }
  }

  trackPuzzleSolve(data: {
    userId: string;
    puzzleId: string;
    solved: boolean;
    timeSpent: number;
    hintsUsed: number;
    rating: number;
  }) {
    this.trackUserAction(data.userId, 'puzzle_solved', {
      puzzle_id: data.puzzleId,
      solved: data.solved,
      time_spent_ms: data.timeSpent,
      hints_used: data.hintsUsed,
      puzzle_rating: data.rating,
    });

    this.incrementCounter(`puzzles.${data.solved ? 'solved' : 'failed'}`);
    this.recordMetric('puzzle.solve_time', data.timeSpent);
  }

  trackAICoachInteraction(data: {
    userId: string;
    interactionType: 'voice' | 'text' | 'analysis';
    responseTime: number;
    tokenCount?: number;
    contextLength?: number;
  }) {
    this.trackUserAction(data.userId, 'ai_coach_interaction', {
      interaction_type: data.interactionType,
      response_time_ms: data.responseTime,
      token_count: data.tokenCount,
      context_length: data.contextLength,
    });

    this.recordMetric('ai.response_time', data.responseTime);
    if (data.tokenCount) {
      this.recordMetric('ai.token_usage', data.tokenCount);
    }
  }

  // Performance monitoring
  trackPagePerformance(data: {
    page: string;
    loadTime: number;
    userId?: string;
    userAgent?: string;
  }) {
    const event = {
      distinctId: data.userId || 'anonymous',
      event: 'page_performance',
      properties: {
        page: data.page,
        load_time_ms: data.loadTime,
        user_agent: data.userAgent,
      },
    };

    posthog.capture(event);
    this.recordMetric('page.load_time', data.loadTime);
  }

  // Business metrics
  trackSubscriptionEvent(data: {
    userId: string;
    event: 'upgrade' | 'downgrade' | 'cancel' | 'renew';
    fromTier?: string;
    toTier?: string;
    revenue?: number;
  }) {
    this.trackUserAction(data.userId, `subscription_${data.event}`, {
      from_tier: data.fromTier,
      to_tier: data.toTier,
      revenue: data.revenue,
    });

    // Update user properties
    posthog.identify({
      distinctId: data.userId,
      properties: {
        subscription_tier: data.toTier,
        last_subscription_change: new Date().toISOString(),
      },
    });

    if (data.revenue) {
      this.recordMetric('revenue.subscription', data.revenue);
    }
  }

  // System health metrics
  trackSystemHealth(data: {
    service: string;
    responseTime: number;
    statusCode: number;
    errorCount?: number;
    activeConnections?: number;
  }) {
    this.recordMetric(`system.${data.service}.response_time`, data.responseTime);
    this.recordMetric(`system.${data.service}.status_${data.statusCode}`, 1);

    if (data.errorCount) {
      this.recordMetric(`system.${data.service}.errors`, data.errorCount);
    }

    if (data.activeConnections) {
      this.recordMetric(`system.${data.service}.connections`, data.activeConnections);
    }
  }

  // Helper methods
  private recordMetric(name: string, value: number) {
    this.metrics.set(name, value);
  }

  private incrementCounter(name: string, increment: number = 1) {
    const current = this.counters.get(name) || 0;
    this.counters.set(name, current + increment);
  }

  // Get current metrics snapshot
  getMetricsSnapshot() {
    return {
      metrics: Object.fromEntries(this.metrics),
      counters: Object.fromEntries(this.counters),
      timestamp: new Date().toISOString(),
    };
  }

  // Flush metrics to external services
  async flush() {
    await posthog.shutdown();
  }
}

// Export singleton instance
export const chessMetrics = ChessMetrics.getInstance();

// Convenience functions
export function trackEvent(userId: string, event: string, properties?: Record<string, any>) {
  chessMetrics.trackUserAction(userId, event, properties);
}

export function trackPerformance(metric: string, value: number) {
  chessMetrics.recordMetric(`performance.${metric}`, value);
}