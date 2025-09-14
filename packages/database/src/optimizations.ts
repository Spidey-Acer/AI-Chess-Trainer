// Database optimizations for read-heavy workloads with millions of games
import { PrismaClient } from '@prisma/client';

// Caching layer for frequently accessed data
class DatabaseCache {
  private cache = new Map<string, { data: any; expiry: number }>();
  private readonly DEFAULT_TTL = 300000; // 5 minutes

  set(key: string, data: any, ttl: number = this.DEFAULT_TTL): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttl
    });
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

export const dbCache = new DatabaseCache();

// Optimized game queries for millions of records
export class GameQueryOptimizer {
  constructor(private prisma: PrismaClient) {}

  // Get user games with pagination and caching
  async getUserGames(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      dateFrom?: Date;
      dateTo?: Date;
      result?: string;
      cached?: boolean;
    } = {}
  ) {
    const {
      limit = 20,
      offset = 0,
      dateFrom,
      dateTo,
      result,
      cached = true
    } = options;

    const cacheKey = `user_games_${userId}_${JSON.stringify(options)}`;

    if (cached) {
      const cachedData = dbCache.get(cacheKey);
      if (cachedData) return cachedData;
    }

    const where: any = {
      OR: [
        { whiteUserId: userId },
        { blackUserId: userId }
      ]
    };

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = dateFrom;
      if (dateTo) where.date.lte = dateTo;
    }

    if (result) {
      where.result = result;
    }

    const [games, totalCount] = await Promise.all([
      this.prisma.game.findMany({
        where,
        orderBy: { date: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          whiteUserId: true,
          blackUserId: true,
          result: true,
          date: true,
          opening: true,
          ecoCode: true,
          timeControl: true,
          moves: true,
          // Exclude heavy fields like PGN and analysis for list view
        }
      }),
      this.prisma.game.count({ where })
    ]);

    const result_data = {
      games,
      totalCount,
      hasMore: offset + limit < totalCount
    };

    if (cached) {
      dbCache.set(cacheKey, result_data, 120000); // 2 minutes for game lists
    }

    return result_data;
  }

  // Get game analysis with caching
  async getGameAnalysis(gameId: string, userId: string) {
    const cacheKey = `game_analysis_${gameId}_${userId}`;
    const cached = dbCache.get(cacheKey);
    if (cached) return cached;

    const analysis = await this.prisma.gameAnalysis.findFirst({
      where: {
        gameId,
        userId
      },
      include: {
        game: {
          select: {
            pgn: true,
            finalFen: true,
            whiteUserId: true,
            blackUserId: true
          }
        }
      }
    });

    if (analysis) {
      dbCache.set(cacheKey, analysis, 600000); // 10 minutes for analysis
    }

    return analysis;
  }

  // Batch load multiple games efficiently
  async batchLoadGames(gameIds: string[]) {
    if (gameIds.length === 0) return [];

    // Split into batches to avoid overwhelming the database
    const batchSize = 100;
    const batches = [];

    for (let i = 0; i < gameIds.length; i += batchSize) {
      batches.push(gameIds.slice(i, i + batchSize));
    }

    const results = await Promise.all(
      batches.map(batch =>
        this.prisma.game.findMany({
          where: {
            id: { in: batch }
          },
          select: {
            id: true,
            whiteUserId: true,
            blackUserId: true,
            result: true,
            date: true,
            opening: true,
            ecoCode: true,
            moves: true
          }
        })
      )
    );

    return results.flat();
  }
}

// Optimized puzzle queries
export class PuzzleQueryOptimizer {
  constructor(private prisma: PrismaClient) {}

  // Get personalized puzzles based on user performance
  async getPersonalizedPuzzles(
    userId: string,
    options: {
      limit?: number;
      theme?: string;
      difficulty?: string;
      userRating?: number;
    } = {}
  ) {
    const { limit = 10, theme, difficulty, userRating = 1200 } = options;

    const cacheKey = `personalized_puzzles_${userId}_${JSON.stringify(options)}`;
    const cached = dbCache.get(cacheKey);
    if (cached) return cached;

    // Get user's recent attempts to avoid repetition
    const recentAttempts = await this.prisma.puzzleAttempt.findMany({
      where: {
        userId,
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      select: { puzzleId: true }
    });

    const excludeIds = recentAttempts.map(a => a.puzzleId);

    const where: any = {
      isPublic: true,
      id: excludeIds.length > 0 ? { notIn: excludeIds } : undefined,
      // Target puzzles slightly above user's level
      rating: {
        gte: Math.max(400, userRating - 200),
        lte: userRating + 300
      }
    };

    if (theme) {
      where.theme = theme;
    }

    if (difficulty) {
      where.difficulty = difficulty;
    }

    const puzzles = await this.prisma.puzzle.findMany({
      where,
      orderBy: [
        { popularity: 'desc' },
        { rating: 'asc' }
      ],
      take: limit * 2, // Get more to randomize
      select: {
        id: true,
        fen: true,
        solution: true,
        theme: true,
        difficulty: true,
        rating: true,
        description: true
      }
    });

    // Randomize and take requested amount
    const shuffled = puzzles.sort(() => Math.random() - 0.5).slice(0, limit);

    dbCache.set(cacheKey, shuffled, 300000); // 5 minutes

    return shuffled;
  }

  // Get puzzle statistics efficiently
  async getPuzzleStats(userId: string) {
    const cacheKey = `puzzle_stats_${userId}`;
    const cached = dbCache.get(cacheKey);
    if (cached) return cached;

    const stats = await this.prisma.puzzleAttempt.groupBy({
      by: ['correct', 'puzzle.theme'],
      where: { userId },
      _count: true,
      _avg: { timeSpent: true }
    });

    const processedStats = {
      totalAttempts: stats.reduce((sum, s) => sum + s._count, 0),
      correctAttempts: stats.filter(s => s.correct).reduce((sum, s) => sum + s._count, 0),
      averageTime: stats.reduce((sum, s) => sum + (s._avg.timeSpent || 0), 0) / stats.length,
      themeBreakdown: stats.reduce((acc, s) => {
        // @ts-ignore
        const theme = s.puzzle?.theme || 'unknown';
        if (!acc[theme]) acc[theme] = { total: 0, correct: 0 };
        acc[theme].total += s._count;
        if (s.correct) acc[theme].correct += s._count;
        return acc;
      }, {} as Record<string, { total: number; correct: number }>)
    };

    dbCache.set(cacheKey, processedStats, 600000); // 10 minutes

    return processedStats;
  }
}

// Database connection pooling optimization
export function createOptimizedPrismaClient() {
  return new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    // Connection pool settings for high-load scenarios
    log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
  });
}

// Query optimization utilities
export class QueryOptimizer {
  // Analyze slow queries and suggest optimizations
  static analyzeQuery(query: string, duration: number) {
    if (duration > 1000) { // Queries taking more than 1 second
      console.warn(`Slow query detected (${duration}ms):`, query);

      // Suggest optimizations based on query patterns
      if (query.includes('ORDER BY') && !query.includes('LIMIT')) {
        console.warn('Consider adding LIMIT to ORDER BY queries');
      }

      if (query.includes('SELECT *')) {
        console.warn('Avoid SELECT * - specify only needed columns');
      }

      if (query.includes('COUNT(*)') && query.includes('WHERE')) {
        console.warn('Consider using approximate counts for large tables');
      }
    }
  }

  // Pre-aggregate common statistics
  static async precomputeStats(prisma: PrismaClient) {
    const stats = {
      totalUsers: await prisma.user.count(),
      totalGames: await prisma.game.count(),
      totalPuzzles: await prisma.puzzle.count(),
      activeUsers: await prisma.user.count({
        where: {
          lastActiveAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      })
    };

    // Cache for 1 hour
    dbCache.set('global_stats', stats, 3600000);
    return stats;
  }
}

// Partitioning suggestions for large tables
export const PARTITIONING_SUGGESTIONS = {
  games: {
    strategy: 'date_range',
    column: 'date',
    interval: 'monthly',
    reason: 'Games are typically queried by date ranges and grow continuously'
  },
  puzzle_attempts: {
    strategy: 'hash',
    column: 'userId',
    partitions: 16,
    reason: 'Attempts are always queried by user and can be distributed evenly'
  },
  activity_logs: {
    strategy: 'date_range',
    column: 'createdAt',
    interval: 'weekly',
    reason: 'Activity logs are time-series data with retention policies'
  }
};

// Materialized views for common aggregations
export const MATERIALIZED_VIEWS = {
  user_game_stats: `
    CREATE MATERIALIZED VIEW user_game_stats AS
    SELECT
      user_id,
      COUNT(*) as total_games,
      COUNT(CASE WHEN result = 'WHITE_WIN' AND white_user_id = user_id THEN 1
                 WHEN result = 'BLACK_WIN' AND black_user_id = user_id THEN 1 END) as wins,
      COUNT(CASE WHEN result = 'DRAW' THEN 1 END) as draws,
      AVG(CASE WHEN white_user_id = user_id THEN white_time
               WHEN black_user_id = user_id THEN black_time END) as avg_time_used,
      MAX(date) as last_game_date
    FROM games g
    CROSS JOIN (
      SELECT white_user_id as user_id FROM games
      UNION
      SELECT black_user_id as user_id FROM games
    ) u
    WHERE (g.white_user_id = u.user_id OR g.black_user_id = u.user_id)
    GROUP BY user_id;

    CREATE UNIQUE INDEX idx_user_game_stats_user_id ON user_game_stats(user_id);
  `,

  puzzle_theme_stats: `
    CREATE MATERIALIZED VIEW puzzle_theme_stats AS
    SELECT
      theme,
      difficulty,
      COUNT(*) as total_puzzles,
      AVG(rating) as avg_rating,
      AVG(popularity) as avg_popularity
    FROM puzzles
    WHERE is_public = true
    GROUP BY theme, difficulty;

    CREATE INDEX idx_puzzle_theme_stats ON puzzle_theme_stats(theme, difficulty);
  `
};

export { GameQueryOptimizer, PuzzleQueryOptimizer };