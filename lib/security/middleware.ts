import { NextRequest, NextResponse } from 'next/server';
import { chessCache } from '../cache/redis';
import { chessMetrics } from '../monitoring/metrics';
import crypto from 'crypto';

// Rate limiting configuration
const RATE_LIMITS = {
  // API rate limits (requests per hour)
  API_FREE: 100,
  API_PREMIUM: 1000,
  API_PRO: 5000,
  API_ENTERPRISE: 50000,

  // Analysis rate limits (requests per hour)
  ANALYSIS_FREE: 10,
  ANALYSIS_PREMIUM: 100,
  ANALYSIS_PRO: 500,
  ANALYSIS_ENTERPRISE: 5000,

  // AI Coach interaction limits (requests per hour)
  AI_COACH_FREE: 20,
  AI_COACH_PREMIUM: 200,
  AI_COACH_PRO: 1000,
  AI_COACH_ENTERPRISE: 10000,
} as const;

// Security headers configuration
const SECURITY_HEADERS = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' *.vercel-analytics.com *.clerk.dev *.posthog.com",
    "style-src 'self' 'unsafe-inline' fonts.googleapis.com",
    "font-src 'self' fonts.gstatic.com",
    "img-src 'self' data: blob: *.clerk.dev *.gravatar.com",
    "connect-src 'self' *.clerk.dev *.posthog.com *.sentry.io wss:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests"
  ].join('; '),
} as const;

// Blocked user agents and IPs
const BLOCKED_USER_AGENTS = [
  /bot/i,
  /crawler/i,
  /scraper/i,
  /spider/i,
] as const;

// Extract client IP from request
function getClientIP(request: NextRequest): string {
  // Try different headers in order of preference
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP.trim();
  }

  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  if (cfConnectingIP) {
    return cfConnectingIP.trim();
  }

  return 'unknown';
}

// Generate rate limit key
function getRateLimitKey(identifier: string, endpoint: string, window: string = '1h'): string {
  return `rate_limit:${window}:${endpoint}:${identifier}`;
}

// Hash function for cache keys
function hashKey(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex').substring(0, 16);
}

// Rate limiting middleware
export async function rateLimitMiddleware(
  request: NextRequest,
  identifier: string,
  limit: number,
  windowSeconds: number = 3600,
  endpoint: string = 'api'
): Promise<{ allowed: boolean; remaining: number; reset: Date }> {
  const key = getRateLimitKey(identifier, endpoint);

  try {
    const current = await chessCache.incrementRateLimit(key, windowSeconds);
    const remaining = Math.max(0, limit - current);
    const reset = new Date(Date.now() + windowSeconds * 1000);

    // Track rate limiting metrics
    chessMetrics.trackSystemHealth({
      service: 'rate_limiter',
      responseTime: 0,
      statusCode: current <= limit ? 200 : 429,
    });

    if (current > limit) {
      // Log rate limit violation
      chessMetrics.trackUserAction(identifier, 'rate_limit_exceeded', {
        endpoint,
        limit,
        current,
        ip: getClientIP(request),
        user_agent: request.headers.get('user-agent'),
      });
    }

    return {
      allowed: current <= limit,
      remaining,
      reset,
    };
  } catch (error) {
    console.error('Rate limiting error:', error);

    // On error, allow request but log the issue
    return {
      allowed: true,
      remaining: limit,
      reset: new Date(Date.now() + windowSeconds * 1000),
    };
  }
}

// User agent filtering
export function isBlockedUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return false;

  return BLOCKED_USER_AGENTS.some(pattern => pattern.test(userAgent));
}

// DDoS protection middleware
export async function ddosProtectionMiddleware(request: NextRequest): Promise<boolean> {
  const ip = getClientIP(request);
  const userAgent = request.headers.get('user-agent') || '';

  // Check for blocked user agents
  if (isBlockedUserAgent(userAgent)) {
    chessMetrics.trackUserAction('system', 'blocked_user_agent', {
      ip,
      user_agent: userAgent,
      url: request.url,
    });

    return false;
  }

  // Check for suspicious request patterns
  const suspiciousPatterns = [
    // SQL injection attempts
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|CREATE|ALTER)\b)/i,
    // XSS attempts
    /<script[^>]*>.*?<\/script>/gi,
    // Path traversal
    /\.\.\//g,
    // Common attack patterns
    /(eval\s*\(|javascript:|vbscript:|onload=|onerror=)/i,
  ];

  const url = decodeURIComponent(request.url);
  const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(url));

  if (isSuspicious) {
    chessMetrics.trackUserAction('system', 'suspicious_request_blocked', {
      ip,
      user_agent: userAgent,
      url: url.substring(0, 500), // Truncate for logging
    });

    return false;
  }

  // Check for rapid-fire requests from same IP
  const rateLimitResult = await rateLimitMiddleware(
    request,
    `ddos_protection:${ip}`,
    1000, // 1000 requests per hour max from single IP
    3600,
    'ddos_protection'
  );

  return rateLimitResult.allowed;
}

// Authentication and authorization middleware
export async function authorizationMiddleware(
  request: NextRequest,
  requiredRole?: string,
  requiredSubscription?: string
): Promise<{
  authorized: boolean;
  user?: any;
  message?: string;
}> {
  const authHeader = request.headers.get('authorization');
  const sessionToken = request.cookies.get('__session')?.value;

  if (!authHeader && !sessionToken) {
    return {
      authorized: false,
      message: 'No authentication provided',
    };
  }

  try {
    // Verify JWT token or session
    // This would integrate with your auth provider (Clerk)
    // For now, returning a placeholder implementation

    const token = authHeader?.replace('Bearer ', '') || sessionToken;

    // Validate token and get user info
    const user = await validateAuthToken(token);

    if (!user) {
      return {
        authorized: false,
        message: 'Invalid authentication token',
      };
    }

    // Check role-based access
    if (requiredRole && user.role !== requiredRole) {
      return {
        authorized: false,
        user,
        message: `Required role: ${requiredRole}`,
      };
    }

    // Check subscription-based access
    if (requiredSubscription && !hasSubscriptionAccess(user, requiredSubscription)) {
      return {
        authorized: false,
        user,
        message: `Required subscription: ${requiredSubscription}`,
      };
    }

    return {
      authorized: true,
      user,
    };
  } catch (error) {
    console.error('Authorization error:', error);

    return {
      authorized: false,
      message: 'Authentication error',
    };
  }
}

// Placeholder auth token validation
async function validateAuthToken(token: string): Promise<any | null> {
  try {
    // This would integrate with Clerk or your auth provider
    // For now, returning a mock implementation
    return {
      id: 'user_123',
      email: 'user@example.com',
      role: 'user',
      subscriptionTier: 'PREMIUM',
    };
  } catch (error) {
    console.error('Token validation error:', error);
    return null;
  }
}

// Check subscription access
function hasSubscriptionAccess(user: any, requiredTier: string): boolean {
  const tierHierarchy = ['FREE', 'PREMIUM', 'PRO', 'ENTERPRISE'];
  const userTierIndex = tierHierarchy.indexOf(user.subscriptionTier);
  const requiredTierIndex = tierHierarchy.indexOf(requiredTier);

  return userTierIndex >= requiredTierIndex;
}

// Input validation and sanitization
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

// Validate chess-specific inputs
export function validateChessInput(input: {
  fen?: string;
  pgn?: string;
  move?: string;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (input.fen) {
    // Basic FEN validation
    const fenParts = input.fen.split(' ');
    if (fenParts.length !== 6) {
      errors.push('Invalid FEN format');
    }
  }

  if (input.move) {
    // Basic chess move validation
    const movePattern = /^[a-h][1-8][a-h][1-8][qrbn]?$/i;
    if (!movePattern.test(input.move)) {
      errors.push('Invalid chess move format');
    }
  }

  if (input.pgn) {
    // Basic PGN validation
    if (input.pgn.length > 50000) {
      errors.push('PGN too long');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Create security middleware for Next.js
export function createSecurityMiddleware() {
  return async function securityMiddleware(request: NextRequest) {
    const response = NextResponse.next();

    // Apply security headers
    Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    // DDoS protection
    const isDdosProtected = await ddosProtectionMiddleware(request);
    if (!isDdosProtected) {
      return new NextResponse('Request blocked', {
        status: 429,
        statusText: 'Too Many Requests',
        headers: {
          'Retry-After': '3600',
        },
      });
    }

    // API rate limiting
    if (request.nextUrl.pathname.startsWith('/api/')) {
      const ip = getClientIP(request);
      const userId = request.headers.get('x-user-id') || ip;

      // Apply different rate limits based on endpoint
      let limit = RATE_LIMITS.API_FREE;
      let endpoint = 'api';

      if (request.nextUrl.pathname.includes('/analysis')) {
        limit = RATE_LIMITS.ANALYSIS_FREE;
        endpoint = 'analysis';
      } else if (request.nextUrl.pathname.includes('/ai-coach')) {
        limit = RATE_LIMITS.AI_COACH_FREE;
        endpoint = 'ai_coach';
      }

      const rateLimitResult = await rateLimitMiddleware(
        request,
        userId,
        limit,
        3600,
        endpoint
      );

      if (!rateLimitResult.allowed) {
        return new NextResponse('Rate limit exceeded', {
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': rateLimitResult.reset.toISOString(),
            'Retry-After': '3600',
          },
        });
      }

      // Add rate limit headers to response
      response.headers.set('X-RateLimit-Limit', limit.toString());
      response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
      response.headers.set('X-RateLimit-Reset', rateLimitResult.reset.toISOString());
    }

    return response;
  };
}