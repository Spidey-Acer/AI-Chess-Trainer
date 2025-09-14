// GDPR-compliant data handling utilities
import { createSystemDatabaseClient } from '@chessmind/database';
import { z } from 'zod';

// GDPR consent types
export type ConsentType =
  | 'essential'           // Required for service operation
  | 'analytics'          // Usage analytics and improvement
  | 'marketing'          // Marketing emails and promotions
  | 'personalization'    // AI coaching and personalized content
  | 'social'             // Social features and sharing
  | 'cookies';           // Non-essential cookies

export interface ConsentRecord {
  userId: string;
  consentType: ConsentType;
  granted: boolean;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
  version: string; // Privacy policy version
}

export interface DataProcessingPurpose {
  purpose: string;
  legalBasis: 'consent' | 'contract' | 'legal_obligation' | 'legitimate_interest';
  dataTypes: string[];
  retentionPeriod: string;
  requiredConsent?: ConsentType[];
}

// GDPR data processing purposes for ChessMind AI
export const DATA_PROCESSING_PURPOSES: DataProcessingPurpose[] = [
  {
    purpose: 'Account Management',
    legalBasis: 'contract',
    dataTypes: ['email', 'name', 'password_hash', 'subscription_data'],
    retentionPeriod: 'Until account deletion + 30 days',
    requiredConsent: ['essential'],
  },
  {
    purpose: 'Game Analysis & Coaching',
    legalBasis: 'consent',
    dataTypes: ['game_moves', 'performance_data', 'preferences', 'progress_tracking'],
    retentionPeriod: '2 years from last activity',
    requiredConsent: ['personalization'],
  },
  {
    purpose: 'Educational Services',
    legalBasis: 'contract',
    dataTypes: ['class_membership', 'assignments', 'progress_reports', 'grades'],
    retentionPeriod: '7 years (educational records)',
    requiredConsent: ['essential'],
  },
  {
    purpose: 'Platform Analytics',
    legalBasis: 'legitimate_interest',
    dataTypes: ['usage_statistics', 'feature_usage', 'performance_metrics'],
    retentionPeriod: '2 years',
    requiredConsent: ['analytics'],
  },
  {
    purpose: 'Marketing Communications',
    legalBasis: 'consent',
    dataTypes: ['email', 'preferences', 'engagement_data'],
    retentionPeriod: 'Until withdrawal of consent',
    requiredConsent: ['marketing'],
  },
];

export class GDPRManager {
  private db: ReturnType<typeof createSystemDatabaseClient>;

  constructor() {
    this.db = createSystemDatabaseClient();
  }

  // Record user consent
  async recordConsent(
    userId: string,
    consents: Array<{
      type: ConsentType;
      granted: boolean;
    }>,
    metadata: {
      ipAddress?: string;
      userAgent?: string;
      version: string;
    }
  ): Promise<void> {
    const timestamp = new Date();

    for (const consent of consents) {
      await this.db.userConsent.upsert({
        where: {
          userId_consentType: {
            userId,
            consentType: consent.type,
          }
        },
        update: {
          granted: consent.granted,
          timestamp,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          version: metadata.version,
        },
        create: {
          userId,
          consentType: consent.type,
          granted: consent.granted,
          timestamp,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          version: metadata.version,
        }
      });
    }

    // Log consent change for audit trail
    await this.logGDPREvent(userId, 'consent_updated', {
      consents,
      metadata,
    });
  }

  // Get user consent status
  async getUserConsent(userId: string): Promise<Record<ConsentType, boolean>> {
    const consents = await this.db.userConsent.findMany({
      where: { userId },
    });

    const consentMap: Record<ConsentType, boolean> = {
      essential: true, // Always true as it's required
      analytics: false,
      marketing: false,
      personalization: false,
      social: false,
      cookies: false,
    };

    for (const consent of consents) {
      consentMap[consent.consentType as ConsentType] = consent.granted;
    }

    return consentMap;
  }

  // Check if user has required consent for a purpose
  async hasRequiredConsent(userId: string, purpose: string): Promise<boolean> {
    const processingPurpose = DATA_PROCESSING_PURPOSES.find(p => p.purpose === purpose);
    if (!processingPurpose?.requiredConsent) {
      return true; // No specific consent required
    }

    const userConsents = await this.getUserConsent(userId);

    return processingPurpose.requiredConsent.every(
      consentType => userConsents[consentType]
    );
  }

  // Export user data (GDPR Article 20 - Right to Data Portability)
  async exportUserData(userId: string): Promise<any> {
    const user = await this.db.user.findUnique({
      where: { clerkId: userId },
      include: {
        preferences: true,
        statistics: true,
        whiteGames: {
          include: {
            analyses: true,
          }
        },
        blackGames: {
          include: {
            analyses: true,
          }
        },
        puzzleAttempts: {
          include: {
            puzzle: {
              select: {
                fen: true,
                solution: true,
                theme: true,
                difficulty: true,
              }
            }
          }
        },
        sessions: true,
        achievements: true,
        organizations: {
          include: {
            organization: {
              select: {
                name: true,
                type: true,
              }
            }
          }
        },
        notifications: true,
        activityLogs: {
          where: {
            createdAt: {
              gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) // Last year
            }
          }
        },
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Structure the data export
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        userId: user.clerkId,
        dataRetentionInfo: DATA_PROCESSING_PURPOSES,
      },
      personal: {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        rating: user.rating,
        subscriptionTier: user.subscriptionTier,
        createdAt: user.createdAt,
        lastActiveAt: user.lastActiveAt,
      },
      preferences: user.preferences,
      statistics: user.statistics,
      games: [
        ...user.whiteGames.map(game => ({
          ...game,
          userColor: 'white',
        })),
        ...user.blackGames.map(game => ({
          ...game,
          userColor: 'black',
        }))
      ],
      puzzleAttempts: user.puzzleAttempts,
      trainingSessions: user.sessions,
      achievements: user.achievements,
      organizations: user.organizations,
      notifications: user.notifications,
      activityLogs: user.activityLogs,
    };

    // Log the export request
    await this.logGDPREvent(userId, 'data_exported', {
      exportSize: JSON.stringify(exportData).length,
    });

    return exportData;
  }

  // Delete user data (GDPR Article 17 - Right to Erasure)
  async deleteUserData(
    userId: string,
    options: {
      deleteGames?: boolean;
      anonymizeData?: boolean;
      preserveEducationalRecords?: boolean;
    } = {}
  ): Promise<void> {
    const {
      deleteGames = false,
      anonymizeData = true,
      preserveEducationalRecords = true,
    } = options;

    await this.db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { clerkId: userId },
        include: {
          organizations: true,
        }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Check if user has educational records to preserve
      const hasEducationalRecords = user.organizations.some(
        org => org.organization.type === 'SCHOOL'
      );

      if (preserveEducationalRecords && hasEducationalRecords) {
        // Anonymize instead of delete for educational compliance
        await this.anonymizeUser(tx, user.id);
      } else {
        // Full deletion
        await this.fullUserDeletion(tx, user.id, deleteGames);
      }

      // Log the deletion
      await this.logGDPREvent(userId, 'data_deleted', {
        deleteGames,
        anonymizeData,
        preserveEducationalRecords,
      });
    });
  }

  // Anonymize user data while preserving statistical/educational value
  private async anonymizeUser(tx: any, userId: string): Promise<void> {
    const anonymizedEmail = `deleted-${Date.now()}@example.com`;
    const anonymizedName = 'Deleted User';

    await tx.user.update({
      where: { id: userId },
      data: {
        email: anonymizedEmail,
        firstName: anonymizedName,
        lastName: '',
        username: `deleted_${userId.slice(0, 8)}`,
        avatarUrl: null,
        isActive: false,
        deletedAt: new Date(),
      }
    });

    // Keep game records but remove personal identifiers
    // This preserves statistical value while protecting privacy
  }

  // Complete user deletion
  private async fullUserDeletion(tx: any, userId: string, deleteGames: boolean): Promise<void> {
    // Delete in correct order to handle foreign key constraints
    await tx.userConsent.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.activityLog.deleteMany({ where: { userId } });
    await tx.achievement.deleteMany({ where: { userId } });
    await tx.trainingSession.deleteMany({ where: { userId } });
    await tx.puzzleAttempt.deleteMany({ where: { userId } });
    await tx.gameAnalysis.deleteMany({ where: { userId } });

    if (deleteGames) {
      // Delete games where user was a participant
      await tx.game.deleteMany({
        where: {
          OR: [
            { whiteUserId: userId },
            { blackUserId: userId }
          ]
        }
      });
    } else {
      // Keep games but anonymize user reference
      await tx.game.updateMany({
        where: { whiteUserId: userId },
        data: { whiteUserId: null }
      });
      await tx.game.updateMany({
        where: { blackUserId: userId },
        data: { blackUserId: null }
      });
    }

    await tx.organizationMember.deleteMany({ where: { userId } });
    await tx.userStatistics.delete({ where: { userId } });
    await tx.userPreferences.delete({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });
  }

  // Log GDPR-related events for compliance audit
  private async logGDPREvent(
    userId: string,
    event: 'consent_updated' | 'data_exported' | 'data_deleted' | 'data_breach' | 'access_request',
    details: any
  ): Promise<void> {
    await this.db.gdprLog.create({
      data: {
        userId,
        event,
        details: JSON.stringify(details),
        timestamp: new Date(),
      }
    });
  }

  // Generate privacy policy compliance report
  async generateComplianceReport(organizationId?: string): Promise<any> {
    const whereClause = organizationId ? {
      organizations: {
        some: { organizationId }
      }
    } : {};

    const [
      totalUsers,
      activeUsers,
      consentStats,
      dataExports,
      deletionRequests,
    ] = await Promise.all([
      this.db.user.count({ where: whereClause }),
      this.db.user.count({
        where: {
          ...whereClause,
          lastActiveAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      }),
      this.db.userConsent.groupBy({
        by: ['consentType', 'granted'],
        _count: true,
      }),
      this.db.gdprLog.count({
        where: { event: 'data_exported' }
      }),
      this.db.gdprLog.count({
        where: { event: 'data_deleted' }
      }),
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
      },
      consent: consentStats.reduce((acc, stat) => {
        const key = `${stat.consentType}_${stat.granted}`;
        acc[key] = stat._count;
        return acc;
      }, {} as Record<string, number>),
      gdprRequests: {
        dataExports,
        deletionRequests,
      },
      dataRetention: DATA_PROCESSING_PURPOSES,
      lastUpdated: new Date().toISOString(),
    };
  }

  // Validate data processing compliance
  async validateCompliance(userId: string, purpose: string): Promise<{
    compliant: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];

    // Check consent requirements
    const hasConsent = await this.hasRequiredConsent(userId, purpose);
    if (!hasConsent) {
      issues.push(`Missing required consent for purpose: ${purpose}`);
    }

    // Check data retention
    const user = await this.db.user.findUnique({
      where: { clerkId: userId },
      select: { lastActiveAt: true, createdAt: true }
    });

    if (user) {
      const processingPurpose = DATA_PROCESSING_PURPOSES.find(p => p.purpose === purpose);
      if (processingPurpose) {
        // Simple retention check - would be more complex in real implementation
        const daysSinceActivity = Math.floor(
          (Date.now() - (user.lastActiveAt?.getTime() || Date.now())) / (1000 * 60 * 60 * 24)
        );

        if (daysSinceActivity > 730) { // 2 years
          issues.push('Data may exceed retention period');
        }
      }
    }

    return {
      compliant: issues.length === 0,
      issues,
    };
  }
}

// Cookie consent utility
export function generateCookieConsentBanner(): {
  essential: string[];
  analytics: string[];
  marketing: string[];
  personalization: string[];
} {
  return {
    essential: [
      'Authentication tokens',
      'Session management',
      'Security preferences',
      'CSRF protection',
    ],
    analytics: [
      'Google Analytics',
      'PostHog usage tracking',
      'Performance monitoring',
      'Error tracking',
    ],
    marketing: [
      'Email campaign tracking',
      'Social media pixels',
      'Conversion tracking',
      'Retargeting pixels',
    ],
    personalization: [
      'AI coaching preferences',
      'Content recommendations',
      'Interface customization',
      'Learning progress tracking',
    ],
  };
}

// Data retention scheduler
export class DataRetentionScheduler {
  private db: ReturnType<typeof createSystemDatabaseClient>;

  constructor() {
    this.db = createSystemDatabaseClient();
  }

  async runRetentionCleanup(): Promise<void> {
    // Clean up expired invitations (handled by general cleanup)
    // Clean up old activity logs (handled by general cleanup)
    // Clean up unused analytics data

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    // Clean up old GDPR logs (keep for 7 years for compliance)
    const sevenYearsAgo = new Date();
    sevenYearsAgo.setFullYear(sevenYearsAgo.getFullYear() - 7);

    await this.db.gdprLog.deleteMany({
      where: {
        timestamp: { lt: sevenYearsAgo }
      }
    });

    console.log('Data retention cleanup completed');
  }
}

export const gdprManager = new GDPRManager();