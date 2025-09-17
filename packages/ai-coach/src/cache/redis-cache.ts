import Redis from "ioredis";
import { z } from "zod";

export interface CacheConfig {
  url: string;
  prefix: string;
  defaultTtl: number;
  maxRetries: number;
  retryDelayOnFailover: number;
}

export interface CacheEntry<T = any> {
  data: T;
  createdAt: number;
  expiresAt: number;
  hitCount: number;
  tags: string[];
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalRequests: number;
  avgResponseTime: number;
  cacheSize: number;
}

const CacheEntrySchema = z.object({
  data: z.any(),
  createdAt: z.number(),
  expiresAt: z.number(),
  hitCount: z.number(),
  tags: z.array(z.string())
});

export class RedisCache {
  private redis: Redis;
  private prefix: string;
  private defaultTtl: number;
  private stats: CacheStats;
  private readonly STATS_KEY = "cache:stats";
  private readonly TAGS_SET = "cache:tags";

  constructor(config: CacheConfig) {
    this.prefix = config.prefix;
    this.defaultTtl = config.defaultTtl;

    this.redis = new Redis({
      ...config.url ? { host: config.url } : {},
      maxRetriesPerRequest: config.maxRetries,
      retryDelayOnFailover: config.retryDelayOnFailover,
      lazyConnect: true,
      keyPrefix: this.prefix + ":"
    });

    this.stats = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalRequests: 0,
      avgResponseTime: 0,
      cacheSize: 0
    };

    this.setupRedisEvents();
  }

  private setupRedisEvents(): void {
    this.redis.on("error", (error) => {
      console.error("Redis connection error:", error);
    });

    this.redis.on("connect", () => {
      console.log("Redis connected successfully");
    });

    this.redis.on("ready", () => {
      console.log("Redis ready for operations");
    });
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    const startTime = Date.now();

    try {
      const cached = await this.redis.get(key);
      const responseTime = Date.now() - startTime;

      if (cached) {
        const entry = CacheEntrySchema.parse(JSON.parse(cached));

        // Check if expired
        if (entry.expiresAt < Date.now()) {
          await this.delete(key);
          this.recordMiss(responseTime);
          return null;
        }

        // Update hit count
        entry.hitCount++;
        await this.redis.setex(key, Math.floor((entry.expiresAt - Date.now()) / 1000), JSON.stringify(entry));

        this.recordHit(responseTime);
        return entry.data as T;
      }

      this.recordMiss(responseTime);
      return null;
    } catch (error) {
      console.error("Cache get error:", error);
      this.recordMiss(Date.now() - startTime);
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set<T>(
    key: string,
    value: T,
    ttl: number = this.defaultTtl,
    tags: string[] = []
  ): Promise<boolean> {
    try {
      const now = Date.now();
      const entry: CacheEntry<T> = {
        data: value,
        createdAt: now,
        expiresAt: now + (ttl * 1000),
        hitCount: 0,
        tags
      };

      await this.redis.setex(key, ttl, JSON.stringify(entry));

      // Add tags for cache invalidation
      if (tags.length > 0) {
        const pipeline = this.redis.pipeline();
        tags.forEach(tag => {
          pipeline.sadd(`${this.TAGS_SET}:${tag}`, key);
          pipeline.expire(`${this.TAGS_SET}:${tag}`, ttl);
        });
        await pipeline.exec();
      }

      return true;
    } catch (error) {
      console.error("Cache set error:", error);
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key: string): Promise<boolean> {
    try {
      const result = await this.redis.del(key);
      return result > 0;
    } catch (error) {
      console.error("Cache delete error:", error);
      return false;
    }
  }

  /**
   * Check if key exists in cache
   */
  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error("Cache exists error:", error);
      return false;
    }
  }

  /**
   * Invalidate cache by tags
   */
  async invalidateByTags(tags: string[]): Promise<number> {
    try {
      let invalidatedCount = 0;

      for (const tag of tags) {
        const keys = await this.redis.smembers(`${this.TAGS_SET}:${tag}`);
        if (keys.length > 0) {
          const pipeline = this.redis.pipeline();
          keys.forEach(key => pipeline.del(key));
          await pipeline.exec();
          invalidatedCount += keys.length;
        }

        // Clean up the tag set
        await this.redis.del(`${this.TAGS_SET}:${tag}`);
      }

      return invalidatedCount;
    } catch (error) {
      console.error("Cache invalidation error:", error);
      return 0;
    }
  }

  /**
   * Clear all cache entries
   */
  async clear(): Promise<boolean> {
    try {
      await this.redis.flushdb();
      this.resetStats();
      return true;
    } catch (error) {
      console.error("Cache clear error:", error);
      return false;
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<CacheStats> {
    try {
      const keys = await this.redis.keys("*");
      this.stats.cacheSize = keys.length;
      return { ...this.stats };
    } catch (error) {
      console.error("Cache stats error:", error);
      return this.stats;
    }
  }

  /**
   * Get or set with a function
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = this.defaultTtl,
    tags: string[] = []
  ): Promise<T> {
    const cached = await this.get<T>(key);

    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttl, tags);
    return value;
  }

  /**
   * Extend TTL of existing cache entry
   */
  async extend(key: string, additionalTtl: number): Promise<boolean> {
    try {
      const cached = await this.redis.get(key);
      if (!cached) return false;

      const entry = CacheEntrySchema.parse(JSON.parse(cached));
      const newExpiry = entry.expiresAt + (additionalTtl * 1000);
      entry.expiresAt = newExpiry;

      const newTtl = Math.floor((newExpiry - Date.now()) / 1000);
      if (newTtl <= 0) return false;

      await this.redis.setex(key, newTtl, JSON.stringify(entry));
      return true;
    } catch (error) {
      console.error("Cache extend error:", error);
      return false;
    }
  }

  /**
   * Batch get multiple keys
   */
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const results = await this.redis.mget(...keys);
      return results.map(result => {
        if (!result) return null;

        try {
          const entry = CacheEntrySchema.parse(JSON.parse(result));
          return entry.expiresAt > Date.now() ? entry.data as T : null;
        } catch {
          return null;
        }
      });
    } catch (error) {
      console.error("Cache mget error:", error);
      return keys.map(() => null);
    }
  }

  /**
   * Batch set multiple key-value pairs
   */
  async mset<T>(
    entries: Array<{ key: string; value: T; ttl?: number; tags?: string[] }>,
    defaultTtl: number = this.defaultTtl
  ): Promise<boolean> {
    try {
      const pipeline = this.redis.pipeline();
      const now = Date.now();

      entries.forEach(({ key, value, ttl = defaultTtl, tags = [] }) => {
        const entry: CacheEntry<T> = {
          data: value,
          createdAt: now,
          expiresAt: now + (ttl * 1000),
          hitCount: 0,
          tags
        };

        pipeline.setex(key, ttl, JSON.stringify(entry));

        // Handle tags
        if (tags.length > 0) {
          tags.forEach(tag => {
            pipeline.sadd(`${this.TAGS_SET}:${tag}`, key);
            pipeline.expire(`${this.TAGS_SET}:${tag}`, ttl);
          });
        }
      });

      await pipeline.exec();
      return true;
    } catch (error) {
      console.error("Cache mset error:", error);
      return false;
    }
  }

  /**
   * Get cache keys matching pattern
   */
  async keys(pattern: string): Promise<string[]> {
    try {
      return await this.redis.keys(pattern);
    } catch (error) {
      console.error("Cache keys error:", error);
      return [];
    }
  }

  /**
   * Close Redis connection
   */
  async disconnect(): Promise<void> {
    try {
      await this.redis.disconnect();
    } catch (error) {
      console.error("Redis disconnect error:", error);
    }
  }

  private recordHit(responseTime: number): void {
    this.stats.hits++;
    this.stats.totalRequests++;
    this.updateStats(responseTime);
  }

  private recordMiss(responseTime: number): void {
    this.stats.misses++;
    this.stats.totalRequests++;
    this.updateStats(responseTime);
  }

  private updateStats(responseTime: number): void {
    this.stats.hitRate = this.stats.hits / this.stats.totalRequests;
    this.stats.avgResponseTime = (this.stats.avgResponseTime + responseTime) / 2;
  }

  private resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalRequests: 0,
      avgResponseTime: 0,
      cacheSize: 0
    };
  }
}

// Chess-specific cache implementation
export class ChessCache extends RedisCache {
  constructor(config: Partial<CacheConfig> = {}) {
    super({
      url: process.env.REDIS_URL || "redis://localhost:6379",
      prefix: "chess",
      defaultTtl: 3600, // 1 hour
      maxRetries: 3,
      retryDelayOnFailover: 100,
      ...config
    });
  }

  /**
   * Cache move explanation
   */
  async cacheMoveExplanation(
    position: string,
    move: string,
    userId: string,
    explanation: string,
    ttl: number = 7200 // 2 hours
  ): Promise<boolean> {
    const key = `move:${position}:${move}:${userId}`;
    return this.set(key, explanation, ttl, ["move", "explanation", `user:${userId}`]);
  }

  /**
   * Get cached move explanation
   */
  async getMoveExplanation(
    position: string,
    move: string,
    userId: string
  ): Promise<string | null> {
    const key = `move:${position}:${move}:${userId}`;
    return this.get<string>(key);
  }

  /**
   * Cache position analysis
   */
  async cachePositionAnalysis(
    position: string,
    analysis: any,
    ttl: number = 1800 // 30 minutes
  ): Promise<boolean> {
    const key = `position:${position}`;
    return this.set(key, analysis, ttl, ["position", "analysis"]);
  }

  /**
   * Get cached position analysis
   */
  async getPositionAnalysis(position: string): Promise<any | null> {
    const key = `position:${position}`;
    return this.get(key);
  }

  /**
   * Cache opening information
   */
  async cacheOpeningInfo(
    moves: string[],
    openingInfo: any,
    ttl: number = 86400 // 24 hours
  ): Promise<boolean> {
    const key = `opening:${moves.join(".")}`;
    return this.set(key, openingInfo, ttl, ["opening"]);
  }

  /**
   * Get cached opening information
   */
  async getOpeningInfo(moves: string[]): Promise<any | null> {
    const key = `opening:${moves.join(".")}`;
    return this.get(key);
  }

  /**
   * Invalidate user-specific cache
   */
  async invalidateUserCache(userId: string): Promise<number> {
    return this.invalidateByTags([`user:${userId}`]);
  }

  /**
   * Invalidate position-specific cache
   */
  async invalidatePositionCache(): Promise<number> {
    return this.invalidateByTags(["position", "analysis"]);
  }
}