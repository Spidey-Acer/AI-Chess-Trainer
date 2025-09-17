export interface MarketingCampaign {
  id: string;
  name: string;
  type: 'acquisition' | 'retention' | 'expansion' | 'reactivation';
  status: 'draft' | 'active' | 'paused' | 'completed';
  channels: MarketingChannel[];
  targeting: TargetingCriteria;
  content: CampaignContent;
  budget: CampaignBudget;
  schedule: CampaignSchedule;
  goals: CampaignGoal[];
  performance: CampaignPerformance;
  attribution: AttributionModel;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketingChannel {
  channel: 'email' | 'sms' | 'push' | 'social' | 'paid_search' | 'display' | 'content' | 'referral' | 'organic';
  platform?: string;
  configuration: ChannelConfiguration;
  budget: {
    allocated: number;
    spent: number;
    currency: string;
  };
  performance: ChannelPerformance;
}

export interface ChannelConfiguration {
  platform: string;
  credentials: Record<string, string>;
  settings: Record<string, any>;
  trackingPixels: string[];
  conversionTracking: boolean;
  audienceTargeting: AudienceTargeting;
}

export interface AudienceTargeting {
  demographics: {
    ageRange?: [number, number];
    gender?: string[];
    location?: string[];
    language?: string[];
  };
  interests: string[];
  behaviors: string[];
  customAudiences: string[];
  lookalikes: LookalikeAudience[];
  exclusions: string[];
}

export interface LookalikeAudience {
  sourceAudienceId: string;
  similarity: number; // 1-10
  size: 'small' | 'medium' | 'large';
  country: string;
}

export interface TargetingCriteria {
  segments: UserSegment[];
  includeRules: TargetingRule[];
  excludeRules: TargetingRule[];
  frequencyCap: FrequencyCap;
  timing: TimingCriteria;
  geography: GeographicTargeting;
  device: DeviceTargeting;
}

export interface UserSegment {
  id: string;
  name: string;
  criteria: SegmentCriteria;
  size: number;
  growthRate: number;
  value: number; // LTV or revenue per user
}

export interface SegmentCriteria {
  demographic: Record<string, any>;
  behavioral: BehavioralCriteria;
  transactional: TransactionalCriteria;
  engagement: EngagementCriteria;
  lifecycle: LifecycleCriteria;
}

export interface BehavioralCriteria {
  events: EventCriteria[];
  pageViews: PageViewCriteria[];
  sessionBehavior: SessionCriteria;
  productUsage: ProductUsageCriteria;
}

export interface EventCriteria {
  eventName: string;
  operator: 'performed' | 'not_performed' | 'performed_times';
  value?: number;
  timeframe: number; // days
  properties?: Record<string, any>;
}

export interface PageViewCriteria {
  url: string;
  operator: 'visited' | 'not_visited' | 'visited_times';
  value?: number;
  timeframe: number;
}

export interface SessionCriteria {
  sessionCount: { min?: number; max?: number };
  sessionDuration: { min?: number; max?: number };
  pagesPerSession: { min?: number; max?: number };
  timeframe: number;
}

export interface ProductUsageCriteria {
  feature: string;
  usage: 'active' | 'inactive' | 'heavy' | 'light';
  threshold?: number;
  timeframe: number;
}

export interface TransactionalCriteria {
  revenue: { min?: number; max?: number };
  transactionCount: { min?: number; max?: number };
  averageOrderValue: { min?: number; max?: number };
  timeframe: number;
  products?: string[];
}

export interface EngagementCriteria {
  emailEngagement: EmailEngagement;
  appEngagement: AppEngagement;
  websiteEngagement: WebsiteEngagement;
}

export interface EmailEngagement {
  openRate: { min?: number; max?: number };
  clickRate: { min?: number; max?: number };
  unsubscribed: boolean;
  bounced: boolean;
  timeframe: number;
}

export interface AppEngagement {
  dailyActiveUser: boolean;
  weeklyActiveUser: boolean;
  monthlyActiveUser: boolean;
  pushEnabled: boolean;
  lastActive: number; // days ago
}

export interface WebsiteEngagement {
  bounceRate: { min?: number; max?: number };
  timeOnSite: { min?: number; max?: number };
  returnVisitor: boolean;
  scrollDepth: { min?: number; max?: number };
}

export interface LifecycleCriteria {
  stage: 'prospect' | 'new' | 'active' | 'at_risk' | 'churned' | 'reactivated';
  customerAge: { min?: number; max?: number }; // days
  subscriptionStatus: string[];
  trialStatus: string[];
}

export interface TargetingRule {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in' | 'not_in';
  value: any;
  weight?: number;
}

export interface FrequencyCap {
  impressions: { count: number; period: 'day' | 'week' | 'month' };
  clicks: { count: number; period: 'day' | 'week' | 'month' };
  conversions: { count: number; period: 'day' | 'week' | 'month' };
}

export interface TimingCriteria {
  daysOfWeek: number[];
  hoursOfDay: number[];
  timezone: string;
  seasonality: SeasonalityRule[];
  userTimezone: boolean;
  optimalTiming: boolean;
}

export interface SeasonalityRule {
  startDate: Date;
  endDate: Date;
  multiplier: number;
  description: string;
}

export interface GeographicTargeting {
  countries: string[];
  regions: string[];
  cities: string[];
  radius?: { lat: number; lng: number; radius: number };
  exclude: string[];
}

export interface DeviceTargeting {
  deviceTypes: ('desktop' | 'mobile' | 'tablet')[];
  operatingSystems: string[];
  browsers: string[];
  connectionTypes: ('wifi' | 'cellular')[];
}

export interface CampaignContent {
  messaging: MessagingVariants;
  creative: CreativeAssets;
  personalization: PersonalizationRules;
  abTests: ABTest[];
}

export interface MessagingVariants {
  headlines: string[];
  descriptions: string[];
  callsToAction: string[];
  subjectLines: string[];
  preheaders: string[];
}

export interface CreativeAssets {
  images: AssetVariant[];
  videos: AssetVariant[];
  gifs: AssetVariant[];
  logos: AssetVariant[];
  backgrounds: AssetVariant[];
}

export interface AssetVariant {
  id: string;
  url: string;
  type: string;
  size: string;
  alt: string;
  performance?: AssetPerformance;
}

export interface AssetPerformance {
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  conversionRate: number;
  cost: number;
}

export interface PersonalizationRules {
  namePersonalization: boolean;
  locationPersonalization: boolean;
  behaviorPersonalization: BehaviorPersonalization;
  contentPersonalization: ContentPersonalization;
  timingPersonalization: boolean;
}

export interface BehaviorPersonalization {
  recentActivity: boolean;
  purchaseHistory: boolean;
  browsingBehavior: boolean;
  engagementLevel: boolean;
}

export interface ContentPersonalization {
  productRecommendations: boolean;
  dynamicContent: DynamicContentRule[];
  conditionalBlocks: ConditionalBlock[];
}

export interface DynamicContentRule {
  field: string;
  condition: string;
  content: string;
  fallback: string;
}

export interface ConditionalBlock {
  condition: string;
  showContent: string;
  hideContent: string;
  priority: number;
}

export interface ABTest {
  id: string;
  name: string;
  hypothesis: string;
  variants: ABTestVariant[];
  trafficSplit: number[];
  primaryMetric: string;
  secondaryMetrics: string[];
  duration: number; // days
  minSampleSize: number;
  confidenceLevel: number;
  status: 'draft' | 'running' | 'paused' | 'completed';
  results?: ABTestResults;
}

export interface ABTestVariant {
  id: string;
  name: string;
  description: string;
  content: any;
  isControl: boolean;
}

export interface ABTestResults {
  winner?: string;
  confidence: number;
  pValue: number;
  liftPercent: number;
  results: Record<string, VariantResult>;
}

export interface VariantResult {
  variantId: string;
  impressions: number;
  conversions: number;
  conversionRate: number;
  revenue: number;
  cost: number;
  roas: number;
}

export interface CampaignBudget {
  total: number;
  spent: number;
  remaining: number;
  currency: string;
  dailyBudget?: number;
  bidStrategy: BidStrategy;
  optimization: OptimizationGoal;
}

export interface BidStrategy {
  type: 'manual_cpc' | 'auto_cpc' | 'target_cpa' | 'target_roas' | 'maximize_conversions';
  value?: number;
  constraints?: {
    maxCpc?: number;
    minCpc?: number;
    maxCpa?: number;
  };
}

export interface OptimizationGoal {
  objective: 'impressions' | 'clicks' | 'conversions' | 'revenue' | 'engagement';
  value?: number;
  window: number; // days for attribution
}

export interface CampaignSchedule {
  startDate: Date;
  endDate?: Date;
  frequency: 'once' | 'daily' | 'weekly' | 'monthly' | 'custom';
  intervals?: ScheduleInterval[];
  timezone: string;
  pauseRules: PauseRule[];
}

export interface ScheduleInterval {
  startTime: string;
  endTime: string;
  daysOfWeek: number[];
  recurring: boolean;
}

export interface PauseRule {
  condition: string;
  action: 'pause' | 'reduce_budget' | 'change_targeting';
  threshold: number;
  metric: string;
}

export interface CampaignGoal {
  metric: string;
  target: number;
  timeframe: number; // days
  priority: 'primary' | 'secondary';
  tolerance: number; // percentage variance allowed
}

export interface CampaignPerformance {
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  cost: number;
  ctr: number; // click-through rate
  cvr: number; // conversion rate
  cpc: number; // cost per click
  cpa: number; // cost per acquisition
  roas: number; // return on ad spend
  frequency: number;
  reach: number;
  engagement: EngagementMetrics;
  attribution: AttributionBreakdown;
}

export interface EngagementMetrics {
  likes: number;
  shares: number;
  comments: number;
  saves: number;
  videoViews: number;
  videoCompletions: number;
  timeSpent: number;
}

export interface AttributionBreakdown {
  firstTouch: number;
  lastTouch: number;
  linear: number;
  timeDecay: number;
  positionBased: number;
  dataDriver: number;
}

export interface AttributionModel {
  type: 'first_touch' | 'last_touch' | 'linear' | 'time_decay' | 'position_based' | 'data_driven';
  window: number; // days
  customWeights?: Record<string, number>;
}

export interface ChannelPerformance {
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  cost: number;
  efficiency: number;
  qualityScore?: number;
  trends: PerformanceTrend[];
}

export interface PerformanceTrend {
  date: Date;
  metric: string;
  value: number;
  change: number;
  changePercent: number;
}

export interface ReferralProgram {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused' | 'ended';
  rewards: ReferralReward[];
  rules: ReferralRule[];
  tracking: ReferralTracking;
  performance: ReferralPerformance;
  communication: ReferralCommunication;
}

export interface ReferralReward {
  type: 'credit' | 'discount' | 'cash' | 'subscription' | 'feature_access';
  value: number;
  currency?: string;
  description: string;
  conditions: RewardCondition[];
  expiration?: number; // days
}

export interface RewardCondition {
  trigger: 'signup' | 'first_purchase' | 'nth_purchase' | 'subscription' | 'revenue_threshold';
  value?: number;
  timeframe?: number; // days
}

export interface ReferralRule {
  eligibility: ReferralEligibility;
  limits: ReferralLimits;
  fraud: FraudPrevention;
}

export interface ReferralEligibility {
  minAccountAge: number; // days
  minPurchases: number;
  minRevenue: number;
  excludedUsers: string[];
  allowSelfReferral: boolean;
}

export interface ReferralLimits {
  maxReferrals: number;
  maxRewardsPerMonth: number;
  maxRewardValue: number;
  cooldownPeriod: number; // days between referrals
}

export interface FraudPrevention {
  ipTracking: boolean;
  deviceFingerprinting: boolean;
  velocityChecks: boolean;
  manualReview: boolean;
  mlDetection: boolean;
}

export interface ReferralTracking {
  codes: boolean;
  links: boolean;
  socialSharing: boolean;
  deepLinking: boolean;
  attribution: AttributionModel;
}

export interface ReferralPerformance {
  totalReferrals: number;
  successfulReferrals: number;
  conversionRate: number;
  totalRewardsGiven: number;
  revenueGenerated: number;
  viralCoefficient: number;
  participationRate: number;
  topReferrers: TopReferrer[];
}

export interface TopReferrer {
  userId: string;
  referrals: number;
  conversions: number;
  revenue: number;
  rewardsEarned: number;
}

export interface ReferralCommunication {
  inviteTemplates: MessageTemplate[];
  reminderCadence: ReminderCadence;
  rewardNotifications: boolean;
  progressUpdates: boolean;
  socialSharing: SocialSharingConfig;
}

export interface MessageTemplate {
  channel: 'email' | 'sms' | 'push' | 'in_app';
  subject: string;
  content: string;
  personalization: string[];
  abTests?: ABTest[];
}

export interface ReminderCadence {
  enabled: boolean;
  intervals: number[]; // days after initial invite
  maxReminders: number;
  customization: boolean;
}

export interface SocialSharingConfig {
  platforms: ('facebook' | 'twitter' | 'linkedin' | 'whatsapp' | 'email')[];
  customMessages: Record<string, string>;
  trackingEnabled: boolean;
  incentives: boolean;
}

export class GrowthEngine {
  private readonly databaseService: any;
  private readonly emailService: any;
  private readonly smsService: any;
  private readonly pushService: any;
  private readonly analyticsService: any;
  private readonly segmentationService: any;
  private readonly abTestService: any;
  private readonly attributionService: any;

  constructor(
    databaseService: any,
    emailService: any,
    smsService: any,
    pushService: any,
    analyticsService: any,
    segmentationService: any,
    abTestService: any,
    attributionService: any
  ) {
    this.databaseService = databaseService;
    this.emailService = emailService;
    this.smsService = smsService;
    this.pushService = pushService;
    this.analyticsService = analyticsService;
    this.segmentationService = segmentationService;
    this.abTestService = abTestService;
    this.attributionService = attributionService;
  }

  async createCampaign(campaignData: Partial<MarketingCampaign>): Promise<MarketingCampaign> {
    // Validate campaign data
    await this.validateCampaignData(campaignData);

    // Create campaign record
    const campaign = await this.databaseService.marketingCampaign.create({
      data: {
        id: this.generateCampaignId(),
        name: campaignData.name!,
        type: campaignData.type!,
        status: 'draft',
        channels: campaignData.channels || [],
        targeting: campaignData.targeting!,
        content: campaignData.content!,
        budget: campaignData.budget!,
        schedule: campaignData.schedule!,
        goals: campaignData.goals || [],
        performance: this.initializePerformance(),
        attribution: campaignData.attribution || this.getDefaultAttribution(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });

    // Set up tracking and analytics
    await this.setupCampaignTracking(campaign);

    // Initialize A/B tests if configured
    if (campaignData.content?.abTests) {
      await this.initializeABTests(campaign.id, campaignData.content.abTests);
    }

    return campaign;
  }

  async launchCampaign(campaignId: string): Promise<void> {
    const campaign = await this.getCampaign(campaignId);

    // Pre-launch validation
    await this.validateCampaignForLaunch(campaign);

    // Generate audience segments
    const audiences = await this.generateAudiences(campaign.targeting);

    // Set up channel configurations
    await this.configureChannels(campaign.channels);

    // Start campaign execution
    await this.executeCampaign(campaign, audiences);

    // Update campaign status
    await this.updateCampaignStatus(campaignId, 'active');

    // Set up monitoring and alerts
    await this.setupCampaignMonitoring(campaign);
  }

  async createReferralProgram(programData: Partial<ReferralProgram>): Promise<ReferralProgram> {
    const program = await this.databaseService.referralProgram.create({
      data: {
        id: this.generateProgramId(),
        name: programData.name!,
        description: programData.description!,
        status: 'active',
        rewards: programData.rewards!,
        rules: programData.rules!,
        tracking: programData.tracking!,
        performance: this.initializeReferralPerformance(),
        communication: programData.communication!,
        createdAt: new Date()
      }
    });

    // Set up tracking infrastructure
    await this.setupReferralTracking(program);

    // Create referral templates
    await this.createReferralTemplates(program);

    return program;
  }

  async generateReferralLink(
    userId: string,
    programId: string,
    customization?: Record<string, any>
  ): Promise<{
    link: string;
    code: string;
    qrCode?: string;
    socialLinks: Record<string, string>;
  }> {
    const program = await this.getReferralProgram(programId);

    // Check user eligibility
    await this.validateReferralEligibility(userId, program);

    // Generate unique code
    const code = await this.generateReferralCode(userId, programId);

    // Create tracking link
    const link = this.buildReferralLink(code, customization);

    // Generate QR code if enabled
    let qrCode: string | undefined;
    if (program.tracking.deepLinking) {
      qrCode = await this.generateQRCode(link);
    }

    // Generate social sharing links
    const socialLinks = await this.generateSocialLinks(link, program, userId);

    // Store referral record
    await this.storeReferralRecord(userId, programId, code, link);

    return {
      link,
      code,
      qrCode,
      socialLinks
    };
  }

  async trackReferral(
    referralCode: string,
    referredUserId: string,
    conversionEvent?: string
  ): Promise<void> {
    // Get referral record
    const referral = await this.getReferralByCode(referralCode);

    if (!referral) {
      throw new Error('Invalid referral code');
    }

    // Validate referral
    await this.validateReferralConversion(referral, referredUserId);

    // Track the referral
    await this.databaseService.referralConversion.create({
      data: {
        referralId: referral.id,
        referredUserId,
        conversionEvent: conversionEvent || 'signup',
        convertedAt: new Date(),
        ipAddress: this.getCurrentIP(),
        userAgent: this.getCurrentUserAgent()
      }
    });

    // Process rewards
    await this.processReferralRewards(referral, referredUserId, conversionEvent);

    // Update referral performance
    await this.updateReferralPerformance(referral.programId);

    // Send notifications
    await this.sendReferralNotifications(referral, referredUserId);
  }

  async optimizeCampaign(campaignId: string): Promise<{
    recommendations: OptimizationRecommendation[];
    automatedChanges: AutomatedChange[];
    projectedImpact: ProjectedImpact;
  }> {
    const campaign = await this.getCampaign(campaignId);
    const performance = await this.getCampaignPerformance(campaignId);

    // Analyze performance
    const analysis = await this.analyzeCampaignPerformance(campaign, performance);

    // Generate recommendations
    const recommendations = await this.generateOptimizationRecommendations(analysis);

    // Apply automated optimizations
    const automatedChanges = await this.applyAutomatedOptimizations(campaign, analysis);

    // Calculate projected impact
    const projectedImpact = await this.calculateProjectedImpact(
      campaign,
      recommendations,
      automatedChanges
    );

    return {
      recommendations,
      automatedChanges,
      projectedImpact
    };
  }

  // Private helper methods
  private generateCampaignId(): string {
    return `camp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateProgramId(): string {
    return `prog_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async validateCampaignData(data: Partial<MarketingCampaign>): Promise<void> {
    if (!data.name || !data.type || !data.targeting || !data.content || !data.budget || !data.schedule) {
      throw new Error('Missing required campaign data');
    }
  }

  private initializePerformance(): CampaignPerformance {
    return {
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      cost: 0,
      ctr: 0,
      cvr: 0,
      cpc: 0,
      cpa: 0,
      roas: 0,
      frequency: 0,
      reach: 0,
      engagement: {
        likes: 0,
        shares: 0,
        comments: 0,
        saves: 0,
        videoViews: 0,
        videoCompletions: 0,
        timeSpent: 0
      },
      attribution: {
        firstTouch: 0,
        lastTouch: 0,
        linear: 0,
        timeDecay: 0,
        positionBased: 0,
        dataDriver: 0
      }
    };
  }

  private getDefaultAttribution(): AttributionModel {
    return {
      type: 'last_touch',
      window: 30
    };
  }

  // Additional helper methods would be implemented here...
  private async setupCampaignTracking(campaign: MarketingCampaign): Promise<void> {}
  private async initializeABTests(campaignId: string, tests: ABTest[]): Promise<void> {}
  private async getCampaign(campaignId: string): Promise<MarketingCampaign> { return {} as MarketingCampaign; }
  private async validateCampaignForLaunch(campaign: MarketingCampaign): Promise<void> {}
  private async generateAudiences(targeting: TargetingCriteria): Promise<any[]> { return []; }
  private async configureChannels(channels: MarketingChannel[]): Promise<void> {}
  private async executeCampaign(campaign: MarketingCampaign, audiences: any[]): Promise<void> {}
  private async updateCampaignStatus(campaignId: string, status: string): Promise<void> {}
  private async setupCampaignMonitoring(campaign: MarketingCampaign): Promise<void> {}
  private initializeReferralPerformance(): ReferralPerformance {
    return {
      totalReferrals: 0,
      successfulReferrals: 0,
      conversionRate: 0,
      totalRewardsGiven: 0,
      revenueGenerated: 0,
      viralCoefficient: 0,
      participationRate: 0,
      topReferrers: []
    };
  }
  private async setupReferralTracking(program: ReferralProgram): Promise<void> {}
  private async createReferralTemplates(program: ReferralProgram): Promise<void> {}
  private async getReferralProgram(programId: string): Promise<ReferralProgram> { return {} as ReferralProgram; }
  private async validateReferralEligibility(userId: string, program: ReferralProgram): Promise<void> {}
  private async generateReferralCode(userId: string, programId: string): Promise<string> { return 'REF123'; }
  private buildReferralLink(code: string, customization?: any): string { return `https://app.chessmind.ai/ref/${code}`; }
  private async generateQRCode(link: string): Promise<string> { return 'qr_code_data'; }
  private async generateSocialLinks(link: string, program: ReferralProgram, userId: string): Promise<Record<string, string>> { return {}; }
  private async storeReferralRecord(userId: string, programId: string, code: string, link: string): Promise<void> {}
  private async getReferralByCode(code: string): Promise<any> { return null; }
  private async validateReferralConversion(referral: any, userId: string): Promise<void> {}
  private getCurrentIP(): string { return '127.0.0.1'; }
  private getCurrentUserAgent(): string { return 'user-agent'; }
  private async processReferralRewards(referral: any, userId: string, event?: string): Promise<void> {}
  private async updateReferralPerformance(programId: string): Promise<void> {}
  private async sendReferralNotifications(referral: any, userId: string): Promise<void> {}
  private async getCampaignPerformance(campaignId: string): Promise<CampaignPerformance> { return {} as CampaignPerformance; }
  private async analyzeCampaignPerformance(campaign: MarketingCampaign, performance: CampaignPerformance): Promise<any> { return {}; }
  private async generateOptimizationRecommendations(analysis: any): Promise<any[]> { return []; }
  private async applyAutomatedOptimizations(campaign: MarketingCampaign, analysis: any): Promise<any[]> { return []; }
  private async calculateProjectedImpact(campaign: MarketingCampaign, recommendations: any[], changes: any[]): Promise<any> { return {}; }
}

// Supporting interfaces
interface OptimizationRecommendation {
  type: string;
  description: string;
  expectedImpact: number;
  confidence: number;
  effort: 'low' | 'medium' | 'high';
}

interface AutomatedChange {
  type: string;
  description: string;
  oldValue: any;
  newValue: any;
  appliedAt: Date;
}

interface ProjectedImpact {
  metric: string;
  currentValue: number;
  projectedValue: number;
  improvementPercent: number;
  confidence: number;
}

export {
  MarketingChannel,
  ChannelConfiguration,
  AudienceTargeting,
  LookalikeAudience,
  TargetingCriteria,
  UserSegment,
  SegmentCriteria,
  BehavioralCriteria,
  EventCriteria,
  PageViewCriteria,
  SessionCriteria,
  ProductUsageCriteria,
  TransactionalCriteria,
  EngagementCriteria,
  EmailEngagement,
  AppEngagement,
  WebsiteEngagement,
  LifecycleCriteria,
  TargetingRule,
  FrequencyCap,
  TimingCriteria,
  SeasonalityRule,
  GeographicTargeting,
  DeviceTargeting,
  CampaignContent,
  MessagingVariants,
  CreativeAssets,
  AssetVariant,
  AssetPerformance,
  PersonalizationRules,
  BehaviorPersonalization,
  ContentPersonalization,
  DynamicContentRule,
  ConditionalBlock,
  ABTest,
  ABTestVariant,
  ABTestResults,
  VariantResult,
  CampaignBudget,
  BidStrategy,
  OptimizationGoal,
  CampaignSchedule,
  ScheduleInterval,
  PauseRule,
  CampaignGoal,
  CampaignPerformance,
  EngagementMetrics,
  AttributionBreakdown,
  AttributionModel,
  ChannelPerformance,
  PerformanceTrend,
  ReferralProgram,
  ReferralReward,
  RewardCondition,
  ReferralRule,
  ReferralEligibility,
  ReferralLimits,
  FraudPrevention,
  ReferralTracking,
  ReferralPerformance,
  TopReferrer,
  ReferralCommunication,
  MessageTemplate,
  ReminderCadence,
  SocialSharingConfig
};