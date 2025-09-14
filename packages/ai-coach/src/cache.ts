import { Redis } from 'ioredis';
import { ExplanationRequest, ClaudeResponse } from './claude-client';
import { createHash } from 'crypto';

export interface CacheConfig {
  redis: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };
  ttl: {
    moveExplanation: number;
    positionAnalysis: number;
    openingExplanation: number;
    mistakeAnalysis: number;
    questionAnswer: number;
  };
  maxRetries: number;
  retryDelay: number;
}

export class ChessCoachCache {
  private redis: Redis;
  private config: CacheConfig;
  private connected = false;

  constructor(config: CacheConfig) {
    this.config = config;
    this.redis = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db || 0,
      retryDelayOnFailover: config.retryDelay,
      maxRetriesPerRequest: config.maxRetries,
      lazyConnect: true,
      onConnect: () => {
        this.connected = true;
        console.log('Chess coach cache connected to Redis');
      },
      onError: (error) => {
        this.connected = false;
        console.error('Redis cache error:', error);
      },
    });
  }

  async connect(): Promise<void> {
    try {
      await this.redis.connect();
    } catch (error) {
      console.error('Failed to connect to Redis cache:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.redis) {
      await this.redis.disconnect();
      this.connected = false;
    }
  }

  private generateCacheKey(request: ExplanationRequest): string {
    const keyData = {
      type: request.type,
      position: request.context.currentPosition.fen,
      userLevel: request.context.userLevel,
      personality: request.context.personality,
      move: request.specificMove?.san,
      opening: request.opening?.eco,
      question: request.question,
      includeAlternatives: request.includeAlternatives,
      focusAreas: request.focusAreas?.sort().join(','),
    };

    const keyString = JSON.stringify(keyData, Object.keys(keyData).sort());
    return `chess:explanation:${createHash('sha256').update(keyString).digest('hex').substring(0, 16)}`;
  }

  private getCacheTTL(requestType: ExplanationRequest['type']): number {
    switch (requestType) {
      case 'move':
        return this.config.ttl.moveExplanation;
      case 'position':
        return this.config.ttl.positionAnalysis;
      case 'opening':
        return this.config.ttl.openingExplanation;
      case 'tactical':
      case 'strategic':
      case 'endgame':
        return this.config.ttl.mistakeAnalysis;
      default:
        return this.config.ttl.questionAnswer;
    }
  }

  async get(request: ExplanationRequest): Promise<ClaudeResponse | null> {
    if (!this.connected) return null;

    try {
      const key = this.generateCacheKey(request);
      const cached = await this.redis.get(key);

      if (cached) {
        const parsed = JSON.parse(cached) as ClaudeResponse & { cachedAt: number };

        // Return the response without the cachedAt metadata
        const { cachedAt, ...response } = parsed;

        // Track cache hit
        await this.incrementStats('hits');

        return response;
      }

      // Track cache miss
      await this.incrementStats('misses');

      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(request: ExplanationRequest, response: ClaudeResponse): Promise<void> {
    if (!this.connected) return;

    try {
      const key = this.generateCacheKey(request);
      const ttl = this.getCacheTTL(request.type);

      const cacheData = {
        ...response,
        cachedAt: Date.now(),
      };

      await this.redis.setex(key, ttl, JSON.stringify(cacheData));

      // Track cache write
      await this.incrementStats('writes');

    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  async invalidatePattern(pattern: string): Promise<number> {
    if (!this.connected) return 0;

    try {
      const keys = await this.redis.keys(`chess:explanation:*${pattern}*`);

      if (keys.length === 0) return 0;

      const deleted = await this.redis.del(...keys);
      console.log(`Invalidated ${deleted} cache entries matching pattern: ${pattern}`);

      return deleted;
    } catch (error) {
      console.error('Cache invalidation error:', error);
      return 0;
    }
  }

  async invalidateUserLevel(userLevel: string): Promise<number> {
    return this.invalidatePattern(`"userLevel":"${userLevel}"`);
  }

  async invalidatePersonality(personality: string): Promise<number> {
    return this.invalidatePattern(`"personality":"${personality}"`);
  }

  private async incrementStats(type: 'hits' | 'misses' | 'writes'): Promise<void> {
    try {
      const key = `chess:cache:stats:${type}`;
      await this.redis.incr(key);

      // Set expiry for stats (24 hours)
      await this.redis.expire(key, 86400);
    } catch (error) {
      // Don't log stats errors to avoid noise
    }
  }

  async getStats(): Promise<{ hits: number; misses: number; writes: number; hitRate: number }> {
    if (!this.connected) {
      return { hits: 0, misses: 0, writes: 0, hitRate: 0 };
    }

    try {
      const [hits, misses, writes] = await Promise.all([
        this.redis.get('chess:cache:stats:hits').then(v => parseInt(v || '0')),
        this.redis.get('chess:cache:stats:misses').then(v => parseInt(v || '0')),
        this.redis.get('chess:cache:stats:writes').then(v => parseInt(v || '0')),
      ]);

      const total = hits + misses;
      const hitRate = total > 0 ? hits / total : 0;

      return { hits, misses, writes, hitRate };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return { hits: 0, misses: 0, writes: 0, hitRate: 0 };
    }
  }

  async clearAll(): Promise<void> {
    if (!this.connected) return;

    try {
      const keys = await this.redis.keys('chess:*');
      if (keys.length > 0) {
        await this.redis.del(...keys);
        console.log(`Cleared ${keys.length} cache entries`);
      }
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  async getInfo(): Promise<{
    connected: boolean;
    keyCount: number;
    memoryUsage: string;
    uptime: number;
  }> {
    if (!this.connected) {
      return {
        connected: false,
        keyCount: 0,
        memoryUsage: '0MB',
        uptime: 0,
      };
    }

    try {
      const [keyCount, info] = await Promise.all([
        this.redis.dbsize(),
        this.redis.info('memory'),
      ]);

      const memoryMatch = info.match(/used_memory_human:(.+)/);
      const memoryUsage = memoryMatch ? memoryMatch[1].trim() : 'Unknown';

      const uptimeMatch = info.match(/uptime_in_seconds:(\d+)/);
      const uptime = uptimeMatch ? parseInt(uptimeMatch[1]) : 0;

      return {
        connected: true,
        keyCount,
        memoryUsage,
        uptime,
      };
    } catch (error) {
      console.error('Error getting cache info:', error);
      return {
        connected: false,
        keyCount: 0,
        memoryUsage: '0MB',
        uptime: 0,
      };
    }
  }
}

export const getDefaultCacheConfig = (): CacheConfig => ({
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6380'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
  },
  ttl: {
    moveExplanation: 3600,     // 1 hour - moves can be reused
    positionAnalysis: 1800,     // 30 minutes - positions change frequently
    openingExplanation: 86400,  // 24 hours - openings are stable
    mistakeAnalysis: 7200,      // 2 hours - mistakes patterns are valuable
    questionAnswer: 1800,       // 30 minutes - questions context-dependent
  },
  maxRetries: 3,
  retryDelay: 1000,
});