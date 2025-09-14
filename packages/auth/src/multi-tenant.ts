// Multi-tenancy implementation for schools and organizations
import { createDatabaseClient } from '@chessmind/database';

export interface TenantContext {
  userId: string;
  organizationId?: string;
  role: string;
  permissions: string[];
}

export class MultiTenantManager {
  private context: TenantContext;
  private db: ReturnType<typeof createDatabaseClient>;

  constructor(context: TenantContext) {
    this.context = context;
    this.db = createDatabaseClient({
      userId: context.userId,
      organizationId: context.organizationId,
    });
  }

  // Get user's organizations with their roles
  async getUserOrganizations() {
    const user = await this.db.user.findUnique({
      where: { clerkId: this.context.userId },
      include: {
        organizations: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                slug: true,
                type: true,
                subscriptionTier: true,
                logoUrl: true,
              }
            }
          }
        }
      }
    });

    return user?.organizations.map(membership => ({
      ...membership.organization,
      role: membership.role,
      joinedAt: membership.joinedAt,
    })) || [];
  }

  // Switch organization context
  async switchOrganization(organizationId: string) {
    // Verify user has access to this organization
    const membership = await this.db.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: this.context.userId,
          organizationId,
        }
      },
      include: {
        organization: true
      }
    });

    if (!membership) {
      throw new Error('Access denied to organization');
    }

    // Update context
    this.context.organizationId = organizationId;
    this.context.role = membership.role;

    // Recreate database client with new context
    this.db = createDatabaseClient({
      userId: this.context.userId,
      organizationId: organizationId,
    });

    return {
      organization: membership.organization,
      role: membership.role,
    };
  }

  // Get organization-scoped data
  async getOrganizationData() {
    if (!this.context.organizationId) {
      throw new Error('No organization context');
    }

    const organization = await this.db.organization.findUnique({
      where: { id: this.context.organizationId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatarUrl: true,
                lastActiveAt: true,
                rating: true,
              }
            }
          }
        },
        classes: {
          include: {
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    rating: true,
                  }
                }
              }
            }
          }
        },
        tournaments: {
          select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
            participantCount: true,
          }
        }
      }
    });

    return organization;
  }

  // Create organization with owner
  async createOrganization(data: {
    name: string;
    slug: string;
    type: 'SCHOOL' | 'CLUB' | 'ACADEMY' | 'ENTERPRISE';
    description?: string;
  }) {
    const user = await this.db.user.findUnique({
      where: { clerkId: this.context.userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if slug is available
    const existingOrg = await this.db.organization.findUnique({
      where: { slug: data.slug }
    });

    if (existingOrg) {
      throw new Error('Organization slug already taken');
    }

    const organization = await this.db.organization.create({
      data: {
        ...data,
        subscriptionTier: 'FREE',
        maxMembers: data.type === 'ENTERPRISE' ? 1000 : 50,
        ownerId: user.id,
        settings: {
          allowPublicJoin: false,
          requireApproval: true,
          enableTournaments: true,
          enableAnalysis: true,
        },
        members: {
          create: {
            userId: user.id,
            role: 'ADMIN',
          }
        }
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              }
            }
          }
        }
      }
    });

    // Update context to new organization
    this.context.organizationId = organization.id;
    this.context.role = 'ADMIN';

    return organization;
  }

  // Get organization settings
  async getOrganizationSettings() {
    if (!this.context.organizationId) {
      throw new Error('No organization context');
    }

    const organization = await this.db.organization.findUnique({
      where: { id: this.context.organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        website: true,
        type: true,
        subscriptionTier: true,
        maxMembers: true,
        settings: true,
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        },
        _count: {
          select: {
            members: true,
            classes: true,
            tournaments: true,
          }
        }
      }
    });

    return organization;
  }

  // Update organization settings
  async updateOrganizationSettings(data: {
    name?: string;
    description?: string;
    logoUrl?: string;
    website?: string;
    settings?: any;
  }) {
    if (!this.context.organizationId) {
      throw new Error('No organization context');
    }

    // Check if user is admin
    if (!['ADMIN'].includes(this.context.role)) {
      throw new Error('Insufficient permissions');
    }

    const organization = await this.db.organization.update({
      where: { id: this.context.organizationId },
      data,
    });

    return organization;
  }

  // Get organization analytics
  async getOrganizationAnalytics() {
    if (!this.context.organizationId) {
      throw new Error('No organization context');
    }

    // Check permissions
    if (!['ADMIN', 'TEACHER'].includes(this.context.role)) {
      throw new Error('Insufficient permissions');
    }

    const [
      memberCount,
      activeMembers,
      totalGames,
      totalPuzzleAttempts,
      classCount,
      tournamentCount
    ] = await Promise.all([
      this.db.organizationMember.count({
        where: { organizationId: this.context.organizationId }
      }),
      this.db.organizationMember.count({
        where: {
          organizationId: this.context.organizationId,
          user: {
            lastActiveAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        }
      }),
      this.db.game.count({
        where: {
          OR: [
            {
              whiteUser: {
                organizations: {
                  some: { organizationId: this.context.organizationId }
                }
              }
            },
            {
              blackUser: {
                organizations: {
                  some: { organizationId: this.context.organizationId }
                }
              }
            }
          ]
        }
      }),
      this.db.puzzleAttempt.count({
        where: {
          user: {
            organizations: {
              some: { organizationId: this.context.organizationId }
            }
          }
        }
      }),
      this.db.class.count({
        where: { organizationId: this.context.organizationId }
      }),
      this.db.tournament.count({
        where: { organizationId: this.context.organizationId }
      })
    ]);

    return {
      members: {
        total: memberCount,
        active: activeMembers,
        activeRate: memberCount > 0 ? (activeMembers / memberCount) * 100 : 0,
      },
      activity: {
        totalGames,
        totalPuzzleAttempts,
        gamesPerMember: memberCount > 0 ? totalGames / memberCount : 0,
        puzzlesPerMember: memberCount > 0 ? totalPuzzleAttempts / memberCount : 0,
      },
      structure: {
        classes: classCount,
        tournaments: tournamentCount,
      }
    };
  }

  // Data isolation verification
  async verifyDataIsolation(resourceType: string, resourceId: string): Promise<boolean> {
    if (!this.context.organizationId) {
      return true; // Personal data, no isolation needed
    }

    // Verify resource belongs to current organization
    switch (resourceType) {
      case 'class':
        const classResource = await this.db.class.findFirst({
          where: {
            id: resourceId,
            organizationId: this.context.organizationId
          }
        });
        return Boolean(classResource);

      case 'tournament':
        const tournamentResource = await this.db.tournament.findFirst({
          where: {
            id: resourceId,
            organizationId: this.context.organizationId
          }
        });
        return Boolean(tournamentResource);

      case 'member':
        const memberResource = await this.db.organizationMember.findFirst({
          where: {
            userId: resourceId,
            organizationId: this.context.organizationId
          }
        });
        return Boolean(memberResource);

      default:
        return false;
    }
  }
}

// Helper function to create multi-tenant manager
export function createMultiTenantManager(context: TenantContext): MultiTenantManager {
  return new MultiTenantManager(context);
}

// React hook for multi-tenancy (would be implemented in a React context)
export interface MultiTenantContextValue {
  currentOrganization?: any;
  organizations: any[];
  switchOrganization: (organizationId: string) => Promise<void>;
  createOrganization: (data: any) => Promise<any>;
  isLoading: boolean;
}

// Organization membership utilities
export class OrganizationMembershipManager {
  private db: ReturnType<typeof createDatabaseClient>;

  constructor(private userId: string, private organizationId: string) {
    this.db = createDatabaseClient({ userId, organizationId });
  }

  async addMember(email: string, role: 'STUDENT' | 'TEACHER' | 'ADMIN') {
    const user = await this.db.user.findUnique({
      where: { email }
    });

    if (!user) {
      throw new Error('User not found');
    }

    const membership = await this.db.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: this.organizationId,
        role,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatarUrl: true,
          }
        }
      }
    });

    return membership;
  }

  async removeMember(memberId: string) {
    await this.db.organizationMember.delete({
      where: {
        id: memberId,
        organizationId: this.organizationId, // Ensure organization isolation
      }
    });
  }

  async updateMemberRole(memberId: string, role: 'STUDENT' | 'TEACHER' | 'ADMIN') {
    const membership = await this.db.organizationMember.update({
      where: {
        id: memberId,
        organizationId: this.organizationId, // Ensure organization isolation
      },
      data: { role },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatarUrl: true,
          }
        }
      }
    });

    return membership;
  }

  async getMembers(page = 1, limit = 20, role?: string) {
    const where: any = {
      organizationId: this.organizationId,
    };

    if (role) {
      where.role = role;
    }

    const [members, totalCount] = await Promise.all([
      this.db.organizationMember.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              avatarUrl: true,
              rating: true,
              lastActiveAt: true,
            }
          }
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          joinedAt: 'desc'
        }
      }),
      this.db.organizationMember.count({ where })
    ]);

    return {
      members,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
    };
  }
}