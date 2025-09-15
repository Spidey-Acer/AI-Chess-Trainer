import { z } from 'zod';
import { StudentModel, LearningSession, SkillAssessment } from '../types';

// Webhook event schemas
const WebhookEventSchema = z.object({
  id: z.string(),
  type: z.enum([
    'student.skill_updated',
    'student.milestone_achieved',
    'student.weakness_detected',
    'session.completed',
    'session.abandoned',
    'content.recommended',
    'difficulty.adjusted',
    'remediation.triggered',
    'assessment.completed',
    'learning_path.updated',
  ]),
  timestamp: z.string().datetime(),
  data: z.record(z.any()),
  metadata: z.object({
    source: z.string(),
    version: z.string(),
    correlationId: z.string().optional(),
  }),
});

const WebhookConfigSchema = z.object({
  url: z.string().url(),
  secret: z.string().min(32),
  events: z.array(z.string()),
  retryPolicy: z.object({
    maxRetries: z.number().min(0).max(10),
    backoffMultiplier: z.number().min(1),
    initialDelay: z.number().min(100),
  }),
  timeout: z.number().min(1000).max(30000),
  headers: z.record(z.string()).optional(),
});

export type WebhookEvent = z.infer<typeof WebhookEventSchema>;
export type WebhookConfig = z.infer<typeof WebhookConfigSchema>;

interface WebhookSubscription {
  id: string;
  config: WebhookConfig;
  isActive: boolean;
  createdAt: Date;
  lastDelivery?: Date;
  deliveryStats: {
    totalSent: number;
    successful: number;
    failed: number;
    lastStatus: number;
  };
}

export class WebhookManager {
  private subscriptions = new Map<string, WebhookSubscription>();
  private eventQueue: WebhookEvent[] = [];
  private processing = false;
  private retryQueue = new Map<string, { event: WebhookEvent; subscription: WebhookSubscription; attempt: number }>();

  constructor() {
    this.loadSubscriptions();
    this.startEventProcessor();
  }

  private loadSubscriptions(): void {
    // Load webhook subscriptions from database or configuration
    // This would typically be loaded from persistent storage
    const savedSubscriptions = process.env.WEBHOOK_SUBSCRIPTIONS;
    if (savedSubscriptions) {
      try {
        const subscriptions = JSON.parse(savedSubscriptions);
        subscriptions.forEach((sub: any) => {
          this.subscriptions.set(sub.id, {
            ...sub,
            config: WebhookConfigSchema.parse(sub.config),
            createdAt: new Date(sub.createdAt),
            lastDelivery: sub.lastDelivery ? new Date(sub.lastDelivery) : undefined,
          });
        });
      } catch (error) {
        console.error('Failed to load webhook subscriptions:', error);
      }
    }
  }

  // Subscription Management
  addSubscription(config: WebhookConfig): string {
    const subscription: WebhookSubscription = {
      id: this.generateId(),
      config: WebhookConfigSchema.parse(config),
      isActive: true,
      createdAt: new Date(),
      deliveryStats: {
        totalSent: 0,
        successful: 0,
        failed: 0,
        lastStatus: 0,
      },
    };

    this.subscriptions.set(subscription.id, subscription);
    this.saveSubscriptions();
    return subscription.id;
  }

  removeSubscription(subscriptionId: string): boolean {
    const removed = this.subscriptions.delete(subscriptionId);
    if (removed) {
      this.saveSubscriptions();
    }
    return removed;
  }

  updateSubscription(subscriptionId: string, updates: Partial<WebhookConfig>): boolean {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      return false;
    }

    subscription.config = WebhookConfigSchema.parse({
      ...subscription.config,
      ...updates,
    });

    this.saveSubscriptions();
    return true;
  }

  toggleSubscription(subscriptionId: string, isActive: boolean): boolean {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      return false;
    }

    subscription.isActive = isActive;
    this.saveSubscriptions();
    return true;
  }

  getSubscriptions(): WebhookSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  getSubscription(subscriptionId: string): WebhookSubscription | undefined {
    return this.subscriptions.get(subscriptionId);
  }

  // Event Publishing
  async publishEvent(type: WebhookEvent['type'], data: Record<string, any>, metadata?: Partial<WebhookEvent['metadata']>): Promise<void> {
    const event: WebhookEvent = {
      id: this.generateId(),
      type,
      timestamp: new Date().toISOString(),
      data,
      metadata: {
        source: 'chessmind-adaptive-learning',
        version: '1.0.0',
        ...metadata,
      },
    };

    this.eventQueue.push(event);

    // Process immediately if not already processing
    if (!this.processing) {
      this.processEventQueue();
    }
  }

  // Convenience methods for common events
  async publishSkillUpdate(studentId: string, skill: string, oldRating: number, newRating: number): Promise<void> {
    await this.publishEvent('student.skill_updated', {
      studentId,
      skill,
      oldRating,
      newRating,
      improvement: newRating - oldRating,
    });
  }

  async publishMilestoneAchieved(studentId: string, milestone: string, details: Record<string, any>): Promise<void> {
    await this.publishEvent('student.milestone_achieved', {
      studentId,
      milestone,
      ...details,
    });
  }

  async publishWeaknessDetected(studentId: string, weakness: string, severity: number, recommendations: string[]): Promise<void> {
    await this.publishEvent('student.weakness_detected', {
      studentId,
      weakness,
      severity,
      recommendations,
    });
  }

  async publishSessionCompleted(session: LearningSession): Promise<void> {
    await this.publishEvent('session.completed', {
      sessionId: session.id,
      studentId: session.studentId,
      duration: session.endTime ? session.endTime.getTime() - session.startTime.getTime() : 0,
      activitiesCompleted: session.activities.length,
      averageScore: session.activities.reduce((sum, a) => sum + (a.score || 0), 0) / session.activities.length,
      skillsImproved: session.activities.map(a => a.skill),
    });
  }

  async publishContentRecommended(studentId: string, recommendations: Array<{ id: string; type: string; difficulty: number; reason: string }>): Promise<void> {
    await this.publishEvent('content.recommended', {
      studentId,
      recommendations,
      count: recommendations.length,
    });
  }

  async publishDifficultyAdjusted(studentId: string, skill: string, oldDifficulty: number, newDifficulty: number, reason: string): Promise<void> {
    await this.publishEvent('difficulty.adjusted', {
      studentId,
      skill,
      oldDifficulty,
      newDifficulty,
      adjustment: newDifficulty - oldDifficulty,
      reason,
    });
  }

  // Event Processing
  private async processEventQueue(): Promise<void> {
    if (this.processing || this.eventQueue.length === 0) {
      return;
    }

    this.processing = true;

    try {
      while (this.eventQueue.length > 0) {
        const event = this.eventQueue.shift()!;
        await this.deliverEvent(event);
      }
    } catch (error) {
      console.error('Error processing webhook event queue:', error);
    } finally {
      this.processing = false;
    }
  }

  private async deliverEvent(event: WebhookEvent): Promise<void> {
    const relevantSubscriptions = Array.from(this.subscriptions.values())
      .filter(sub => sub.isActive && sub.config.events.includes(event.type));

    const deliveryPromises = relevantSubscriptions.map(subscription =>
      this.deliverToSubscription(event, subscription)
    );

    await Promise.allSettled(deliveryPromises);
  }

  private async deliverToSubscription(event: WebhookEvent, subscription: WebhookSubscription): Promise<void> {
    try {
      const signature = this.generateSignature(event, subscription.config.secret);

      const response = await fetch(subscription.config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event.type,
          'X-Webhook-ID': event.id,
          'X-Webhook-Timestamp': event.timestamp,
          'User-Agent': 'ChessMind-Webhooks/1.0',
          ...subscription.config.headers,
        },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(subscription.config.timeout),
      });

      subscription.deliveryStats.totalSent++;
      subscription.deliveryStats.lastStatus = response.status;
      subscription.lastDelivery = new Date();

      if (response.ok) {
        subscription.deliveryStats.successful++;
        console.log(`Webhook delivered successfully to ${subscription.config.url} for event ${event.type}`);
      } else {
        subscription.deliveryStats.failed++;
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      subscription.deliveryStats.failed++;
      console.error(`Webhook delivery failed for ${subscription.config.url}:`, error);

      // Schedule retry
      this.scheduleRetry(event, subscription, 1);
    }

    this.saveSubscriptions();
  }

  private scheduleRetry(event: WebhookEvent, subscription: WebhookSubscription, attempt: number): void {
    if (attempt > subscription.config.retryPolicy.maxRetries) {
      console.error(`Max retries exceeded for webhook ${subscription.id}, event ${event.id}`);
      return;
    }

    const delay = subscription.config.retryPolicy.initialDelay *
      Math.pow(subscription.config.retryPolicy.backoffMultiplier, attempt - 1);

    const retryKey = `${subscription.id}-${event.id}`;
    this.retryQueue.set(retryKey, { event, subscription, attempt });

    setTimeout(async () => {
      const retryData = this.retryQueue.get(retryKey);
      if (retryData) {
        this.retryQueue.delete(retryKey);
        console.log(`Retrying webhook delivery (attempt ${attempt}) for ${subscription.config.url}`);

        try {
          await this.deliverToSubscription(event, subscription);
        } catch (error) {
          this.scheduleRetry(event, subscription, attempt + 1);
        }
      }
    }, delay);
  }

  private generateSignature(event: WebhookEvent, secret: string): string {
    const crypto = require('crypto');
    const payload = JSON.stringify(event);
    return `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;
  }

  // Verification for incoming webhook validation
  static verifySignature(payload: string, signature: string, secret: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }

  // Utility Methods
  private generateId(): string {
    return `wh_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private saveSubscriptions(): void {
    // Save subscriptions to persistent storage
    const subscriptionsData = Array.from(this.subscriptions.values()).map(sub => ({
      ...sub,
      createdAt: sub.createdAt.toISOString(),
      lastDelivery: sub.lastDelivery?.toISOString(),
    }));

    // This would typically save to a database
    // For now, we'll use environment variable as an example
    process.env.WEBHOOK_SUBSCRIPTIONS = JSON.stringify(subscriptionsData);
  }

  private startEventProcessor(): void {
    // Process event queue every 5 seconds
    setInterval(() => {
      if (!this.processing && this.eventQueue.length > 0) {
        this.processEventQueue();
      }
    }, 5000);
  }

  // Management and Monitoring
  getDeliveryStats(): Record<string, any> {
    const subscriptions = Array.from(this.subscriptions.values());

    return {
      totalSubscriptions: subscriptions.length,
      activeSubscriptions: subscriptions.filter(s => s.isActive).length,
      totalDeliveries: subscriptions.reduce((sum, s) => sum + s.deliveryStats.totalSent, 0),
      successfulDeliveries: subscriptions.reduce((sum, s) => sum + s.deliveryStats.successful, 0),
      failedDeliveries: subscriptions.reduce((sum, s) => sum + s.deliveryStats.failed, 0),
      queuedEvents: this.eventQueue.length,
      retryingEvents: this.retryQueue.size,
    };
  }

  async testWebhook(subscriptionId: string): Promise<{ success: boolean; statusCode?: number; error?: string; responseTime: number }> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      return { success: false, error: 'Subscription not found', responseTime: 0 };
    }

    const testEvent: WebhookEvent = {
      id: 'test_' + this.generateId(),
      type: 'student.skill_updated',
      timestamp: new Date().toISOString(),
      data: {
        test: true,
        message: 'This is a test webhook event',
      },
      metadata: {
        source: 'chessmind-webhook-test',
        version: '1.0.0',
      },
    };

    const startTime = Date.now();

    try {
      const signature = this.generateSignature(testEvent, subscription.config.secret);

      const response = await fetch(subscription.config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': testEvent.type,
          'X-Webhook-ID': testEvent.id,
          'X-Webhook-Timestamp': testEvent.timestamp,
          'X-Webhook-Test': 'true',
          'User-Agent': 'ChessMind-Webhooks/1.0',
          ...subscription.config.headers,
        },
        body: JSON.stringify(testEvent),
        signal: AbortSignal.timeout(subscription.config.timeout),
      });

      const responseTime = Date.now() - startTime;

      return {
        success: response.ok,
        statusCode: response.status,
        responseTime,
        error: response.ok ? undefined : `HTTP ${response.status}: ${response.statusText}`,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        responseTime,
      };
    }
  }

  clearRetryQueue(): void {
    this.retryQueue.clear();
  }

  getEventQueue(): WebhookEvent[] {
    return [...this.eventQueue];
  }

  clearEventQueue(): void {
    this.eventQueue.length = 0;
  }
}

// Singleton instance
export const webhookManager = new WebhookManager();