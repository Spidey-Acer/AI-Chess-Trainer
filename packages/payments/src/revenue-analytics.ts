import { stripeService } from "./stripe-service";
import { prisma } from "@chessmind/database";
import type { RevenueMetrics } from "./payment-types";

export class RevenueAnalytics {
  async getRevenueMetrics(params: {
    startDate: Date;
    endDate: Date;
    organizationId?: string;
  }): Promise<RevenueMetrics> {
    try {
      const { startDate, endDate, organizationId } = params;

      // Get subscription data from database
      const subscriptionData = await this.getSubscriptionMetrics(startDate, endDate, organizationId);

      // Get Stripe revenue data
      const stripeData = await stripeService.getRevenueMetrics({ startDate, endDate });

      // Calculate derived metrics
      const ltv = await this.calculateLTV(startDate, endDate, organizationId);
      const cac = await this.calculateCAC(startDate, endDate, organizationId);

      return {
        period: { start: startDate, end: endDate },
        mrr: subscriptionData.mrr,
        arr: subscriptionData.mrr * 12,
        churnRate: subscriptionData.churnRate,
        newCustomers: subscriptionData.newCustomers,
        upgrades: subscriptionData.upgrades,
        downgrades: subscriptionData.downgrades,
        cancellations: subscriptionData.cancellations,
        reactivations: subscriptionData.reactivations,
        ltv,
        cac,
        expansionRevenue: subscriptionData.expansionRevenue,
        contractionRevenue: subscriptionData.contractionRevenue,
      };
    } catch (error) {
      console.error("Error calculating revenue metrics:", error);
      throw error;
    }
  }

  private async getSubscriptionMetrics(
    startDate: Date,
    endDate: Date,
    organizationId?: string
  ): Promise<{
    mrr: number;
    churnRate: number;
    newCustomers: number;
    upgrades: number;
    downgrades: number;
    cancellations: number;
    reactivations: number;
    expansionRevenue: number;
    contractionRevenue: number;
  }> {
    const whereClause = organizationId
      ? { organizations: { some: { organizationId } } }
      : {};

    // Get current active subscriptions
    const activeSubscriptions = await prisma.user.findMany({
      where: {
        ...whereClause,
        subscriptionTier: { not: "FREE" },
        subscriptionId: { not: null },
      },
      select: {
        subscriptionTier: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Calculate MRR based on subscription tiers
    const mrr = activeSubscriptions.reduce((total, sub) => {
      const tierPrices = {
        STUDENT: 4.99,
        PREMIUM: 14.99,
        PRO: 29.99,
        COACH: 49.99,
        ENTERPRISE: 0, // Custom pricing, would need separate handling
      };
      return total + (tierPrices[sub.subscriptionTier as keyof typeof tierPrices] || 0);
    }, 0);

    // Get new customers in period
    const newCustomers = await prisma.user.count({
      where: {
        ...whereClause,
        createdAt: { gte: startDate, lte: endDate },
        subscriptionTier: { not: "FREE" },
      },
    });

    // Get cancelled subscriptions in period
    const cancellations = await prisma.user.count({
      where: {
        ...whereClause,
        updatedAt: { gte: startDate, lte: endDate },
        subscriptionTier: "FREE",
        // Would need additional logic to detect if this was a cancellation vs new free user
      },
    });

    // Calculate churn rate
    const churnRate = activeSubscriptions.length > 0 ? cancellations / activeSubscriptions.length : 0;

    // For this basic implementation, we'll return simplified metrics
    // In a real implementation, you'd track subscription changes more precisely
    return {
      mrr,
      churnRate,
      newCustomers,
      upgrades: 0, // Would need subscription change tracking
      downgrades: 0, // Would need subscription change tracking
      cancellations,
      reactivations: 0, // Would need reactivation tracking
      expansionRevenue: 0, // Revenue from upgrades
      contractionRevenue: 0, // Revenue lost from downgrades
    };
  }

  private async calculateLTV(
    startDate: Date,
    endDate: Date,
    organizationId?: string
  ): Promise<number> {
    // Simplified LTV calculation: Average revenue per user / churn rate
    const metrics = await this.getSubscriptionMetrics(startDate, endDate, organizationId);

    if (metrics.churnRate === 0) return 0;

    const arpu = metrics.mrr / (await this.getActiveCustomerCount(organizationId));
    return arpu / metrics.churnRate;
  }

  private async calculateCAC(
    startDate: Date,
    endDate: Date,
    organizationId?: string
  ): Promise<number> {
    // This would typically come from marketing spend data
    // For now, returning a placeholder
    const newCustomers = await prisma.user.count({
      where: {
        ...(organizationId ? { organizations: { some: { organizationId } } } : {}),
        createdAt: { gte: startDate, lte: endDate },
        subscriptionTier: { not: "FREE" },
      },
    });

    // Placeholder marketing spend - in real implementation, this would come from marketing data
    const marketingSpend = 1000; // $1000 per month marketing spend assumption

    return newCustomers > 0 ? marketingSpend / newCustomers : 0;
  }

  private async getActiveCustomerCount(organizationId?: string): Promise<number> {
    return prisma.user.count({
      where: {
        ...(organizationId ? { organizations: { some: { organizationId } } } : {}),
        subscriptionTier: { not: "FREE" },
        subscriptionId: { not: null },
      },
    });
  }

  async getCohortAnalysis(params: {
    startDate: Date;
    endDate: Date;
    organizationId?: string;
  }): Promise<{
    cohorts: Array<{
      period: string;
      customers: number;
      revenue: number;
      retentionRate: number;
    }>;
  }> {
    // Simplified cohort analysis
    // In a real implementation, you'd track customers by signup month and their retention

    const cohorts = [];
    const current = new Date(params.startDate);

    while (current <= params.endDate) {
      const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
      const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0);

      const customers = await prisma.user.count({
        where: {
          ...(params.organizationId ? { organizations: { some: { organizationId: params.organizationId } } } : {}),
          createdAt: { gte: monthStart, lte: monthEnd },
          subscriptionTier: { not: "FREE" },
        },
      });

      cohorts.push({
        period: current.toISOString().slice(0, 7), // YYYY-MM format
        customers,
        revenue: customers * 14.99, // Simplified average revenue
        retentionRate: 0.85, // Placeholder retention rate
      });

      current.setMonth(current.getMonth() + 1);
    }

    return { cohorts };
  }

  async getSubscriptionBreakdown(organizationId?: string): Promise<{
    byTier: Record<string, { count: number; revenue: number }>;
    byStatus: Record<string, number>;
  }> {
    const whereClause = organizationId
      ? { organizations: { some: { organizationId } } }
      : {};

    const subscriptions = await prisma.user.findMany({
      where: {
        ...whereClause,
        subscriptionTier: { not: "FREE" },
      },
      select: {
        subscriptionTier: true,
        // Would need to join with Stripe data for actual status
      },
    });

    const tierPrices = {
      STUDENT: 4.99,
      PREMIUM: 14.99,
      PRO: 29.99,
      COACH: 49.99,
      ENTERPRISE: 0,
    };

    const byTier = subscriptions.reduce((acc, sub) => {
      const tier = sub.subscriptionTier;
      if (!acc[tier]) {
        acc[tier] = { count: 0, revenue: 0 };
      }
      acc[tier].count++;
      acc[tier].revenue += tierPrices[tier as keyof typeof tierPrices] || 0;
      return acc;
    }, {} as Record<string, { count: number; revenue: number }>);

    // Simplified status breakdown
    const byStatus = {
      active: subscriptions.length,
      trialing: 0,
      past_due: 0,
      canceled: 0,
    };

    return { byTier, byStatus };
  }

  async getChurnAnalysis(params: {
    startDate: Date;
    endDate: Date;
    organizationId?: string;
  }): Promise<{
    churnRate: number;
    churnReasons: Record<string, number>;
    churnByTier: Record<string, number>;
    voluntaryChurn: number;
    involuntaryChurn: number;
  }> {
    // This would require tracking churn events and reasons
    // Simplified implementation for now

    return {
      churnRate: 0.05, // 5% monthly churn
      churnReasons: {
        "Price too high": 40,
        "Not using enough": 30,
        "Missing features": 20,
        "Technical issues": 10,
      },
      churnByTier: {
        STUDENT: 0.03,
        PREMIUM: 0.04,
        PRO: 0.06,
        COACH: 0.08,
      },
      voluntaryChurn: 0.04,
      involuntaryChurn: 0.01,
    };
  }
}

export const revenueAnalytics = new RevenueAnalytics();