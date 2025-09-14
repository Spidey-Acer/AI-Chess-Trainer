// Secure Prisma client factory with built-in security features
import { PrismaClient } from '@prisma/client';
import { createSecurePrismaClient, checkRateLimit } from './security';

// Global Prisma client instance
let globalPrismaClient: PrismaClient | undefined;

// Create a secure database client with user context
export function createDatabaseClient(options?: {
  userId?: string;
  organizationId?: string;
  rateLimitKey?: string;
}) {
  // Rate limiting check
  if (options?.rateLimitKey && !checkRateLimit(options.rateLimitKey, 1000, 60000)) {
    throw new Error('Rate limit exceeded');
  }

  // Return secure client with user context
  return createSecurePrismaClient(options?.userId, options?.organizationId);
}

// Get or create global Prisma client (for system operations)
export function getSystemDatabaseClient(): PrismaClient {
  if (!globalPrismaClient) {
    globalPrismaClient = new PrismaClient({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });

    // Log queries in development
    if (process.env.NODE_ENV === 'development') {
      globalPrismaClient.$on('query', (e) => {
        console.log('Query: ' + e.query);
        console.log('Params: ' + e.params);
        console.log('Duration: ' + e.duration + 'ms');
      });
    }

    // Log errors always
    globalPrismaClient.$on('error', (e) => {
      console.error('Database error:', e);
    });
  }

  return globalPrismaClient;
}

// Database health check
export async function checkDatabaseHealth(): Promise<{
  healthy: boolean;
  latency: number;
  error?: string;
}> {
  const client = getSystemDatabaseClient();
  const start = Date.now();

  try {
    await client.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;

    return {
      healthy: true,
      latency
    };
  } catch (error) {
    return {
      healthy: false,
      latency: Date.now() - start,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Connection management
export async function disconnectAll(): Promise<void> {
  if (globalPrismaClient) {
    await globalPrismaClient.$disconnect();
    globalPrismaClient = undefined;
  }
}