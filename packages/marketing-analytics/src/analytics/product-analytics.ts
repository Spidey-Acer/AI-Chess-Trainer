export interface AnalyticsEvent {
  id: string;
  userId?: string;
  sessionId: string;
  eventName: string;
  properties: Record<string, any>;
  timestamp: Date;
  source: 'web' | 'mobile' | 'api' | 'server';
  device?: DeviceInfo;
  location?: LocationInfo;
  referrer?: ReferrerInfo;
  version?: string;
}

export interface DeviceInfo {
  type: 'desktop' | 'mobile' | 'tablet';
  os: string;
  browser: string;
  screenResolution: string;
  userAgent: string;
  language: string;
  timezone: string;
}

export interface LocationInfo {
  country: string;
  region: string;
  city: string;
  latitude?: number;
  longitude?: number;
  ipAddress?: string; // Hashed for privacy
}

export interface ReferrerInfo {
  source: string;
  medium: string;
  campaign?: string;
  content?: string;
  term?: string;
  referrerUrl?: string;
}

export interface UserJourney {
  userId: string;
  sessionId: string;
  startTime: Date;
  endTime?: Date;
  totalDuration: number; // seconds
  pageViews: PageView[];
  events: AnalyticsEvent[];
  conversions: Conversion[];
  funnel: FunnelStep[];
  exitPoint?: string;
  returnVisitor: boolean;
}

export interface PageView {
  id: string;
  url: string;
  title: string;
  timestamp: Date;
  duration: number; // seconds
  scrollDepth: number; // percentage
  interactions: PageInteraction[];
  performance: PagePerformance;
}

export interface PageInteraction {
  type: 'click' | 'scroll' | 'form_submit' | 'video_play' | 'download';
  element: string;
  timestamp: Date;
  value?: any;
}

export interface PagePerformance {
  loadTime: number; // milliseconds
  timeToFirstByte: number;
  timeToInteractive: number;
  cumulativeLayoutShift: number;
  largestContentfulPaint: number;
  firstInputDelay: number;
}

export interface Conversion {
  id: string;
  userId: string;
  eventName: string;
  value?: number;
  currency?: string;
  timestamp: Date;
  attribution: Attribution;
  funnel: string;
  stepNumber: number;
  metadata: Record<string, any>;
}

export interface Attribution {
  firstTouch: TouchPoint;
  lastTouch: TouchPoint;
  linearAttribution: TouchPoint[];
  timeDecayAttribution: TouchPoint[];
  positionBasedAttribution: TouchPoint[];
}

export interface TouchPoint {
  source: string;
  medium: string;
  campaign?: string;
  timestamp: Date;
  weight: number;
}

export interface FunnelStep {
  stepName: string;
  stepNumber: number;
  timestamp: Date;
  completed: boolean;
  duration?: number; // seconds to complete
  dropoffReason?: string;
}

export interface FunnelAnalysis {
  funnelName: string;
  period: {
    start: Date;
    end: Date;
  };
  steps: FunnelStepAnalysis[];
  overallConversionRate: number;
  dropoffPoints: DropoffAnalysis[];
  segmentPerformance: SegmentPerformance[];
  recommendations: string[];
}

export interface FunnelStepAnalysis {
  stepName: string;
  stepNumber: number;
  totalUsers: number;
  completedUsers: number;
  conversionRate: number;
  averageTime: number;
  medianTime: number;
  dropoffRate: number;
  dropoffReasons: Record<string, number>;
}

export interface DropoffAnalysis {
  fromStep: string;
  toStep: string;
  dropoffRate: number;
  dropoffCount: number;
  commonReasons: string[];
  impactOnRevenue: number;
  optimizationOpportunities: string[];
}

export interface SegmentPerformance {
  segmentName: string;
  segmentCriteria: any;
  userCount: number;
  conversionRate: number;
  averageValue: number;
  performance: 'above_average' | 'average' | 'below_average';
}

export interface CohortAnalysis {
  cohortPeriod: 'daily' | 'weekly' | 'monthly';
  cohorts: CohortData[];
  retentionMatrix: RetentionMatrix;
  insights: CohortInsight[];
}

export interface CohortData {
  cohortDate: Date;
  cohortSize: number;
  retentionRates: number[]; // by period
  revenueRates: number[]; // by period
  engagementRates: number[]; // by period
}

export interface RetentionMatrix {
  periods: string[];
  cohorts: {
    date: Date;
    rates: number[];
  }[];
  averageRetention: number[];
  retentionTrends: 'improving' | 'stable' | 'declining';
}

export interface CohortInsight {
  type: 'retention' | 'revenue' | 'engagement';
  description: string;
  significance: 'high' | 'medium' | 'low';
  recommendation: string;
  expectedImpact: string;
}

export interface FeatureAdoptionMetrics {
  featureName: string;
  releaseDate: Date;
  adoption: {
    totalUsers: number;
    adopters: number;
    adoptionRate: number;
    timeToAdoption: {
      average: number;
      median: number;
      p90: number;
    };
  };
  engagement: {
    dailyActiveUsers: number;
    weeklyActiveUsers: number;
    monthlyActiveUsers: number;
    sessionsPerUser: number;
    timePerSession: number;
  };
  impact: {
    retentionImpact: number;
    revenueImpact: number;
    satisfactionImpact: number;
  };
  segments: FeatureSegmentPerformance[];
}

export interface FeatureSegmentPerformance {
  segmentName: string;
  adoptionRate: number;
  engagementLevel: 'high' | 'medium' | 'low';
  satisfaction: number;
  churnImpact: number;
}

export class ProductAnalyticsService {
  private readonly posthog: any;
  private readonly googleAnalytics: any;
  private readonly mixpanel: any;
  private readonly amplitude: any;
  private readonly databaseService: any;
  private readonly cacheService: any;

  constructor(
    posthog: any,
    googleAnalytics: any,
    mixpanel: any,
    amplitude: any,
    databaseService: any,
    cacheService: any
  ) {
    this.posthog = posthog;
    this.googleAnalytics = googleAnalytics;
    this.mixpanel = mixpanel;
    this.amplitude = amplitude;
    this.databaseService = databaseService;
    this.cacheService = cacheService;
  }

  async trackEvent(event: AnalyticsEvent): Promise<void> {
    // Validate event data
    await this.validateEvent(event);

    // Send to multiple analytics providers
    const promises = [
      this.sendToPostHog(event),
      this.sendToMixpanel(event),
      this.sendToAmplitude(event),
      this.sendToGoogleAnalytics(event)
    ];

    // Store in local database for custom analysis
    promises.push(this.storeEventLocally(event));

    // Send all events in parallel
    await Promise.all(promises);

    // Update real-time metrics
    await this.updateRealTimeMetrics(event);
  }

  async identifyUser(
    userId: string,
    properties: Record<string, any>,
    timestamp?: Date
  ): Promise<void> {
    const identifyEvent = {
      userId,
      properties,
      timestamp: timestamp || new Date()
    };

    // Send to all providers
    await Promise.all([
      this.posthog.identify(userId, properties),
      this.mixpanel.people.set(userId, properties),
      this.amplitude.identify(userId, properties),
      this.updateUserProfile(userId, properties)
    ]);
  }

  async trackPageView(
    userId: string | undefined,
    sessionId: string,
    pageView: PageView
  ): Promise<void> {
    const event: AnalyticsEvent = {
      id: this.generateEventId(),
      userId,
      sessionId,
      eventName: 'page_view',
      properties: {
        url: pageView.url,
        title: pageView.title,
        duration: pageView.duration,
        scrollDepth: pageView.scrollDepth,
        performance: pageView.performance
      },
      timestamp: pageView.timestamp,
      source: 'web'
    };

    await this.trackEvent(event);
  }

  async analyzeFunnel(
    funnelName: string,
    steps: string[],
    period: { start: Date; end: Date },
    segmentBy?: string
  ): Promise<FunnelAnalysis> {
    // Get funnel data from PostHog
    const funnelData = await this.posthog.getFunnelAnalysis({
      events: steps,
      dateRange: period,
      breakdown: segmentBy
    });

    // Process and enhance the data
    const analysis = await this.processFunnelData(funnelName, funnelData, period);

    // Generate recommendations
    analysis.recommendations = await this.generateFunnelRecommendations(analysis);

    // Cache results
    await this.cacheService.set(
      `funnel_${funnelName}_${period.start.getTime()}_${period.end.getTime()}`,
      analysis,
      3600 // 1 hour
    );

    return analysis;
  }

  async generateCohortAnalysis(
    cohortPeriod: 'daily' | 'weekly' | 'monthly',
    retentionPeriods: number,
    startDate: Date
  ): Promise<CohortAnalysis> {
    // Get cohort data from analytics providers
    const cohortData = await this.posthog.getCohortAnalysis({
      cohortBy: cohortPeriod,
      periods: retentionPeriods,
      startDate
    });

    // Process the data
    const analysis = await this.processCohortData(cohortData, cohortPeriod);

    // Generate insights
    analysis.insights = await this.generateCohortInsights(analysis);

    return analysis;
  }

  async analyzeFeatureAdoption(
    featureName: string,
    releaseDate: Date,
    analysisDate?: Date
  ): Promise<FeatureAdoptionMetrics> {
    const endDate = analysisDate || new Date();

    // Get feature usage events
    const usageEvents = await this.getFeatureUsageEvents(featureName, releaseDate, endDate);

    // Calculate adoption metrics
    const adoption = await this.calculateAdoptionMetrics(usageEvents, releaseDate);

    // Calculate engagement metrics
    const engagement = await this.calculateEngagementMetrics(usageEvents);

    // Calculate impact metrics
    const impact = await this.calculateFeatureImpact(featureName, releaseDate, endDate);

    // Analyze by segments
    const segments = await this.analyzeFeatureBySegments(featureName, releaseDate, endDate);

    return {
      featureName,
      releaseDate,
      adoption,
      engagement,
      impact,
      segments
    };
  }

  async getUserJourney(
    userId: string,
    sessionId?: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<UserJourney[]> {
    // Get user events from database
    const events = await this.getUserEvents(userId, sessionId, dateRange);

    // Group events by session
    const sessionGroups = this.groupEventsBySession(events);

    // Build journey for each session
    const journeys = await Promise.all(
      sessionGroups.map(sessionEvents => this.buildUserJourney(sessionEvents))
    );

    return journeys;
  }

  async getRealtimeMetrics(): Promise<{
    activeUsers: number;
    pageViews: number;
    conversions: number;
    topPages: Array<{ url: string; views: number }>;
    topEvents: Array<{ event: string; count: number }>;
    geography: Array<{ country: string; users: number }>;
  }> {
    // Get real-time data from cache (updated by event tracking)
    const metrics = await this.cacheService.get('realtime_metrics');

    if (!metrics) {
      // Fallback to calculating from recent events
      return await this.calculateRealtimeMetrics();
    }

    return metrics;
  }

  async createCustomDashboard(
    dashboardConfig: {
      name: string;
      widgets: DashboardWidget[];
      filters: DashboardFilter[];
      refreshInterval: number;
    }
  ): Promise<string> {
    const dashboardId = this.generateDashboardId();

    // Save dashboard configuration
    await this.databaseService.dashboard.create({
      data: {
        id: dashboardId,
        name: dashboardConfig.name,
        config: dashboardConfig,
        createdAt: new Date()
      }
    });

    // Set up data refresh job
    await this.scheduleDataRefresh(dashboardId, dashboardConfig.refreshInterval);

    return dashboardId;
  }

  // Private helper methods
  private async validateEvent(event: AnalyticsEvent): Promise<void> {
    if (!event.eventName || !event.sessionId) {
      throw new Error('Event name and session ID are required');
    }

    if (!event.timestamp) {
      event.timestamp = new Date();
    }

    // Validate properties
    if (event.properties) {
      for (const [key, value] of Object.entries(event.properties)) {
        if (typeof value === 'object' && value !== null) {
          // Ensure objects are serializable
          try {
            JSON.stringify(value);
          } catch {
            throw new Error(`Property ${key} is not serializable`);
          }
        }
      }
    }
  }

  private async sendToPostHog(event: AnalyticsEvent): Promise<void> {
    await this.posthog.capture({
      distinctId: event.userId || event.sessionId,
      event: event.eventName,
      properties: {
        ...event.properties,
        $session_id: event.sessionId,
        $timestamp: event.timestamp,
        source: event.source
      }
    });
  }

  private async sendToMixpanel(event: AnalyticsEvent): Promise<void> {
    await this.mixpanel.track(event.eventName, {
      distinct_id: event.userId || event.sessionId,
      ...event.properties,
      session_id: event.sessionId,
      timestamp: event.timestamp,
      source: event.source
    });
  }

  private async sendToAmplitude(event: AnalyticsEvent): Promise<void> {
    await this.amplitude.logEvent({
      user_id: event.userId,
      device_id: event.sessionId,
      event_type: event.eventName,
      event_properties: event.properties,
      time: event.timestamp.getTime()
    });
  }

  private async sendToGoogleAnalytics(event: AnalyticsEvent): Promise<void> {
    if (event.eventName === 'page_view') {
      await this.googleAnalytics.runReport({
        property: 'properties/GA_PROPERTY_ID',
        // Configure GA4 event
      });
    }
  }

  private async storeEventLocally(event: AnalyticsEvent): Promise<void> {
    await this.databaseService.analyticsEvent.create({
      data: {
        id: event.id,
        userId: event.userId,
        sessionId: event.sessionId,
        eventName: event.eventName,
        properties: event.properties,
        timestamp: event.timestamp,
        source: event.source,
        device: event.device,
        location: event.location,
        referrer: event.referrer
      }
    });
  }

  private async updateRealTimeMetrics(event: AnalyticsEvent): Promise<void> {
    // Update counters in Redis for real-time dashboard
    const key = 'realtime_metrics';
    const current = await this.cacheService.get(key) || {
      activeUsers: 0,
      pageViews: 0,
      conversions: 0,
      topPages: [],
      topEvents: [],
      geography: []
    };

    // Update metrics based on event type
    if (event.eventName === 'page_view') {
      current.pageViews++;
    }

    if (event.eventName.includes('conversion') || event.eventName.includes('purchase')) {
      current.conversions++;
    }

    // Update active users (use HyperLogLog for unique counting)
    await this.cacheService.pfadd('active_users', event.userId || event.sessionId);
    current.activeUsers = await this.cacheService.pfcount('active_users');

    // Update with TTL of 5 minutes
    await this.cacheService.setex(key, 300, JSON.stringify(current));
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateDashboardId(): string {
    return `dash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Additional helper methods would be implemented here...
  private async updateUserProfile(userId: string, properties: Record<string, any>): Promise<void> {}
  private async processFunnelData(funnelName: string, data: any, period: any): Promise<FunnelAnalysis> { return {} as FunnelAnalysis; }
  private async generateFunnelRecommendations(analysis: FunnelAnalysis): Promise<string[]> { return []; }
  private async processCohortData(data: any, period: string): Promise<CohortAnalysis> { return {} as CohortAnalysis; }
  private async generateCohortInsights(analysis: CohortAnalysis): Promise<CohortInsight[]> { return []; }
  private async getFeatureUsageEvents(feature: string, start: Date, end: Date): Promise<AnalyticsEvent[]> { return []; }
  private async calculateAdoptionMetrics(events: AnalyticsEvent[], releaseDate: Date): Promise<any> { return {}; }
  private async calculateEngagementMetrics(events: AnalyticsEvent[]): Promise<any> { return {}; }
  private async calculateFeatureImpact(feature: string, start: Date, end: Date): Promise<any> { return {}; }
  private async analyzeFeatureBySegments(feature: string, start: Date, end: Date): Promise<FeatureSegmentPerformance[]> { return []; }
  private async getUserEvents(userId: string, sessionId?: string, dateRange?: any): Promise<AnalyticsEvent[]> { return []; }
  private groupEventsBySession(events: AnalyticsEvent[]): AnalyticsEvent[][] { return []; }
  private async buildUserJourney(events: AnalyticsEvent[]): Promise<UserJourney> { return {} as UserJourney; }
  private async calculateRealtimeMetrics(): Promise<any> { return {}; }
  private async scheduleDataRefresh(dashboardId: string, interval: number): Promise<void> {}
}

// Supporting interfaces
interface DashboardWidget {
  type: 'metric' | 'chart' | 'table' | 'funnel';
  title: string;
  query: string;
  visualization: any;
  position: { x: number; y: number; width: number; height: number };
}

interface DashboardFilter {
  field: string;
  operator: string;
  value: any;
  required: boolean;
}

export {
  DeviceInfo,
  LocationInfo,
  ReferrerInfo,
  UserJourney,
  PageView,
  PageInteraction,
  PagePerformance,
  Conversion,
  Attribution,
  TouchPoint,
  FunnelStep,
  FunnelAnalysis,
  FunnelStepAnalysis,
  DropoffAnalysis,
  SegmentPerformance,
  CohortAnalysis,
  CohortData,
  RetentionMatrix,
  CohortInsight,
  FeatureAdoptionMetrics,
  FeatureSegmentPerformance
};