import { Decimal } from 'decimal.js';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  tier: 'free' | 'student' | 'premium' | 'pro' | 'coach' | 'enterprise';
  pricing: PricingConfiguration;
  features: PlanFeature[];
  limits: PlanLimits;
  metadata: PlanMetadata;
  status: 'active' | 'deprecated' | 'coming_soon';
  created: Date;
  updated: Date;
}

export interface PricingConfiguration {
  basePrice: Decimal;
  currency: string;
  billingCycle: 'monthly' | 'annual' | 'custom';
  setupFee?: Decimal;
  trialDays?: number;
  discounts: PricingDiscount[];
  regionalPricing: RegionalPricing[];
  usageBasedComponents: UsageComponent[];
  seatBasedPricing?: SeatPricing;
}

export interface PricingDiscount {
  type: 'percentage' | 'fixed_amount' | 'trial_extension';
  value: number;
  conditions: DiscountCondition[];
  validFrom: Date;
  validUntil?: Date;
  maxUses?: number;
  currentUses: number;
}

export interface DiscountCondition {
  type: 'student_email' | 'organization_size' | 'geographic' | 'first_time' | 'referral';
  criteria: any;
  required: boolean;
}

export interface RegionalPricing {
  region: string;
  currency: string;
  price: Decimal;
  taxRate?: number;
  pppAdjustment?: number; // Purchasing Power Parity
}

export interface UsageComponent {
  id: string;
  name: string;
  metric: 'api_calls' | 'analysis_depth' | 'storage_gb' | 'active_users';
  includedQuantity: number;
  overagePrice: Decimal;
  overageUnit: string;
  resetPeriod: 'monthly' | 'annual' | 'never';
}

export interface SeatPricing {
  minimumSeats: number;
  maximumSeats?: number;
  pricePerSeat: Decimal;
  includedSeats: number;
  volumeDiscounts: VolumeDiscount[];
}

export interface VolumeDiscount {
  minimumSeats: number;
  discountPercentage: number;
}

export interface PlanFeature {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'analytics' | 'integration' | 'support' | 'compliance';
  enabled: boolean;
  configuration?: any;
}

export interface PlanLimits {
  gamesPerMonth: number;
  analysisDepth: number;
  storageGB: number;
  apiCallsPerMonth: number;
  activeStudents?: number;
  customBranding: boolean;
  prioritySupport: boolean;
  dataRetentionDays: number;
}

export interface PlanMetadata {
  targetAudience: string[];
  popularityRank: number;
  conversionRate: number;
  averageLifetimeValue: Decimal;
  churnRate: number;
  upgradePathTo?: string[];
  downgradePathTo?: string[];
}

export interface Subscription {
  id: string;
  userId: string;
  organizationId?: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  billing: BillingConfiguration;
  usage: UsageTracking;
  proration: ProrationSettings;
  metadata: SubscriptionMetadata;
  created: Date;
  updated: Date;
}

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'unpaid'
  | 'canceled'
  | 'paused'
  | 'pending_activation';

export interface BillingConfiguration {
  paymentMethodId: string;
  invoiceSettings: InvoiceSettings;
  taxSettings: TaxConfiguration;
  currency: string;
  billingAddress: BillingAddress;
  purchaseOrder?: string;
  costCenter?: string;
  approvalWorkflow?: ApprovalWorkflow;
}

export interface InvoiceSettings {
  autoAdvance: boolean;
  collectionMethod: 'charge_automatically' | 'send_invoice';
  daysUntilDue?: number;
  footer?: string;
  customFields: CustomField[];
  emailRecipients: string[];
}

export interface CustomField {
  name: string;
  value: string;
  required: boolean;
}

export interface TaxConfiguration {
  taxIdType?: string;
  taxId?: string;
  taxExempt: boolean;
  automaticTax: boolean;
  taxProvider: 'stripe' | 'avalara' | 'taxjar' | 'manual';
  taxRates: TaxRate[];
}

export interface TaxRate {
  jurisdiction: string;
  rate: number;
  type: 'sales' | 'vat' | 'gst' | 'other';
  inclusive: boolean;
}

export interface BillingAddress {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface ApprovalWorkflow {
  enabled: boolean;
  approvers: string[];
  threshold: Decimal;
  autoApproveBelow?: Decimal;
  escalationDays: number;
}

export interface UsageTracking {
  currentPeriod: UsagePeriod;
  previousPeriods: UsagePeriod[];
  overages: UsageOverage[];
  alerts: UsageAlert[];
}

export interface UsagePeriod {
  periodStart: Date;
  periodEnd: Date;
  metrics: Record<string, number>;
  costs: Record<string, Decimal>;
  totalCost: Decimal;
}

export interface UsageOverage {
  metric: string;
  allowedQuantity: number;
  actualUsage: number;
  overageQuantity: number;
  overageCost: Decimal;
  billingDate: Date;
}

export interface UsageAlert {
  metric: string;
  threshold: number;
  currentUsage: number;
  alertSent: Date;
  acknowledged: boolean;
}

export interface ProrationSettings {
  enabled: boolean;
  method: 'create_prorations' | 'always_invoice' | 'none';
  behavior: 'create_prorations' | 'always_invoice';
}

export interface SubscriptionMetadata {
  source: string;
  campaign?: string;
  referrer?: string;
  salesRep?: string;
  contractId?: string;
  renewalReminders: boolean;
  customizations: Record<string, any>;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  organizationId?: string;
  type: PaymentMethodType;
  provider: PaymentProvider;
  details: PaymentMethodDetails;
  billing: BillingAddress;
  verification: VerificationStatus;
  expiry?: Date;
  isDefault: boolean;
  metadata: PaymentMethodMetadata;
  created: Date;
  updated: Date;
}

export type PaymentMethodType =
  | 'card'
  | 'bank_transfer'
  | 'ach'
  | 'sepa'
  | 'paypal'
  | 'crypto'
  | 'invoice'
  | 'purchase_order';

export type PaymentProvider =
  | 'stripe'
  | 'paypal'
  | 'adyen'
  | 'coinbase'
  | 'bank'
  | 'manual';

export interface PaymentMethodDetails {
  // Card details (tokenized)
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  country?: string;

  // Bank account details (tokenized)
  accountType?: 'checking' | 'savings';
  routingNumber?: string;
  accountLast4?: string;
  bankName?: string;

  // Crypto details
  walletAddress?: string;
  network?: string;

  // Other payment method details
  email?: string; // For PayPal
  phone?: string;
}

export interface VerificationStatus {
  verified: boolean;
  verificationMethod?: string;
  verifiedAt?: Date;
  verificationCode?: string;
  attempts: number;
  lastAttempt?: Date;
}

export interface PaymentMethodMetadata {
  fingerprint: string;
  riskScore: number;
  fraudFlags: string[];
  source: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface Payment {
  id: string;
  subscriptionId?: string;
  userId: string;
  organizationId?: string;
  amount: Decimal;
  currency: string;
  status: PaymentStatus;
  paymentMethodId: string;
  provider: PaymentProvider;
  providerPaymentId: string;
  description: string;
  invoice?: Invoice;
  refunds: Refund[];
  disputes: Dispute[];
  fees: PaymentFee[];
  risk: RiskAssessment;
  metadata: PaymentMetadata;
  created: Date;
  updated: Date;
}

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'canceled'
  | 'requires_action'
  | 'requires_confirmation';

export interface Invoice {
  id: string;
  number: string;
  subscriptionId?: string;
  userId: string;
  organizationId?: string;
  status: InvoiceStatus;
  amount: Decimal;
  tax: Decimal;
  total: Decimal;
  currency: string;
  items: InvoiceItem[];
  payment?: Payment;
  billing: BillingConfiguration;
  dueDate?: Date;
  paidAt?: Date;
  voidedAt?: Date;
  pdf?: string;
  metadata: InvoiceMetadata;
  created: Date;
  updated: Date;
}

export type InvoiceStatus =
  | 'draft'
  | 'open'
  | 'paid'
  | 'uncollectible'
  | 'void';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: Decimal;
  amount: Decimal;
  tax?: Decimal;
  period?: {
    start: Date;
    end: Date;
  };
  proration?: boolean;
  metadata?: Record<string, any>;
}

export interface InvoiceMetadata {
  attemptCount: number;
  lastAttempt?: Date;
  nextRetry?: Date;
  dunningLevel: number;
  collectionNotes: string[];
  customFields: CustomField[];
}

export interface Refund {
  id: string;
  paymentId: string;
  amount: Decimal;
  currency: string;
  reason: RefundReason;
  status: RefundStatus;
  providerRefundId: string;
  metadata: RefundMetadata;
  created: Date;
  updated: Date;
}

export type RefundReason =
  | 'duplicate'
  | 'fraudulent'
  | 'requested_by_customer'
  | 'expired_uncaptured_charge'
  | 'failed_charge'
  | 'other';

export type RefundStatus =
  | 'pending'
  | 'succeeded'
  | 'failed'
  | 'canceled';

export interface RefundMetadata {
  initiatedBy: string;
  approvedBy?: string;
  customerReason?: string;
  internalNotes: string;
  relatedDispute?: string;
}

export interface Dispute {
  id: string;
  paymentId: string;
  amount: Decimal;
  currency: string;
  reason: DisputeReason;
  status: DisputeStatus;
  evidence: DisputeEvidence;
  providerDisputeId: string;
  metadata: DisputeMetadata;
  created: Date;
  updated: Date;
}

export type DisputeReason =
  | 'credit_not_processed'
  | 'duplicate'
  | 'fraudulent'
  | 'general'
  | 'incorrect_account_details'
  | 'insufficient_funds'
  | 'product_not_received'
  | 'product_unacceptable'
  | 'subscription_canceled'
  | 'unrecognized';

export type DisputeStatus =
  | 'warning_needs_response'
  | 'warning_under_review'
  | 'warning_closed'
  | 'needs_response'
  | 'under_review'
  | 'charge_refunded'
  | 'won'
  | 'lost';

export interface DisputeEvidence {
  accessActivityLog?: string;
  billingAddress?: string;
  cancellationPolicy?: string;
  cancellationPolicyDisclosure?: string;
  cancellationRebuttal?: string;
  customerCommunication?: string;
  customerEmailAddress?: string;
  customerName?: string;
  customerPurchaseIp?: string;
  customerSignature?: string;
  duplicateChargeDocumentation?: string;
  duplicateChargeExplanation?: string;
  duplicateChargeId?: string;
  productDescription?: string;
  receipt?: string;
  refundPolicy?: string;
  refundPolicyDisclosure?: string;
  refundRefusalExplanation?: string;
  serviceDate?: string;
  serviceDocumentation?: string;
  shippingAddress?: string;
  shippingCarrier?: string;
  shippingDate?: string;
  shippingDocumentation?: string;
  shippingTrackingNumber?: string;
  uncategorizedFile?: string;
  uncategorizedText?: string;
}

export interface DisputeMetadata {
  networkReasonCode?: string;
  submissionCount: number;
  lastSubmission?: Date;
  evidenceDetails: Record<string, any>;
}

export interface PaymentFee {
  type: 'processing' | 'interchange' | 'assessment' | 'other';
  amount: Decimal;
  currency: string;
  description: string;
  provider: PaymentProvider;
}

export interface RiskAssessment {
  score: number; // 0-100
  level: 'low' | 'medium' | 'high' | 'critical';
  factors: RiskFactor[];
  decision: 'approve' | 'review' | 'decline';
  recommendations: string[];
  evaluatedAt: Date;
}

export interface RiskFactor {
  type: string;
  weight: number;
  value: any;
  impact: 'positive' | 'negative' | 'neutral';
}

export interface PaymentMetadata {
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  source: string;
  campaign?: string;
  retryAttempt?: number;
  fraudScore?: number;
  verificationResult?: any;
}

export interface RevenueMetrics {
  period: {
    start: Date;
    end: Date;
  };
  arr: Decimal; // Annual Recurring Revenue
  mrr: Decimal; // Monthly Recurring Revenue
  cmrr: Decimal; // Committed Monthly Recurring Revenue
  netRevenueRetention: number;
  grossRevenueRetention: number;
  churnRate: {
    customer: number;
    revenue: number;
  };
  expansion: {
    rate: number;
    revenue: Decimal;
  };
  ltv: Decimal; // Lifetime Value
  cac: Decimal; // Customer Acquisition Cost
  ltvCacRatio: number;
  paybackPeriod: number; // months
  cohorts: RevenueCohort[];
}

export interface RevenueCohort {
  cohortDate: Date;
  customersAcquired: number;
  initialMrr: Decimal;
  retentionRates: number[]; // by month
  revenueRates: number[]; // by month
  ltv: Decimal;
  paybackPeriod: number;
}

export interface PaymentProcessingConfiguration {
  providers: PaymentProviderConfig[];
  routing: PaymentRoutingRule[];
  retryLogic: RetryConfiguration;
  fraudProtection: FraudProtectionConfig;
  monitoring: MonitoringConfig;
}

export interface PaymentProviderConfig {
  provider: PaymentProvider;
  enabled: boolean;
  priority: number;
  regions: string[];
  methods: PaymentMethodType[];
  configuration: Record<string, any>;
  limits: {
    daily: Decimal;
    monthly: Decimal;
    perTransaction: Decimal;
  };
  fees: {
    percentage: number;
    fixed: Decimal;
    currency: string;
  };
}

export interface PaymentRoutingRule {
  conditions: RoutingCondition[];
  provider: PaymentProvider;
  priority: number;
  enabled: boolean;
}

export interface RoutingCondition {
  type: 'amount' | 'currency' | 'region' | 'payment_method' | 'risk_score' | 'customer_tier';
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: any;
}

export interface RetryConfiguration {
  enabled: boolean;
  maxAttempts: number;
  backoffStrategy: 'linear' | 'exponential' | 'fixed';
  intervals: number[]; // in minutes
  conditions: RetryCondition[];
}

export interface RetryCondition {
  errorType: string;
  retry: boolean;
  delay?: number;
}

export interface FraudProtectionConfig {
  enabled: boolean;
  providers: string[];
  rules: FraudRule[];
  actions: FraudAction[];
  thresholds: FraudThreshold[];
}

export interface FraudRule {
  id: string;
  name: string;
  conditions: any[];
  weight: number;
  enabled: boolean;
}

export interface FraudAction {
  trigger: string;
  action: 'block' | 'review' | 'challenge' | 'notify';
  parameters: Record<string, any>;
}

export interface FraudThreshold {
  score: number;
  action: string;
  enabled: boolean;
}

export interface MonitoringConfig {
  alerts: AlertConfig[];
  metrics: MetricConfig[];
  dashboards: DashboardConfig[];
}

export interface AlertConfig {
  name: string;
  condition: string;
  threshold: number;
  channels: string[];
  enabled: boolean;
}

export interface MetricConfig {
  name: string;
  query: string;
  aggregation: string;
  retention: number; // days
}

export interface DashboardConfig {
  name: string;
  widgets: WidgetConfig[];
  access: string[];
}

export interface WidgetConfig {
  type: string;
  title: string;
  metric: string;
  configuration: Record<string, any>;
}