import Stripe from "stripe";
import { PaymentError, SubscriptionError, SUBSCRIPTION_PLANS } from "./payment-types";
import type { SubscriptionTier } from "@chessmind/database";

// Initialize Stripe with configuration
export class StripeService {
  private stripe: Stripe;
  private webhookSecret: string;

  constructor() {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY environment variable is required");
    }

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      throw new Error("STRIPE_WEBHOOK_SECRET environment variable is required");
    }

    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
      typescript: true,
      telemetry: false, // Disable telemetry for privacy
    });

    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  }

  // Customer Management
  async createCustomer(params: {
    email: string;
    name?: string;
    userId: string;
    organizationId?: string;
  }): Promise<Stripe.Customer> {
    try {
      const customer = await this.stripe.customers.create({
        email: params.email,
        name: params.name,
        metadata: {
          userId: params.userId,
          organizationId: params.organizationId || "",
          platform: "chessmind-ai",
        },
      });

      return customer;
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async getCustomer(customerId: string): Promise<Stripe.Customer> {
    try {
      const customer = await this.stripe.customers.retrieve(customerId);

      if (customer.deleted) {
        throw new PaymentError("Customer has been deleted", "customer_deleted", "api_error");
      }

      return customer as Stripe.Customer;
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async updateCustomer(customerId: string, params: {
    email?: string;
    name?: string;
    address?: Stripe.CustomerUpdateParams.Address;
    tax?: Stripe.CustomerUpdateParams.Tax;
  }): Promise<Stripe.Customer> {
    try {
      return await this.stripe.customers.update(customerId, params);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Subscription Management
  async createSubscription(params: {
    customerId: string;
    priceId: string;
    trialDays?: number;
    prorationBehavior?: "create_prorations" | "none";
    paymentBehavior?: "default_incomplete" | "error_if_incomplete";
  }): Promise<Stripe.Subscription> {
    try {
      const subscriptionParams: Stripe.SubscriptionCreateParams = {
        customer: params.customerId,
        items: [{ price: params.priceId }],
        payment_behavior: params.paymentBehavior || "default_incomplete",
        proration_behavior: params.prorationBehavior || "create_prorations",
        expand: ["latest_invoice.payment_intent", "customer"],
      };

      if (params.trialDays) {
        subscriptionParams.trial_period_days = params.trialDays;
      }

      return await this.stripe.subscriptions.create(subscriptionParams);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async updateSubscription(subscriptionId: string, params: {
    priceId?: string;
    quantity?: number;
    prorationBehavior?: "create_prorations" | "none" | "always_invoice";
    billingCycleAnchor?: "now" | "unchanged";
  }): Promise<Stripe.Subscription> {
    try {
      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);

      const updateParams: Stripe.SubscriptionUpdateParams = {
        proration_behavior: params.prorationBehavior || "create_prorations",
      };

      if (params.priceId) {
        updateParams.items = [{
          id: subscription.items.data[0]?.id,
          price: params.priceId,
          quantity: params.quantity || 1,
        }];
      }

      if (params.billingCycleAnchor) {
        updateParams.billing_cycle_anchor = params.billingCycleAnchor;
      }

      return await this.stripe.subscriptions.update(subscriptionId, updateParams);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async cancelSubscription(subscriptionId: string, options: {
    immediately?: boolean;
    reason?: string;
  } = {}): Promise<Stripe.Subscription> {
    try {
      if (options.immediately) {
        return await this.stripe.subscriptions.cancel(subscriptionId, {
          cancellation_details: {
            comment: options.reason,
          },
        });
      } else {
        return await this.stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: true,
          cancellation_details: {
            comment: options.reason,
          },
        });
      }
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async reactivateSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    try {
      return await this.stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: false,
        cancellation_details: {
          comment: "Subscription reactivated by customer",
        },
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Payment Methods
  async attachPaymentMethod(customerId: string, paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      return await this.stripe.paymentMethods.attach(paymentMethodId, {
        customer: customerId,
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      return await this.stripe.paymentMethods.detach(paymentMethodId);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async setDefaultPaymentMethod(customerId: string, paymentMethodId: string): Promise<Stripe.Customer> {
    try {
      return await this.stripe.customers.update(customerId, {
        invoice_settings: {
          default_payment_method: paymentMethodId,
        },
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async listPaymentMethods(customerId: string): Promise<Stripe.PaymentMethod[]> {
    try {
      const response = await this.stripe.paymentMethods.list({
        customer: customerId,
        type: "card",
      });
      return response.data;
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Setup Intents for adding payment methods
  async createSetupIntent(customerId: string): Promise<Stripe.SetupIntent> {
    try {
      return await this.stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ["card"],
        usage: "off_session",
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Billing Portal
  async createBillingPortalSession(customerId: string, returnUrl: string): Promise<Stripe.BillingPortal.Session> {
    try {
      return await this.stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Invoice Management
  async getInvoice(invoiceId: string): Promise<Stripe.Invoice> {
    try {
      return await this.stripe.invoices.retrieve(invoiceId);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async listInvoices(customerId: string, limit: number = 10): Promise<Stripe.Invoice[]> {
    try {
      const response = await this.stripe.invoices.list({
        customer: customerId,
        limit,
      });
      return response.data;
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async payInvoice(invoiceId: string): Promise<Stripe.Invoice> {
    try {
      return await this.stripe.invoices.pay(invoiceId);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Usage-Based Billing
  async recordUsage(subscriptionItemId: string, quantity: number): Promise<Stripe.UsageRecord> {
    try {
      return await this.stripe.subscriptionItems.createUsageRecord(subscriptionItemId, {
        quantity,
        timestamp: Math.floor(Date.now() / 1000),
        action: "increment",
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Coupons and Discounts
  async createCoupon(params: {
    id?: string;
    percentOff?: number;
    amountOff?: number;
    currency?: string;
    duration: "forever" | "once" | "repeating";
    durationInMonths?: number;
    maxRedemptions?: number;
    redeemBy?: number;
  }): Promise<Stripe.Coupon> {
    try {
      return await this.stripe.coupons.create(params);
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  async applyCoupon(customerId: string, couponId: string): Promise<Stripe.Customer> {
    try {
      return await this.stripe.customers.update(customerId, {
        coupon: couponId,
      });
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Webhook Verification
  verifyWebhookSignature(payload: string, signature: string): Stripe.Event {
    try {
      return this.stripe.webhooks.constructEvent(payload, signature, this.webhookSecret);
    } catch (error) {
      throw new PaymentError(
        "Invalid webhook signature",
        "invalid_signature",
        "authentication_error"
      );
    }
  }

  // Revenue Analytics
  async getRevenueMetrics(params: {
    startDate: Date;
    endDate: Date;
  }): Promise<{
    totalRevenue: number;
    subscriptionRevenue: number;
    oneTimeRevenue: number;
    refunds: number;
    netRevenue: number;
  }> {
    try {
      const charges = await this.stripe.charges.list({
        created: {
          gte: Math.floor(params.startDate.getTime() / 1000),
          lte: Math.floor(params.endDate.getTime() / 1000),
        },
        limit: 100,
      });

      let totalRevenue = 0;
      let refunds = 0;

      for (const charge of charges.data) {
        if (charge.paid) {
          totalRevenue += charge.amount;
        }
        refunds += charge.amount_refunded;
      }

      return {
        totalRevenue: totalRevenue / 100, // Convert from cents
        subscriptionRevenue: 0, // Would need additional logic to separate
        oneTimeRevenue: 0,
        refunds: refunds / 100,
        netRevenue: (totalRevenue - refunds) / 100,
      };
    } catch (error) {
      throw this.handleStripeError(error);
    }
  }

  // Helper Methods
  private handleStripeError(error: unknown): PaymentError {
    if (error instanceof Stripe.errors.StripeError) {
      const { message, code, type, statusCode } = error;
      return new PaymentError(
        message,
        code || "unknown_error",
        type as PaymentError["type"],
        statusCode
      );
    }

    if (error instanceof Error) {
      return new PaymentError(error.message, "unknown_error", "api_error");
    }

    return new PaymentError("An unknown error occurred", "unknown_error", "api_error");
  }

  // Get price ID for subscription tier
  getPriceIdForTier(tier: SubscriptionTier): string | null {
    const plan = SUBSCRIPTION_PLANS[tier];
    return plan?.stripePriceId || null;
  }

  // Validate subscription tier change
  validateTierChange(currentTier: SubscriptionTier, newTier: SubscriptionTier): {
    valid: boolean;
    reason?: string;
  } {
    if (currentTier === newTier) {
      return { valid: false, reason: "Cannot change to the same tier" };
    }

    if (newTier === "FREE") {
      return { valid: false, reason: "Cannot downgrade to free tier via API" };
    }

    if (newTier === "ENTERPRISE") {
      return { valid: false, reason: "Enterprise tier requires manual setup" };
    }

    return { valid: true };
  }
}

// Export singleton instance
export const stripeService = new StripeService();