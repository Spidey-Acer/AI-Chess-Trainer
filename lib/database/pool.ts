import { PrismaClient } from '@prisma/client';
import { chessMetrics } from '../monitoring/metrics';

// Database connection pool configuration
const DATABASE_CONFIG = {
  // Connection pool settings
  connectionLimit: process.env.NODE_ENV === 'production' ? 20 : 5,

  // Connection timeouts
  connectTimeout: 60000, // 60 seconds
  acquireTimeout: 60000,
  timeout: 60000,

  // Query optimization
  idleTimeout: 30000,     // 30 seconds
  queryTimeout: 30000,    // 30 seconds

  // Logging configuration
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'info', 'warn', 'error'] as const
    : ['error'] as const,

  // Error formatting for better debugging
  errorFormat: 'pretty' as const,
};

// Read replica configuration for read-heavy operations
const READ_REPLICA_CONFIG = {
  ...DATABASE_CONFIG,
  // Use read replica URL if available
  datasourceUrl: process.env.DATABASE_REPLICA_URL || process.env.DATABASE_URL,
};

// Prisma middleware for performance monitoring
const performanceMiddleware = (prisma: PrismaClient) => {
  prisma.$use(async (params, next) => {
    const startTime = Date.now();

    try {
      const result = await next(params);
      const duration = Date.now() - startTime;

      // Track database performance metrics
      chessMetrics.trackSystemHealth({
        service: 'database',
        responseTime: duration,
        statusCode: 200,
      });

      // Track slow queries
      if (duration > 1000) {
        console.warn(`Slow query detected: ${params.model}.${params.action} took ${duration}ms`);

        chessMetrics.trackUserAction('system', 'slow_query', {
          model: params.model,
          action: params.action,
          duration,
          args: JSON.stringify(params.args).substring(0, 500), // Truncate for logging
        });
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      chessMetrics.trackSystemHealth({
        service: 'database',
        responseTime: duration,
        statusCode: 500,
        errorCount: 1,
      });

      console.error(`Database error in ${params.model}.${params.action}:`, error);
      throw error;
    }
  });
};

// Connection management middleware
const connectionMiddleware = (prisma: PrismaClient) => {
  prisma.$use(async (params, next) => {
    // Add connection info to context for debugging
    const connectionInfo = {
      timestamp: new Date().toISOString(),
      model: params.model,
      action: params.action,
      runInTransaction: params.runInTransaction,
    };

    // For development: log connection info
    if (process.env.NODE_ENV === 'development') {
      console.log('DB Operation:', connectionInfo);
    }

    return next(params);
  });
};

// Query optimization middleware
const queryOptimizationMiddleware = (prisma: PrismaClient) => {
  prisma.$use(async (params, next) => {
    // Add query optimization hints based on operation type
    if (params.action === 'findMany' && params.args) {
      // Add default limit to prevent accidentally large queries
      if (!params.args.take && !params.args.first) {
        params.args.take = 1000; // Default limit
      }

      // Suggest using cursor-based pagination for large datasets
      if (params.args.take && params.args.take > 100 && !params.args.cursor) {
        console.warn(`Large query without cursor pagination: ${params.model}.${params.action}`);
      }
    }

    return next(params);
  });
};

// Create main database client
class DatabaseClient {
  private static instance: DatabaseClient;
  public write: PrismaClient;
  public read: PrismaClient;

  private constructor() {
    // Write database client (primary)
    this.write = new PrismaClient({
      ...DATABASE_CONFIG,
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });

    // Read database client (replica if available, otherwise primary)
    this.read = new PrismaClient({
      ...READ_REPLICA_CONFIG,
      datasources: {
        db: {
          url: process.env.DATABASE_REPLICA_URL || process.env.DATABASE_URL,
        },
      },
    });

    // Apply middleware
    this.setupMiddleware();
  }

  static getInstance(): DatabaseClient {
    if (!DatabaseClient.instance) {
      DatabaseClient.instance = new DatabaseClient();
    }
    return DatabaseClient.instance;
  }

  private setupMiddleware() {
    // Apply middleware to both clients
    [this.write, this.read].forEach(client => {
      performanceMiddleware(client);
      connectionMiddleware(client);
      queryOptimizationMiddleware(client);
    });
  }

  // Health check methods
  async healthCheck(): Promise<{ write: boolean; read: boolean }> {
    const checks = await Promise.allSettled([
      this.write.$queryRaw`SELECT 1 as healthy`,
      this.read.$queryRaw`SELECT 1 as healthy`,
    ]);

    return {
      write: checks[0].status === 'fulfilled',
      read: checks[1].status === 'fulfilled',
    };
  }

  // Connection management
  async connect() {
    await Promise.all([
      this.write.$connect(),
      this.read.$connect(),
    ]);

    console.log('Database connections established');
  }

  async disconnect() {
    await Promise.all([
      this.write.$disconnect(),
      this.read.$disconnect(),
    ]);

    console.log('Database connections closed');
  }

  // Transaction helper with retry logic
  async transaction<T>(
    fn: (tx: PrismaClient) => Promise<T>,
    options?: {
      maxWait?: number;
      timeout?: number;
      retries?: number;
    }
  ): Promise<T> {
    const { retries = 3, ...txOptions } = options || {};

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await this.write.$transaction(fn, {
          maxWait: 5000,
          timeout: 10000,
          ...txOptions,
        });
      } catch (error) {
        console.error(`Transaction attempt ${attempt} failed:`, error);

        if (attempt === retries) {
          throw error;
        }

        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('Transaction failed after all retries');
  }

  // Query builders for common operations

  // User-related queries with caching
  async findUserWithCache(userId: string) {
    // First check cache, then database
    const cacheKey = `user:${userId}`;
    // Cache implementation would go here

    return this.read.user.findUnique({
      where: { id: userId },
      include: {
        preferences: true,
        statistics: true,
        organizations: {
          include: {
            organization: true,
          },
        },
      },
    });
  }

  // Game analysis queries with read replica
  async findGameAnalyses(userId: string, options?: {
    limit?: number;
    offset?: number;
    gameId?: string;
  }) {
    const { limit = 50, offset = 0, gameId } = options || {};

    return this.read.gameAnalysis.findMany({
      where: {
        userId,
        ...(gameId && { gameId }),
      },
      include: {
        game: {
          select: {
            id: true,
            pgn: true,
            white: true,
            black: true,
            result: true,
            date: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
      skip: offset,
    });
  }

  // Optimized puzzle queries
  async findPuzzlesForTraining(criteria: {
    theme?: string;
    minRating?: number;
    maxRating?: number;
    limit?: number;
    excludeAttempted?: string; // userId
  }) {
    const {
      theme,
      minRating,
      maxRating,
      limit = 10,
      excludeAttempted
    } = criteria;

    const whereClause: any = {};

    if (theme) {
      whereClause.theme = theme;
    }

    if (minRating || maxRating) {
      whereClause.difficulty = {};
      if (minRating) whereClause.difficulty.gte = minRating;
      if (maxRating) whereClause.difficulty.lte = maxRating;
    }

    if (excludeAttempted) {
      whereClause.attempts = {
        none: {
          userId: excludeAttempted,
        },
      };
    }

    return this.read.puzzle.findMany({
      where: whereClause,
      select: {
        id: true,
        fen: true,
        moves: true,
        description: true,
        theme: true,
        difficulty: true,
        rating: true,
      },
      orderBy: [
        { popularity: 'desc' },
        { rating: 'desc' },
      ],
      take: limit,
    });
  }

  // Batch operations for performance
  async batchCreatePuzzleAttempts(attempts: any[]) {
    return this.write.puzzleAttempt.createMany({
      data: attempts,
      skipDuplicates: true,
    });
  }

  // Analytics queries optimized for reporting
  async getUserStatsSummary(userId: string, dateRange?: {
    from: Date;
    to: Date;
  }) {
    const whereClause = {
      userId,
      ...(dateRange && {
        createdAt: {
          gte: dateRange.from,
          lte: dateRange.to,
        },
      }),
    };

    const [gameStats, puzzleStats, trainingStats] = await Promise.all([
      this.read.game.aggregate({
        where: {
          OR: [
            { whiteUserId: userId },
            { blackUserId: userId },
          ],
          ...(dateRange && {
            createdAt: {
              gte: dateRange.from,
              lte: dateRange.to,
            },
          }),
        },
        _count: true,
      }),

      this.read.puzzleAttempt.aggregate({
        where: whereClause,
        _count: true,
        _avg: {
          timeSpent: true,
        },
      }),

      this.read.trainingSession.aggregate({
        where: whereClause,
        _count: true,
        _sum: {
          actualTime: true,
        },
        _avg: {
          accuracy: true,
        },
      }),
    ]);

    return {
      games: gameStats,
      puzzles: puzzleStats,
      training: trainingStats,
    };
  }
}

// Export singleton instance
export const db = DatabaseClient.getInstance();

// Export types for better TypeScript support
export type DatabaseTransaction = Parameters<PrismaClient['$transaction']>[0];
export type DatabaseClient = PrismaClient;

// Graceful shutdown handling
if (typeof process !== 'undefined') {
  process.on('SIGINT', async () => {
    console.log('Received SIGINT, closing database connections...');
    await db.disconnect();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('Received SIGTERM, closing database connections...');
    await db.disconnect();
    process.exit(0);
  });
}