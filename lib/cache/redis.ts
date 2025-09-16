import { Redis } from '@upstash/redis';
import { chessMetrics } from '../monitoring/metrics';

// Redis client configuration
const redis = new Redis({
  url: process.env.REDIS_URL!,
  token: process.env.REDIS_TOKEN,
  retry: {
    retries: 3,
    backoff: (retryCount) => Math.min(retryCount * 50, 500),
  },
});

// Cache key prefixes for organization
export const CACHE_PREFIXES = {
  USER: 'user:',
  GAME: 'game:',
  ANALYSIS: 'analysis:',
  PUZZLE: 'puzzle:',
  AI_RESPONSE: 'ai:',
  SESSION: 'session:',
  RATE_LIMIT: 'rate:',
  STATS: 'stats:',
  LEADERBOARD: 'leaderboard:',
  TOURNAMENT: 'tournament:',
} as const;

// Cache TTL constants (in seconds)
export const CACHE_TTL = {
  SHORT: 300,      // 5 minutes - temporary data
  MEDIUM: 3600,    // 1 hour - semi-dynamic data
  LONG: 86400,     // 24 hours - stable data
  WEEK: 604800,    // 7 days - very stable data
  USER_SESSION: 86400 * 7, // 7 days - user sessions
  GAME_ANALYSIS: 86400 * 30, // 30 days - game analyses
  AI_RESPONSES: 3600,        // 1 hour - AI coach responses
  PUZZLE_SOLUTIONS: 86400 * 7, // 7 days - puzzle solutions
} as const;

export class ChessCache {
  private static instance: ChessCache;
  private redis: Redis;

  constructor() {
    this.redis = redis;
  }

  static getInstance(): ChessCache {
    if (!ChessCache.instance) {
      ChessCache.instance = new ChessCache();
    }
    return ChessCache.instance;
  }

  // Generic cache operations with metrics
  async get<T>(key: string): Promise<T | null> {
    const startTime = Date.now();

    try {
      const result = await this.redis.get<T>(key);
      const duration = Date.now() - startTime;

      chessMetrics.trackSystemHealth({
        service: 'redis',
        responseTime: duration,
        statusCode: result ? 200 : 404,
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      chessMetrics.trackSystemHealth({
        service: 'redis',
        responseTime: duration,
        statusCode: 500,
        errorCount: 1,
      });

      console.error('Redis GET error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttl: number = CACHE_TTL.MEDIUM): Promise<boolean> {
    const startTime = Date.now();

    try {
      await this.redis.set(key, value, { ex: ttl });
      const duration = Date.now() - startTime;

      chessMetrics.trackSystemHealth({
        service: 'redis',
        responseTime: duration,
        statusCode: 200,
      });

      return true;
    } catch (error) {
      const duration = Date.now() - startTime;
      chessMetrics.trackSystemHealth({
        service: 'redis',
        responseTime: duration,
        statusCode: 500,
        errorCount: 1,
      });

      console.error('Redis SET error:', error);
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    try {
      await this.redis.del(key);
      return true;
    } catch (error) {
      console.error('Redis DEL error:', error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Redis EXISTS error:', error);
      return false;
    }
  }

  // Chess-specific cache operations

  // User data caching
  async cacheUserProfile(userId: string, profile: any): Promise<void> {
    const key = `${CACHE_PREFIXES.USER}profile:${userId}`;
    await this.set(key, profile, CACHE_TTL.LONG);
  }

  async getUserProfile(userId: string): Promise<any> {
    const key = `${CACHE_PREFIXES.USER}profile:${userId}`;
    return this.get(key);
  }

  async cacheUserStats(userId: string, stats: any): Promise<void> {
    const key = `${CACHE_PREFIXES.USER}stats:${userId}`;
    await this.set(key, stats, CACHE_TTL.MEDIUM);
  }

  async getUserStats(userId: string): Promise<any> {
    const key = `${CACHE_PREFIXES.USER}stats:${userId}`;
    return this.get(key);
  }

  // Game analysis caching
  async cacheGameAnalysis(gameId: string, userId: string, analysis: any): Promise<void> {
    const key = `${CACHE_PREFIXES.ANALYSIS}${gameId}:${userId}`;
    await this.set(key, analysis, CACHE_TTL.GAME_ANALYSIS);
  }

  async getGameAnalysis(gameId: string, userId: string): Promise<any> {
    const key = `${CACHE_PREFIXES.ANALYSIS}${gameId}:${userId}`;
    return this.get(key);
  }

  // Chess position evaluation caching
  async cachePositionEvaluation(fen: string, depth: number, evaluation: any): Promise<void> {
    const key = `${CACHE_PREFIXES.GAME}position:${Buffer.from(fen).toString('base64')}:${depth}`;
    await this.set(key, evaluation, CACHE_TTL.WEEK);
  }

  async getPositionEvaluation(fen: string, depth: number): Promise<any> {
    const key = `${CACHE_PREFIXES.GAME}position:${Buffer.from(fen).toString('base64')}:${depth}`;
    return this.get(key);
  }

  // AI coach response caching
  async cacheAIResponse(promptHash: string, response: any): Promise<void> {
    const key = `${CACHE_PREFIXES.AI_RESPONSE}${promptHash}`;
    await this.set(key, response, CACHE_TTL.AI_RESPONSES);
  }

  async getAIResponse(promptHash: string): Promise<any> {
    const key = `${CACHE_PREFIXES.AI_RESPONSE}${promptHash}`;
    return this.get(key);
  }

  // Puzzle caching
  async cachePuzzleSet(theme: string, difficulty: number, puzzles: any[]): Promise<void> {
    const key = `${CACHE_PREFIXES.PUZZLE}set:${theme}:${difficulty}`;
    await this.set(key, puzzles, CACHE_TTL.LONG);
  }

  async getPuzzleSet(theme: string, difficulty: number): Promise<any[]> {
    const key = `${CACHE_PREFIXES.PUZZLE}set:${theme}:${difficulty}`;
    return this.get(key) || [];
  }

  // Leaderboard caching
  async cacheLeaderboard(type: string, period: string, data: any[]): Promise<void> {
    const key = `${CACHE_PREFIXES.LEADERBOARD}${type}:${period}`;
    await this.set(key, data, CACHE_TTL.SHORT);
  }

  async getLeaderboard(type: string, period: string): Promise<any[]> {
    const key = `${CACHE_PREFIXES.LEADERBOARD}${type}:${period}`;
    return this.get(key) || [];
  }

  // Rate limiting
  async incrementRateLimit(identifier: string, window: number = 3600): Promise<number> {
    const key = `${CACHE_PREFIXES.RATE_LIMIT}${identifier}`;

    try {
      const current = await this.redis.incr(key);

      if (current === 1) {
        await this.redis.expire(key, window);
      }

      return current;
    } catch (error) {
      console.error('Rate limit increment error:', error);
      return 0;
    }
  }

  async getRateLimit(identifier: string): Promise<number> {
    const key = `${CACHE_PREFIXES.RATE_LIMIT}${identifier}`;

    try {
      const result = await this.redis.get<number>(key);
      return result || 0;
    } catch (error) {
      console.error('Rate limit get error:', error);
      return 0;
    }
  }

  // Cache warming and batch operations
  async warmUserCache(userId: string): Promise<void> {
    // Pre-load commonly accessed user data
    const [profile, stats] = await Promise.allSettled([
      this.getUserProfile(userId),
      this.getUserStats(userId),
    ]);

    // If cache misses, trigger background refresh
    if (profile.status === 'rejected' || !profile.value) {
      // Trigger background profile refresh
      console.log(`Warming user profile cache for ${userId}`);
    }

    if (stats.status === 'rejected' || !stats.value) {
      // Trigger background stats refresh
      console.log(`Warming user stats cache for ${userId}`);
    }
  }

  // Cache invalidation patterns
  async invalidateUserCache(userId: string): Promise<void> {
    const pattern = `${CACHE_PREFIXES.USER}*:${userId}`;
    await this.invalidateByPattern(pattern);
  }

  async invalidateGameCache(gameId: string): Promise<void> {
    const pattern = `${CACHE_PREFIXES.GAME}*${gameId}*`;
    await this.invalidateByPattern(pattern);
  }

  private async invalidateByPattern(pattern: string): Promise<void> {
    try {
      // Note: In production, use Redis SCAN instead of KEYS for better performance
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      console.error('Cache invalidation error:', error);
    }
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const testKey = 'health:check';
      await this.redis.set(testKey, 'ok', { ex: 60 });
      const result = await this.redis.get(testKey);
      await this.redis.del(testKey);
      return result === 'ok';
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  }

  // Get cache statistics
  async getCacheStats(): Promise<any> {
    try {
      const info = await this.redis.info();
      return {
        connected: true,
        info: info,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        connected: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }
}

// Export singleton instance
export const chessCache = ChessCache.getInstance();