import { z } from "zod";
import type { SubscriptionTier } from "@chessmind/database";

// Subscription Plans Configuration
export const SUBSCRIPTION_PLANS = {
  FREE: {
    id: "free",
    name: "Free",
    price: 0,
    interval: null,
    stripePriceId: null,
    features: {
      gamesPerMonth: 10,
      aiAnalysis: false,
      voiceCoach: false,
      advancedPuzzles: false,
      openingDatabase: false,
      unlimitedAnalysis: false,
      enterpriseFeatures: false,
    },
  },
  STUDENT: {
    id: "student",
    name: "Student",
    price: 499, // $4.99 in cents
    interval: "month" as const,
    stripePriceId: process.env.STRIPE_STUDENT_PRICE_ID!,
    features: {
      gamesPerMonth: 100,
      aiAnalysis: true,
      voiceCoach: false,
      advancedPuzzles: true,
      openingDatabase: false,
      unlimitedAnalysis: false,
      enterpriseFeatures: false,
    },
  },
  PREMIUM: {
    id: "premium",
    name: "Premium",
    price: 1499, // $14.99 in cents
    interval: "month" as const,
    stripePriceId: process.env.STRIPE_PREMIUM_PRICE_ID!,
    features: {
      gamesPerMonth: null, // unlimited
      aiAnalysis: true,
      voiceCoach: true,
      advancedPuzzles: true,
      openingDatabase: true,
      unlimitedAnalysis: true,
      enterpriseFeatures: false,
    },
  },
  PRO: {
    id: "pro",
    name: "Pro",
    price: 2999, // $29.99 in cents
    interval: "month" as const,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID!,
    features: {
      gamesPerMonth: null, // unlimited
      aiAnalysis: true,
      voiceCoach: true,
      advancedPuzzles: true,
      openingDatabase: true,
      unlimitedAnalysis: true,
      enterpriseFeatures: false,
      advancedAnalytics: true,
      masterGamesDatabase: true,
      prioritySupport: true,
    },
  },
  COACH: {
    id: "coach",
    name: "Coach",
    price: 4999, // $49.99 in cents
    interval: "month" as const,
    stripePriceId: process.env.STRIPE_COACH_PRICE_ID!,
    features: {
      gamesPerMonth: null, // unlimited
      aiAnalysis: true,
      voiceCoach: true,
      advancedPuzzles: true,
      openingDatabase: true,
      unlimitedAnalysis: true,
      enterpriseFeatures: false,
      advancedAnalytics: true,
      masterGamesDatabase: true,
      prioritySupport: true,
      studentManagement: true,
      curriculumTools: true,
      bulkLicensing: true,
    },
  },
  ENTERPRISE: {
    id: "enterprise",
    name: "Enterprise",
    price: null, // Custom pricing
    interval: null,
    stripePriceId: null,
    features: {
      gamesPerMonth: null, // unlimited
      aiAnalysis: true,
      voiceCoach: true,
      advancedPuzzles: true,
      openingDatabase: true,
      unlimitedAnalysis: true,
      enterpriseFeatures: true,
      advancedAnalytics: true,
      masterGamesDatabase: true,
      prioritySupport: true,
      studentManagement: true,
      curriculumTools: true,
      bulkLicensing: true,
      ssoIntegration: true,
      apiAccess: true,
      whiteLabel: true,
      dedicatedSupport: true,
    },
  },
} as const;

// Payment Method Types
export const PaymentMethodSchema = z.object({
  id: z.string(),
  type: z.enum(["card", "paypal", "bank_account"]),
  last4: z.string().optional(),
  brand: z.string().optional(),
  expiryMonth: z.number().optional(),
  expiryYear: z.number().optional(),
  isDefault: z.boolean(),
});

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

// Subscription Status Types
export const SubscriptionStatusSchema = z.enum([
  "incomplete",
  "incomplete_expired",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "paused",
]);

export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

// Billing Information
export const BillingInfoSchema = z.object({
  customerId: z.string(),
  subscriptionId: z.string().nullable(),
  currentPlan: z.enum(["FREE", "STUDENT", "PREMIUM", "PRO", "COACH", "ENTERPRISE"]),
  status: SubscriptionStatusSchema,
  currentPeriodStart: z.date(),
  currentPeriodEnd: z.date(),
  cancelAtPeriodEnd: z.boolean(),
  trialEnd: z.date().nullable(),
  paymentMethods: z.array(PaymentMethodSchema),
  defaultPaymentMethod: z.string().nullable(),
  lastInvoice: z.object({
    id: z.string(),
    amount: z.number(),
    status: z.string(),
    date: z.date(),
  }).nullable(),
});

export type BillingInfo = z.infer<typeof BillingInfoSchema>;

// Subscription Change Request
export const SubscriptionChangeSchema = z.object({
  newPlan: z.enum(["STUDENT", "PREMIUM", "PRO", "COACH"]),
  proration: z.boolean().default(true),
  effectiveDate: z.enum(["now", "next_cycle"]).default("now"),
});

export type SubscriptionChange = z.infer<typeof SubscriptionChangeSchema>;

// Invoice Types
export const InvoiceSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  subscriptionId: z.string().nullable(),
  amount: z.number(),
  amountPaid: z.number(),
  amountDue: z.number(),
  currency: z.string(),
  status: z.enum(["draft", "open", "paid", "void", "uncollectible"]),
  created: z.date(),
  dueDate: z.date().nullable(),
  paidAt: z.date().nullable(),
  hostedInvoiceUrl: z.string().nullable(),
  invoicePdf: z.string().nullable(),
  lineItems: z.array(z.object({
    description: z.string(),
    amount: z.number(),
    quantity: z.number(),
    priceId: z.string(),
  })),
});

export type Invoice = z.infer<typeof InvoiceSchema>;

// Payment Intent Types
export const PaymentIntentSchema = z.object({
  id: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.enum([
    "requires_payment_method",
    "requires_confirmation",
    "requires_action",
    "processing",
    "requires_capture",
    "canceled",
    "succeeded",
  ]),
  clientSecret: z.string(),
  description: z.string().nullable(),
  metadata: z.record(z.string()),
});

export type PaymentIntent = z.infer<typeof PaymentIntentSchema>;

// Usage-Based Billing Types
export const UsageRecordSchema = z.object({
  subscriptionItemId: z.string(),
  quantity: z.number(),
  timestamp: z.date(),
  action: z.enum(["increment", "set"]),
});

export type UsageRecord = z.infer<typeof UsageRecordSchema>;

// Revenue Analytics Types
export const RevenueMetricsSchema = z.object({
  period: z.object({
    start: z.date(),
    end: z.date(),
  }),
  mrr: z.number(), // Monthly Recurring Revenue
  arr: z.number(), // Annual Recurring Revenue
  churnRate: z.number(),
  newCustomers: z.number(),
  upgrades: z.number(),
  downgrades: z.number(),
  cancellations: z.number(),
  reactivations: z.number(),
  ltv: z.number(), // Lifetime Value
  cac: z.number(), // Customer Acquisition Cost
  expansionRevenue: z.number(),
  contractionRevenue: z.number(),
});

export type RevenueMetrics = z.infer<typeof RevenueMetricsSchema>;

// Error Types
export class PaymentError extends Error {
  constructor(
    message: string,
    public code: string,
    public type: "card_error" | "api_error" | "authentication_error" | "rate_limit_error",
    public statusCode?: number
  ) {
    super(message);
    this.name = "PaymentError";
  }
}

export class SubscriptionError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "SubscriptionError";
  }
}

// Webhook Event Types
export const WebhookEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.object({
    object: z.record(z.unknown()),
  }),
  created: z.number(),
  livemode: z.boolean(),
  pending_webhooks: z.number(),
  request: z.object({
    id: z.string().nullable(),
    idempotency_key: z.string().nullable(),
  }),
});

export type WebhookEvent = z.infer<typeof WebhookEventSchema>;

// Feature Access Helper
export function hasFeatureAccess(
  tier: SubscriptionTier,
  feature: keyof typeof SUBSCRIPTION_PLANS.PREMIUM.features
): boolean {
  const plan = SUBSCRIPTION_PLANS[tier];
  return plan?.features[feature] === true;
}

// Plan Comparison Helper
export function comparePlans(currentTier: SubscriptionTier, targetTier: SubscriptionTier): {
  isUpgrade: boolean;
  isDowngrade: boolean;
  priceDifference: number;
} {
  const currentPlan = SUBSCRIPTION_PLANS[currentTier];
  const targetPlan = SUBSCRIPTION_PLANS[targetTier];

  const currentPrice = currentPlan.price || 0;
  const targetPrice = targetPlan.price || 0;

  return {
    isUpgrade: targetPrice > currentPrice,
    isDowngrade: targetPrice < currentPrice,
    priceDifference: targetPrice - currentPrice,
  };
}