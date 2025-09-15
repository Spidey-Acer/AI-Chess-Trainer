// Integration APIs and External System Connectors
export { ExternalSystemIntegration, externalSystemIntegration } from './external-apis';
export { WebhookManager, webhookManager } from './webhooks';

export type {
  LMSIntegration,
  AnalyticsIntegration,
  AssessmentIntegration,
  StandardLearnerRecord,
  xAPIStatement,
  WebhookEvent,
  WebhookConfig,
} from './external-apis';

// Re-export webhook types
export type { WebhookEvent as WebhookEventType, WebhookConfig as WebhookConfigType } from './webhooks';

// Integration utilities
export class IntegrationManager {
  constructor(
    private externalSystems = externalSystemIntegration,
    private webhooks = webhookManager
  ) {}

  // Comprehensive integration health check
  async checkAllIntegrationsHealth(): Promise<{
    external: {
      lms: boolean;
      analytics: boolean;
      assessment: boolean;
      xapi: boolean;
    };
    webhooks: {
      totalSubscriptions: number;
      activeSubscriptions: number;
      queuedEvents: number;
      retryingEvents: number;
    };
    overall: boolean;
  }> {
    const externalHealth = await this.externalSystems.checkIntegrationHealth();
    const webhookStats = this.webhooks.getDeliveryStats();

    const overall = Object.values(externalHealth).some(status => status) ||
                   webhookStats.activeSubscriptions > 0;

    return {
      external: externalHealth,
      webhooks: {
        totalSubscriptions: webhookStats.totalSubscriptions,
        activeSubscriptions: webhookStats.activeSubscriptions,
        queuedEvents: webhookStats.queuedEvents,
        retryingEvents: webhookStats.retryingEvents,
      },
      overall,
    };
  }

  // Unified event publishing that handles both webhooks and external analytics
  async publishLearningEvent(
    event: {
      type: WebhookEventType['type'];
      studentId: string;
      data: Record<string, any>;
      metadata?: Record<string, any>;
    }
  ): Promise<void> {
    // Publish to webhooks
    await this.webhooks.publishEvent(event.type, {
      studentId: event.studentId,
      ...event.data,
    }, {
      source: 'chessmind-adaptive-learning',
      version: '1.0.0',
      ...event.metadata,
    });

    // Track in external analytics
    await this.externalSystems.trackLearningEvent({
      userId: event.studentId,
      eventType: event.type,
      properties: {
        ...event.data,
        ...event.metadata,
      },
    });
  }

  // Helper methods for common integration scenarios
  async onStudentSkillImprovement(
    studentId: string,
    skill: string,
    oldRating: number,
    newRating: number
  ): Promise<void> {
    await this.publishLearningEvent({
      type: 'student.skill_updated',
      studentId,
      data: {
        skill,
        oldRating,
        newRating,
        improvement: newRating - oldRating,
        improvementPercentage: ((newRating - oldRating) / oldRating) * 100,
      },
    });
  }

  async onLearningSessionCompleted(
    sessionData: {
      sessionId: string;
      studentId: string;
      duration: number;
      activitiesCompleted: number;
      averageScore: number;
      skillsImproved: string[];
    }
  ): Promise<void> {
    // Publish session completion event
    await this.publishLearningEvent({
      type: 'session.completed',
      studentId: sessionData.studentId,
      data: sessionData,
    });

    // Send xAPI statement
    const statement = this.externalSystems.createLearningStatement(
      sessionData.studentId,
      sessionData.sessionId,
      'completed',
      {
        score: sessionData.averageScore,
        completion: true,
        success: sessionData.averageScore >= 70,
        duration: sessionData.duration,
      }
    );

    await this.externalSystems.sendxAPIStatement(statement);
  }

  async onWeaknessDetected(
    studentId: string,
    weakness: {
      skill: string;
      severity: number;
      description: string;
      recommendations: string[];
    }
  ): Promise<void> {
    await this.publishLearningEvent({
      type: 'student.weakness_detected',
      studentId,
      data: {
        weakness: weakness.skill,
        severity: weakness.severity,
        description: weakness.description,
        recommendations: weakness.recommendations,
      },
    });
  }

  async onMilestoneAchieved(
    studentId: string,
    milestone: {
      type: string;
      name: string;
      description: string;
      difficulty: number;
      rewardPoints?: number;
    }
  ): Promise<void> {
    await this.publishLearningEvent({
      type: 'student.milestone_achieved',
      studentId,
      data: milestone,
    });
  }

  // Batch operations for efficiency
  async batchSyncStudentProgress(
    students: Array<{
      studentId: string;
      skillUpdates: Array<{
        skill: string;
        oldRating: number;
        newRating: number;
      }>;
    }>
  ): Promise<void> {
    const events = students.flatMap(student =>
      student.skillUpdates.map(update => ({
        type: 'student.skill_updated' as const,
        studentId: student.studentId,
        data: {
          skill: update.skill,
          oldRating: update.oldRating,
          newRating: update.newRating,
          improvement: update.newRating - update.oldRating,
        },
      }))
    );

    // Publish all events
    const publishPromises = events.map(event => this.publishLearningEvent(event));
    await Promise.allSettled(publishPromises);
  }

  // Configuration management
  async configureIntegration(
    type: 'lms' | 'analytics' | 'assessment' | 'webhook',
    config: any
  ): Promise<{ success: boolean; error?: string }> {
    try {
      switch (type) {
        case 'webhook':
          const subscriptionId = this.webhooks.addSubscription(config);
          return { success: true };

        case 'lms':
        case 'analytics':
        case 'assessment':
          // These would typically be configured through environment variables
          // or a configuration management system
          console.log(`Configuration for ${type} integration received`);
          return { success: true };

        default:
          return { success: false, error: `Unknown integration type: ${type}` };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Configuration failed',
      };
    }
  }

  // Monitoring and diagnostics
  getIntegrationReport(): {
    external: any;
    webhooks: any;
    recommendations: string[];
  } {
    const webhookStats = this.webhooks.getDeliveryStats();
    const recommendations: string[] = [];

    // Generate recommendations based on stats
    if (webhookStats.failedDeliveries > webhookStats.successfulDeliveries * 0.1) {
      recommendations.push('High webhook failure rate detected. Check endpoint health.');
    }

    if (webhookStats.queuedEvents > 100) {
      recommendations.push('Large event queue detected. Consider scaling webhook processing.');
    }

    if (webhookStats.activeSubscriptions === 0) {
      recommendations.push('No active webhook subscriptions. Consider setting up integrations.');
    }

    return {
      external: {}, // Would include external system health details
      webhooks: webhookStats,
      recommendations,
    };
  }

  // Cleanup and maintenance
  async performMaintenance(): Promise<void> {
    // Clear old retry attempts
    this.webhooks.clearRetryQueue();

    // Could include other maintenance tasks like:
    // - Cleaning up old event logs
    // - Refreshing API tokens
    // - Updating configuration

    console.log('Integration maintenance completed');
  }
}

// Singleton instance
export const integrationManager = new IntegrationManager();