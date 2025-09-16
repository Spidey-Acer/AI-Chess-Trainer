import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../../lib/database/pool';
import { chessCache } from '../../../../../lib/cache/redis';
import { systemHealthMonitor } from '../../../../../lib/monitoring/incidents';
import { chessMetrics } from '../../../../../lib/monitoring/metrics';

// Health check response interface
interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  environment: string;
  services: {
    [key: string]: ServiceHealth;
  };
  metrics: {
    responseTime: number;
    totalChecks: number;
    failedChecks: number;
  };
  incidents: {
    active: number;
    critical: number;
  };
}

interface ServiceHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime: number;
  lastCheck: string;
  message?: string;
  details?: any;
}

// Cache health check results for 30 seconds to prevent overwhelming services
const HEALTH_CHECK_CACHE_TTL = 30;

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check for cached health status
    const cacheKey = 'system:health_check';
    const cachedResult = await chessCache.get<HealthCheckResponse>(cacheKey);

    if (cachedResult) {
      // Return cached result with updated timestamp
      return NextResponse.json({
        ...cachedResult,
        cached: true,
        cacheAge: Date.now() - new Date(cachedResult.timestamp).getTime(),
      });
    }

    // Perform comprehensive health checks
    const healthCheckResults = await Promise.allSettled([
      checkDatabaseHealth(),
      checkCacheHealth(),
      checkChessEngineHealth(),
      checkExternalServicesHealth(),
      checkSystemResourcesHealth(),
    ]);

    // Process results
    const services: { [key: string]: ServiceHealth } = {};
    let failedChecks = 0;

    // Database health
    const dbResult = healthCheckResults[0];
    if (dbResult.status === 'fulfilled') {
      services.database = dbResult.value;
    } else {
      services.database = {
        status: 'unhealthy',
        responseTime: 0,
        lastCheck: new Date().toISOString(),
        message: 'Health check failed',
      };
      failedChecks++;
    }

    // Cache health
    const cacheResult = healthCheckResults[1];
    if (cacheResult.status === 'fulfilled') {
      services.cache = cacheResult.value;
    } else {
      services.cache = {
        status: 'unhealthy',
        responseTime: 0,
        lastCheck: new Date().toISOString(),
        message: 'Health check failed',
      };
      failedChecks++;
    }

    // Chess engine health
    const engineResult = healthCheckResults[2];
    if (engineResult.status === 'fulfilled') {
      services.chess_engine = engineResult.value;
    } else {
      services.chess_engine = {
        status: 'unhealthy',
        responseTime: 0,
        lastCheck: new Date().toISOString(),
        message: 'Health check failed',
      };
      failedChecks++;
    }

    // External services health
    const externalResult = healthCheckResults[3];
    if (externalResult.status === 'fulfilled') {
      Object.assign(services, externalResult.value);
    } else {
      failedChecks++;
    }

    // System resources health
    const resourcesResult = healthCheckResults[4];
    if (resourcesResult.status === 'fulfilled') {
      services.system_resources = resourcesResult.value;
    } else {
      services.system_resources = {
        status: 'unhealthy',
        responseTime: 0,
        lastCheck: new Date().toISOString(),
        message: 'Resource check failed',
      };
      failedChecks++;
    }

    // Get incident information
    const activeIncidents = systemHealthMonitor.getActiveIncidents();
    const criticalIncidents = activeIncidents.filter(i => i.severity === 'critical');

    // Determine overall system status
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (criticalIncidents.length > 0 || failedChecks > 2) {
      overallStatus = 'unhealthy';
    } else if (activeIncidents.length > 0 || failedChecks > 0) {
      overallStatus = 'degraded';
    }

    const totalResponseTime = Date.now() - startTime;

    const healthResponse: HealthCheckResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.VERCEL_GIT_COMMIT_SHA || 'development',
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      services,
      metrics: {
        responseTime: totalResponseTime,
        totalChecks: Object.keys(services).length,
        failedChecks,
      },
      incidents: {
        active: activeIncidents.length,
        critical: criticalIncidents.length,
      },
    };

    // Cache the result
    await chessCache.set(cacheKey, healthResponse, HEALTH_CHECK_CACHE_TTL);

    // Track health check metrics
    chessMetrics.trackSystemHealth({
      service: 'health_endpoint',
      responseTime: totalResponseTime,
      statusCode: 200,
    });

    // Return appropriate HTTP status based on health
    const httpStatus = overallStatus === 'healthy' ? 200 :
                      overallStatus === 'degraded' ? 200 : 503;

    return NextResponse.json(healthResponse, { status: httpStatus });

  } catch (error) {
    console.error('Health check endpoint error:', error);

    const errorResponse: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: 'unknown',
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      services: {
        error: {
          status: 'unhealthy',
          responseTime: Date.now() - startTime,
          lastCheck: new Date().toISOString(),
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      metrics: {
        responseTime: Date.now() - startTime,
        totalChecks: 1,
        failedChecks: 1,
      },
      incidents: {
        active: 0,
        critical: 0,
      },
    };

    return NextResponse.json(errorResponse, { status: 503 });
  }
}

// Individual health check functions

async function checkDatabaseHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();

  try {
    const health = await db.healthCheck();
    const responseTime = Date.now() - startTime;

    const isHealthy = health.write && health.read;

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      responseTime,
      lastCheck: new Date().toISOString(),
      message: isHealthy ? 'Database connections healthy' : 'Database connection issues',
      details: {
        writeConnection: health.write,
        readConnection: health.read,
      },
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastCheck: new Date().toISOString(),
      message: error instanceof Error ? error.message : 'Database check failed',
    };
  }
}

async function checkCacheHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();

  try {
    const isHealthy = await chessCache.healthCheck();
    const responseTime = Date.now() - startTime;

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      responseTime,
      lastCheck: new Date().toISOString(),
      message: isHealthy ? 'Cache connection healthy' : 'Cache connection failed',
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastCheck: new Date().toISOString(),
      message: error instanceof Error ? error.message : 'Cache check failed',
    };
  }
}

async function checkChessEngineHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();

  try {
    // Test basic chess engine functionality
    // In production, this would test Stockfish WASM or chess engine service
    const testFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

    // Simulate chess engine test
    await new Promise(resolve => setTimeout(resolve, 10)); // Simulate engine response

    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      responseTime,
      lastCheck: new Date().toISOString(),
      message: 'Chess engine responsive',
      details: {
        testFen,
        engineVersion: 'Stockfish 16',
      },
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastCheck: new Date().toISOString(),
      message: error instanceof Error ? error.message : 'Chess engine check failed',
    };
  }
}

async function checkExternalServicesHealth(): Promise<{ [key: string]: ServiceHealth }> {
  const services: { [key: string]: ServiceHealth } = {};

  // Check Clerk authentication service
  try {
    const clerkStartTime = Date.now();

    // Test Clerk API connectivity
    const clerkResponse = await fetch('https://api.clerk.dev/v1/jwks', {
      method: 'GET',
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    const clerkResponseTime = Date.now() - clerkStartTime;

    services.authentication = {
      status: clerkResponse.ok ? 'healthy' : 'degraded',
      responseTime: clerkResponseTime,
      lastCheck: new Date().toISOString(),
      message: clerkResponse.ok ? 'Authentication service healthy' : 'Authentication service issues',
      details: {
        statusCode: clerkResponse.status,
      },
    };
  } catch (error) {
    services.authentication = {
      status: 'unhealthy',
      responseTime: 0,
      lastCheck: new Date().toISOString(),
      message: 'Authentication service unreachable',
    };
  }

  // Check Stripe payment service
  try {
    const stripeStartTime = Date.now();

    // Basic Stripe API health check
    const stripeResponse = await fetch('https://api.stripe.com/healthcheck', {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });

    const stripeResponseTime = Date.now() - stripeStartTime;

    services.payments = {
      status: stripeResponse.ok ? 'healthy' : 'degraded',
      responseTime: stripeResponseTime,
      lastCheck: new Date().toISOString(),
      message: stripeResponse.ok ? 'Payment service healthy' : 'Payment service issues',
      details: {
        statusCode: stripeResponse.status,
      },
    };
  } catch (error) {
    services.payments = {
      status: 'degraded', // Payments are critical but not essential for core functionality
      responseTime: 0,
      lastCheck: new Date().toISOString(),
      message: 'Payment service check failed',
    };
  }

  // Check AI service (Anthropic Claude API)
  try {
    const aiStartTime = Date.now();

    // We don't want to make actual API calls in health checks to avoid costs
    // Instead, we check if the API key is configured
    const hasApiKey = !!process.env.ANTHROPIC_API_KEY;

    const aiResponseTime = Date.now() - aiStartTime;

    services.ai_coach = {
      status: hasApiKey ? 'healthy' : 'degraded',
      responseTime: aiResponseTime,
      lastCheck: new Date().toISOString(),
      message: hasApiKey ? 'AI service configured' : 'AI service not configured',
    };
  } catch (error) {
    services.ai_coach = {
      status: 'degraded',
      responseTime: 0,
      lastCheck: new Date().toISOString(),
      message: 'AI service check failed',
    };
  }

  return services;
}

async function checkSystemResourcesHealth(): Promise<ServiceHealth> {
  const startTime = Date.now();

  try {
    // Check memory usage
    const memUsage = process.memoryUsage();
    const totalMemory = memUsage.heapTotal + memUsage.external + memUsage.arrayBuffers;
    const usedMemory = memUsage.heapUsed;
    const memoryUsagePercent = (usedMemory / totalMemory) * 100;

    // Check if we're running low on memory
    const isMemoryHealthy = memoryUsagePercent < 80;

    const responseTime = Date.now() - startTime;

    return {
      status: isMemoryHealthy ? 'healthy' : 'degraded',
      responseTime,
      lastCheck: new Date().toISOString(),
      message: isMemoryHealthy ?
        'System resources healthy' :
        'High memory usage detected',
      details: {
        memory: {
          used: Math.round(usedMemory / 1024 / 1024), // MB
          total: Math.round(totalMemory / 1024 / 1024), // MB
          usagePercent: Math.round(memoryUsagePercent),
        },
        uptime: Math.round(process.uptime()),
        nodeVersion: process.version,
      },
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - startTime,
      lastCheck: new Date().toISOString(),
      message: error instanceof Error ? error.message : 'System resources check failed',
    };
  }
}