// Row-Level Security (RLS) and database security configurations
import { PrismaClient } from '@prisma/client';

// Security middleware for Prisma
export function createSecurePrismaClient(userId?: string, organizationId?: string) {
  const prisma = new PrismaClient();

  // Add security middleware
  prisma.$use(async (params, next) => {
    // Skip security for certain operations
    const skipSecurity = ['$connect', '$disconnect', '$transaction'];
    if (skipSecurity.includes(params.action)) {
      return next(params);
    }

    // Apply user-level security
    if (userId && isUserScopedModel(params.model)) {
      params = addUserFilter(params, userId);
    }

    // Apply organization-level security
    if (organizationId && isOrganizationScopedModel(params.model)) {
      params = addOrganizationFilter(params, organizationId);
    }

    return next(params);
  });

  return prisma;
}

// Models that should be filtered by user
const USER_SCOPED_MODELS = [
  'Game',
  'GameAnalysis',
  'TrainingSession',
  'UserStatistics',
  'UserPreferences',
  'PuzzleAttempt',
  'Achievement',
  'Notification',
  'ActivityLog'
];

// Models that should be filtered by organization
const ORGANIZATION_SCOPED_MODELS = [
  'OrganizationMember',
  'Class',
  'ClassMember',
  'Tournament',
  'TournamentParticipant',
  'Assignment',
  'AssignmentSubmission',
  'Lesson',
  'LessonProgress'
];

function isUserScopedModel(model: string | undefined): boolean {
  return model ? USER_SCOPED_MODELS.includes(model) : false;
}

function isOrganizationScopedModel(model: string | undefined): boolean {
  return model ? ORGANIZATION_SCOPED_MODELS.includes(model) : false;
}

function addUserFilter(params: any, userId: string): any {
  // For read operations, filter by user
  if (['findFirst', 'findMany', 'count', 'aggregate'].includes(params.action)) {
    params.args.where = params.args.where || {};

    // Different models have different user fields
    const userField = getUserField(params.model);
    if (userField) {
      params.args.where[userField] = userId;
    }
  }

  // For write operations, ensure user ownership
  if (['create', 'update', 'upsert'].includes(params.action)) {
    const userField = getUserField(params.model);
    if (userField && params.args.data) {
      params.args.data[userField] = userId;
    }
  }

  return params;
}

function addOrganizationFilter(params: any, organizationId: string): any {
  // For read operations, filter by organization
  if (['findFirst', 'findMany', 'count', 'aggregate'].includes(params.action)) {
    params.args.where = params.args.where || {};
    params.args.where.organizationId = organizationId;
  }

  // For write operations, set organization
  if (['create', 'update', 'upsert'].includes(params.action)) {
    if (params.args.data) {
      params.args.data.organizationId = organizationId;
    }
  }

  return params;
}

function getUserField(model: string | undefined): string | null {
  const userFields: Record<string, string> = {
    Game: 'whiteUserId', // Note: Games have both white and black users
    GameAnalysis: 'userId',
    TrainingSession: 'userId',
    UserStatistics: 'userId',
    UserPreferences: 'userId',
    PuzzleAttempt: 'userId',
    Achievement: 'userId',
    Notification: 'userId',
    ActivityLog: 'userId'
  };

  return model ? userFields[model] || null : null;
}

// Security validation functions
export function validateUserAccess(userId: string, resourceUserId: string): boolean {
  return userId === resourceUserId;
}

export function validateOrganizationAccess(
  userOrganizations: string[],
  resourceOrganizationId: string
): boolean {
  return userOrganizations.includes(resourceOrganizationId);
}

export function validateGameAccess(userId: string, game: any): boolean {
  return game.whiteUserId === userId || game.blackUserId === userId;
}

export function validateTeacherAccess(
  userRole: string,
  allowedRoles: string[] = ['TEACHER', 'ADMIN']
): boolean {
  return allowedRoles.includes(userRole);
}

// Data sanitization functions
export function sanitizeUserData(data: any): any {
  const sensitiveFields = ['password', 'clerkId', 'subscriptionId'];

  const sanitized = { ...data };
  sensitiveFields.forEach(field => {
    delete sanitized[field];
  });

  return sanitized;
}

export function sanitizeGameData(data: any, userId: string): any {
  // Only show sensitive game data to participants
  if (data.whiteUserId !== userId && data.blackUserId !== userId) {
    delete data.whiteTime;
    delete data.blackTime;
    delete data.analysis;
  }

  return data;
}

// Rate limiting for security
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  key: string,
  limit: number = 100,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(key);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (userLimit.count >= limit) {
    return false;
  }

  userLimit.count++;
  return true;
}

// Input validation schemas using Zod
import { z } from 'zod';

export const gameQuerySchema = z.object({
  userId: z.string().min(1),
  limit: z.number().min(1).max(100).optional().default(20),
  offset: z.number().min(0).optional().default(0),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional()
});

export const puzzleAttemptSchema = z.object({
  puzzleId: z.string().min(1),
  solution: z.array(z.string()),
  timeSpent: z.number().min(0).max(300000), // Max 5 minutes per puzzle
  correct: z.boolean()
});

export const userUpdateSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/).optional()
});

// Audit logging for security events
export interface AuditLogEntry {
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  success: boolean;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

export async function logSecurityEvent(
  prisma: PrismaClient,
  entry: AuditLogEntry
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        details: {
          resource: entry.resource,
          resourceId: entry.resourceId,
          success: entry.success,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent
        },
        createdAt: entry.timestamp
      }
    });
  } catch (error) {
    console.error('Failed to log security event:', error);
  }
}

// Database connection security
export const DATABASE_CONFIG = {
  // Connection pooling for performance and security
  connectionLimit: 20,

  // SSL configuration for production
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: true
  } : undefined,

  // Query timeout to prevent long-running queries
  queryTimeout: 30000,

  // Connection timeout
  connectionTimeout: 10000,
};

// Backup and disaster recovery
export interface BackupConfig {
  frequency: 'daily' | 'weekly' | 'monthly';
  retention: number; // days
  encryption: boolean;
  compression: boolean;
}

export const BACKUP_CONFIG: BackupConfig = {
  frequency: 'daily',
  retention: 30,
  encryption: true,
  compression: true
};