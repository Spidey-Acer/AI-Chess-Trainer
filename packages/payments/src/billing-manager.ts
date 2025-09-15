import { stripeService } from "./stripe-service";
import { prisma } from "@chessmind/database";
import type { BillingInfo, PaymentMethod, Invoice } from "./payment-types";

export class BillingManager {
  async getBillingInfo(userId: string): Promise<BillingInfo | null> {
    try {
      // Get user with billing details
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: {
          customerId: true,
          subscriptionId: true,
          subscriptionTier: true,
          currentPeriodEnd: true,
        },
      });

      if (!user || !user.customerId) {
        return null;
      }

      // Get customer from Stripe
      const customer = await stripeService.getCustomer(user.customerId);

      // Get subscription if exists
      let subscription = null;
      if (user.subscriptionId) {
        try {
          subscription = await stripeService.stripe.subscriptions.retrieve(user.subscriptionId, {
            expand: ["latest_invoice"],
          });
        } catch (error) {
          console.error("Failed to fetch subscription:", error);
        }
      }

      // Get payment methods
      const paymentMethods = await stripeService.listPaymentMethods(user.customerId);

      // Transform payment methods
      const transformedPaymentMethods: PaymentMethod[] = paymentMethods.map(pm => ({
        id: pm.id,
        type: pm.type as "card" | "paypal" | "bank_account",
        last4: pm.card?.last4,
        brand: pm.card?.brand,
        expiryMonth: pm.card?.exp_month,
        expiryYear: pm.card?.exp_year,
        isDefault: customer.invoice_settings?.default_payment_method === pm.id,
      }));

      // Get latest invoice
      let latestInvoice = null;
      if (subscription?.latest_invoice && typeof subscription.latest_invoice === 'object') {
        const invoice = subscription.latest_invoice;
        latestInvoice = {
          id: invoice.id,
          amount: invoice.amount_paid || 0,
          status: invoice.status || "unknown",
          date: new Date((invoice.created || 0) * 1000),
        };
      }

      const billingInfo: BillingInfo = {
        customerId: user.customerId,
        subscriptionId: user.subscriptionId,
        currentPlan: user.subscriptionTier,
        status: subscription?.status as any || "inactive",
        currentPeriodStart: subscription
          ? new Date(subscription.current_period_start * 1000)
          : new Date(),
        currentPeriodEnd: user.currentPeriodEnd || new Date(),
        cancelAtPeriodEnd: subscription?.cancel_at_period_end || false,
        trialEnd: subscription?.trial_end
          ? new Date(subscription.trial_end * 1000)
          : null,
        paymentMethods: transformedPaymentMethods,
        defaultPaymentMethod: customer.invoice_settings?.default_payment_method || null,
        lastInvoice: latestInvoice,
      };

      return billingInfo;

    } catch (error) {
      console.error("Error fetching billing info:", error);
      return null;
    }
  }

  async getInvoices(userId: string, limit: number = 10): Promise<Invoice[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { customerId: true },
      });

      if (!user?.customerId) {
        return [];
      }

      const stripeInvoices = await stripeService.listInvoices(user.customerId, limit);

      return stripeInvoices.map(invoice => ({
        id: invoice.id,
        customerId: invoice.customer as string,
        subscriptionId: invoice.subscription as string | null,
        amount: invoice.amount_due,
        amountPaid: invoice.amount_paid,
        amountDue: invoice.amount_due,
        currency: invoice.currency,
        status: invoice.status as any,
        created: new Date(invoice.created * 1000),
        dueDate: invoice.due_date ? new Date(invoice.due_date * 1000) : null,
        paidAt: invoice.status_transitions?.paid_at
          ? new Date(invoice.status_transitions.paid_at * 1000)
          : null,
        hostedInvoiceUrl: invoice.hosted_invoice_url,
        invoicePdf: invoice.invoice_pdf,
        lineItems: invoice.lines?.data?.map(line => ({
          description: line.description || "",
          amount: line.amount,
          quantity: line.quantity || 1,
          priceId: line.price?.id || "",
        })) || [],
      }));

    } catch (error) {
      console.error("Error fetching invoices:", error);
      return [];
    }
  }

  async addPaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { customerId: true },
      });

      if (!user?.customerId) {
        throw new Error("Customer not found");
      }

      await stripeService.attachPaymentMethod(user.customerId, paymentMethodId);
    } catch (error) {
      console.error("Error adding payment method:", error);
      throw error;
    }
  }

  async removePaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    try {
      await stripeService.detachPaymentMethod(paymentMethodId);
    } catch (error) {
      console.error("Error removing payment method:", error);
      throw error;
    }
  }

  async setDefaultPaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { customerId: true },
      });

      if (!user?.customerId) {
        throw new Error("Customer not found");
      }

      await stripeService.setDefaultPaymentMethod(user.customerId, paymentMethodId);
    } catch (error) {
      console.error("Error setting default payment method:", error);
      throw error;
    }
  }

  async downloadInvoice(userId: string, invoiceId: string): Promise<string | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: { customerId: true },
      });

      if (!user?.customerId) {
        throw new Error("Customer not found");
      }

      const invoice = await stripeService.getInvoice(invoiceId);

      // Verify the invoice belongs to the user
      if (invoice.customer !== user.customerId) {
        throw new Error("Invoice not found");
      }

      return invoice.invoice_pdf;
    } catch (error) {
      console.error("Error downloading invoice:", error);
      return null;
    }
  }

  async getUsageSummary(userId: string): Promise<{
    currentPeriod: {
      gamesAnalyzed: number;
      aiQuestionsAsked: number;
      voiceMinutesUsed: number;
    };
    limits: {
      gamesPerMonth: number | null;
      aiQuestionsPerMonth: number | null;
      voiceMinutesPerMonth: number | null;
    };
  }> {
    try {
      const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        select: {
          subscriptionTier: true,
          currentPeriodEnd: true,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      // Calculate current period start
      const periodEnd = user.currentPeriodEnd || new Date();
      const periodStart = new Date(periodEnd);
      periodStart.setMonth(periodStart.getMonth() - 1);

      // Get usage data from database (you'll need to implement usage tracking)
      // This is a placeholder implementation
      const currentPeriod = {
        gamesAnalyzed: 0, // Count from game_analyses table
        aiQuestionsAsked: 0, // Count from ai_coach_sessions table
        voiceMinutesUsed: 0, // Sum from voice_session_logs table
      };

      // Get limits based on subscription tier
      const limits = this.getLimitsForTier(user.subscriptionTier);

      return { currentPeriod, limits };

    } catch (error) {
      console.error("Error getting usage summary:", error);
      throw error;
    }
  }

  private getLimitsForTier(tier: string): {
    gamesPerMonth: number | null;
    aiQuestionsPerMonth: number | null;
    voiceMinutesPerMonth: number | null;
  } {
    switch (tier) {
      case "FREE":
        return {
          gamesPerMonth: 10,
          aiQuestionsPerMonth: 20,
          voiceMinutesPerMonth: 0,
        };
      case "STUDENT":
        return {
          gamesPerMonth: 100,
          aiQuestionsPerMonth: 200,
          voiceMinutesPerMonth: 60,
        };
      case "PREMIUM":
      case "PRO":
      case "COACH":
      case "ENTERPRISE":
        return {
          gamesPerMonth: null, // unlimited
          aiQuestionsPerMonth: null, // unlimited
          voiceMinutesPerMonth: null, // unlimited
        };
      default:
        return {
          gamesPerMonth: 10,
          aiQuestionsPerMonth: 20,
          voiceMinutesPerMonth: 0,
        };
    }
  }
}

export const billingManager = new BillingManager();