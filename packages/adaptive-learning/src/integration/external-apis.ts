import { z } from 'zod';
import { StudentModel, LearningSession, SkillAssessment } from '../types';

// External system schemas
const LMSIntegrationSchema = z.object({
  lmsType: z.enum(['moodle', 'canvas', 'blackboard', 'schoology']),
  apiEndpoint: z.string().url(),
  apiKey: z.string(),
  courseId: z.string(),
  syncFrequency: z.number().min(300), // minimum 5 minutes
});

const AnalyticsIntegrationSchema = z.object({
  platform: z.enum(['google_analytics', 'mixpanel', 'amplitude', 'custom']),
  trackingId: z.string(),
  apiKey: z.string().optional(),
  customEndpoint: z.string().url().optional(),
});

const AssessmentIntegrationSchema = z.object({
  provider: z.enum(['pearson', 'ets', 'cambridge', 'custom']),
  apiEndpoint: z.string().url(),
  credentials: z.object({
    clientId: z.string(),
    clientSecret: z.string(),
  }),
  assessmentTypes: z.array(z.string()),
});

export type LMSIntegration = z.infer<typeof LMSIntegrationSchema>;
export type AnalyticsIntegration = z.infer<typeof AnalyticsIntegrationSchema>;
export type AssessmentIntegration = z.infer<typeof AssessmentIntegrationSchema>;

// Standard data exchange formats
export interface StandardLearnerRecord {
  learnerId: string;
  courseId: string;
  competencies: Array<{
    id: string;
    level: number;
    mastery: number;
    lastAssessed: Date;
  }>;
  learningPath: Array<{
    activityId: string;
    status: 'not_started' | 'in_progress' | 'completed';
    score?: number;
    timeSpent: number;
  }>;
  adaptiveRecommendations: Array<{
    type: 'content' | 'difficulty' | 'modality';
    recommendation: string;
    confidence: number;
  }>;
}

export interface xAPIStatement {
  actor: {
    name: string;
    mbox: string;
  };
  verb: {
    id: string;
    display: Record<string, string>;
  };
  object: {
    id: string;
    definition: {
      name: Record<string, string>;
      description: Record<string, string>;
      type: string;
    };
  };
  result?: {
    score?: {
      scaled: number;
      raw: number;
      min: number;
      max: number;
    };
    completion: boolean;
    success: boolean;
    duration?: string;
  };
  context?: {
    instructor?: {
      name: string;
      mbox: string;
    };
    team?: {
      name: string;
    };
    contextActivities?: {
      parent?: Array<{ id: string }>;
      category?: Array<{ id: string }>;
    };
  };
  timestamp: string;
}

export class ExternalSystemIntegration {
  private lmsConfig?: LMSIntegration;
  private analyticsConfig?: AnalyticsIntegration;
  private assessmentConfig?: AssessmentIntegration;
  private xapiEndpoint?: string;

  constructor() {
    // Initialize with environment variables or config
    this.loadConfigurations();
  }

  private loadConfigurations(): void {
    // Load from environment or database
    const lmsConfig = process.env.LMS_CONFIG;
    const analyticsConfig = process.env.ANALYTICS_CONFIG;
    const assessmentConfig = process.env.ASSESSMENT_CONFIG;

    if (lmsConfig) {
      this.lmsConfig = LMSIntegrationSchema.parse(JSON.parse(lmsConfig));
    }
    if (analyticsConfig) {
      this.analyticsConfig = AnalyticsIntegrationSchema.parse(JSON.parse(analyticsConfig));
    }
    if (assessmentConfig) {
      this.assessmentConfig = AssessmentIntegrationSchema.parse(JSON.parse(assessmentConfig));
    }

    this.xapiEndpoint = process.env.XAPI_ENDPOINT;
  }

  // LMS Integration Methods
  async syncWithLMS(studentModel: StudentModel): Promise<void> {
    if (!this.lmsConfig) {
      throw new Error('LMS integration not configured');
    }

    const learnerRecord = this.convertToStandardFormat(studentModel);

    try {
      const response = await fetch(`${this.lmsConfig.apiEndpoint}/learners`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.lmsConfig.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(learnerRecord),
      });

      if (!response.ok) {
        throw new Error(`LMS sync failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Successfully synced with LMS:', result);
    } catch (error) {
      console.error('LMS sync error:', error);
      throw error;
    }
  }

  async fetchLMSGrades(studentId: string): Promise<Array<{ assignment: string; grade: number; maxGrade: number }>> {
    if (!this.lmsConfig) {
      throw new Error('LMS integration not configured');
    }

    try {
      const response = await fetch(
        `${this.lmsConfig.apiEndpoint}/courses/${this.lmsConfig.courseId}/students/${studentId}/grades`,
        {
          headers: {
            'Authorization': `Bearer ${this.lmsConfig.apiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch grades: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching LMS grades:', error);
      throw error;
    }
  }

  // Analytics Integration Methods
  async trackLearningEvent(event: {
    userId: string;
    eventType: string;
    properties: Record<string, any>;
    timestamp?: Date;
  }): Promise<void> {
    if (!this.analyticsConfig) {
      console.warn('Analytics integration not configured');
      return;
    }

    const payload = {
      event: event.eventType,
      userId: event.userId,
      properties: {
        ...event.properties,
        timestamp: event.timestamp || new Date(),
        source: 'chessmind-adaptive-learning',
      },
    };

    try {
      switch (this.analyticsConfig.platform) {
        case 'mixpanel':
          await this.sendToMixpanel(payload);
          break;
        case 'amplitude':
          await this.sendToAmplitude(payload);
          break;
        case 'custom':
          await this.sendToCustomAnalytics(payload);
          break;
        default:
          console.warn(`Unsupported analytics platform: ${this.analyticsConfig.platform}`);
      }
    } catch (error) {
      console.error('Analytics tracking error:', error);
      // Non-blocking error - don't throw
    }
  }

  private async sendToMixpanel(payload: any): Promise<void> {
    // Mixpanel implementation
    await fetch('https://api.mixpanel.com/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: payload.event,
        properties: {
          ...payload.properties,
          token: this.analyticsConfig!.trackingId,
          distinct_id: payload.userId,
        },
      }),
    });
  }

  private async sendToAmplitude(payload: any): Promise<void> {
    // Amplitude implementation
    await fetch('https://api2.amplitude.com/2/httpapi', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.analyticsConfig!.apiKey}`,
      },
      body: JSON.stringify({
        api_key: this.analyticsConfig!.trackingId,
        events: [{
          user_id: payload.userId,
          event_type: payload.event,
          event_properties: payload.properties,
        }],
      }),
    });
  }

  private async sendToCustomAnalytics(payload: any): Promise<void> {
    if (!this.analyticsConfig!.customEndpoint) {
      throw new Error('Custom analytics endpoint not configured');
    }

    await fetch(this.analyticsConfig!.customEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  // Assessment Integration Methods
  async submitExternalAssessment(assessment: {
    studentId: string;
    assessmentType: string;
    responses: Array<{ questionId: string; response: any }>;
    timeSpent: number;
  }): Promise<{ score: number; feedback: string; recommendations: string[] }> {
    if (!this.assessmentConfig) {
      throw new Error('Assessment integration not configured');
    }

    try {
      const response = await fetch(`${this.assessmentConfig.apiEndpoint}/assessments/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await this.getAssessmentToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(assessment),
      });

      if (!response.ok) {
        throw new Error(`Assessment submission failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Assessment submission error:', error);
      throw error;
    }
  }

  private async getAssessmentToken(): Promise<string> {
    if (!this.assessmentConfig) {
      throw new Error('Assessment configuration missing');
    }

    const response = await fetch(`${this.assessmentConfig.apiEndpoint}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: this.assessmentConfig.credentials.clientId,
        client_secret: this.assessmentConfig.credentials.clientSecret,
        grant_type: 'client_credentials',
      }),
    });

    const result = await response.json();
    return result.access_token;
  }

  // xAPI Integration Methods
  async sendxAPIStatement(statement: xAPIStatement): Promise<void> {
    if (!this.xapiEndpoint) {
      console.warn('xAPI endpoint not configured');
      return;
    }

    try {
      const response = await fetch(`${this.xapiEndpoint}/statements`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Experience-API-Version': '1.0.3',
        },
        body: JSON.stringify(statement),
      });

      if (!response.ok) {
        throw new Error(`xAPI statement failed: ${response.statusText}`);
      }
    } catch (error) {
      console.error('xAPI statement error:', error);
      // Non-blocking error for analytics
    }
  }

  createLearningStatement(
    studentId: string,
    activityId: string,
    verb: string,
    result?: {
      score?: number;
      completion?: boolean;
      success?: boolean;
      duration?: number;
    }
  ): xAPIStatement {
    return {
      actor: {
        name: `Student ${studentId}`,
        mbox: `mailto:student${studentId}@chessmind.ai`,
      },
      verb: {
        id: `http://adlnet.gov/expapi/verbs/${verb}`,
        display: { 'en-US': verb },
      },
      object: {
        id: `http://chessmind.ai/activities/${activityId}`,
        definition: {
          name: { 'en-US': `Chess Learning Activity ${activityId}` },
          description: { 'en-US': 'Adaptive chess learning activity' },
          type: 'http://adlnet.gov/expapi/activities/lesson',
        },
      },
      result: result ? {
        score: result.score ? {
          scaled: result.score / 100,
          raw: result.score,
          min: 0,
          max: 100,
        } : undefined,
        completion: result.completion,
        success: result.success,
        duration: result.duration ? `PT${result.duration}S` : undefined,
      } : undefined,
      timestamp: new Date().toISOString(),
    };
  }

  // Data Format Conversion Methods
  private convertToStandardFormat(studentModel: StudentModel): StandardLearnerRecord {
    return {
      learnerId: studentModel.userId,
      courseId: 'chess-training',
      competencies: Object.entries(studentModel.skills).map(([skill, rating]) => ({
        id: skill,
        level: Math.floor(rating.rating / 200), // Convert Elo to level
        mastery: rating.confidence,
        lastAssessed: rating.lastUpdated,
      })),
      learningPath: [], // Would be populated from learning session data
      adaptiveRecommendations: [], // Would be populated from recommendation engine
    };
  }

  // Batch Operations
  async batchSyncStudents(studentModels: StudentModel[]): Promise<void> {
    const batchSize = 50; // Adjust based on API limits

    for (let i = 0; i < studentModels.length; i += batchSize) {
      const batch = studentModels.slice(i, i + batchSize);
      const promises = batch.map(model => this.syncWithLMS(model));

      try {
        await Promise.allSettled(promises);
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Batch sync error for batch starting at index ${i}:`, error);
      }
    }
  }

  // Health Check Methods
  async checkIntegrationHealth(): Promise<{
    lms: boolean;
    analytics: boolean;
    assessment: boolean;
    xapi: boolean;
  }> {
    const results = {
      lms: false,
      analytics: false,
      assessment: false,
      xapi: false,
    };

    // Check LMS connectivity
    if (this.lmsConfig) {
      try {
        const response = await fetch(`${this.lmsConfig.apiEndpoint}/health`, {
          headers: { 'Authorization': `Bearer ${this.lmsConfig.apiKey}` },
        });
        results.lms = response.ok;
      } catch (error) {
        console.error('LMS health check failed:', error);
      }
    }

    // Check Analytics connectivity
    if (this.analyticsConfig) {
      try {
        await this.trackLearningEvent({
          userId: 'health-check',
          eventType: 'system_health_check',
          properties: { timestamp: new Date() },
        });
        results.analytics = true;
      } catch (error) {
        console.error('Analytics health check failed:', error);
      }
    }

    // Check Assessment connectivity
    if (this.assessmentConfig) {
      try {
        await this.getAssessmentToken();
        results.assessment = true;
      } catch (error) {
        console.error('Assessment health check failed:', error);
      }
    }

    // Check xAPI connectivity
    if (this.xapiEndpoint) {
      try {
        const response = await fetch(`${this.xapiEndpoint}/about`);
        results.xapi = response.ok;
      } catch (error) {
        console.error('xAPI health check failed:', error);
      }
    }

    return results;
  }
}

// Singleton instance
export const externalSystemIntegration = new ExternalSystemIntegration();