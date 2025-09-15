import { stripeService } from "./stripe-service";
import { prisma } from "@chessmind/database";
import type { WebhookEvent } from "./payment-types";

export class StripeWebhookHandler {
  async handleWebhook(event: WebhookEvent): Promise<void> {
    console.log(`Processing webhook: ${event.type}`);

    try {
      switch (event.type) {
        case "customer.created":
          await this.handleCustomerCreated(event);
          break;

        case "customer.updated":
          await this.handleCustomerUpdated(event);
          break;

        case "customer.deleted":
          await this.handleCustomerDeleted(event);
          break;

        case "customer.subscription.created":
          await this.handleSubscriptionCreated(event);
          break;

        case "customer.subscription.updated":
          await this.handleSubscriptionUpdated(event);
          break;

        case "customer.subscription.deleted":
          await this.handleSubscriptionDeleted(event);
          break;

        case "customer.subscription.trial_will_end":
          await this.handleSubscriptionTrialWillEnd(event);
          break;

        case "invoice.created":
          await this.handleInvoiceCreated(event);
          break;

        case "invoice.payment_succeeded":
          await this.handleInvoicePaymentSucceeded(event);
          break;

        case "invoice.payment_failed":
          await this.handleInvoicePaymentFailed(event);
          break;

        case "invoice.upcoming":
          await this.handleInvoiceUpcoming(event);
          break;

        case "payment_intent.succeeded":
          await this.handlePaymentIntentSucceeded(event);
          break;

        case "payment_intent.payment_failed":
          await this.handlePaymentIntentFailed(event);
          break;

        case "payment_method.attached":
          await this.handlePaymentMethodAttached(event);
          break;

        case "setup_intent.succeeded":
          await this.handleSetupIntentSucceeded(event);
          break;

        default:
          console.log(`Unhandled webhook event type: ${event.type}`);
      }
    } catch (error) {
      console.error(`Error processing webhook ${event.type}:`, error);
      throw error;
    }
  }

  private async handleCustomerCreated(event: WebhookEvent): Promise<void> {
    const customer = event.data.object as any;
    const userId = customer.metadata?.userId;

    if (!userId) {
      console.warn("No userId in customer metadata");
      return;
    }

    // Update user with customer ID
    await prisma.user.update({
      where: { clerkId: userId },
      data: { customerId: customer.id },
    });

    console.log(`Customer created for user ${userId}: ${customer.id}`);
  }

  private async handleCustomerUpdated(event: WebhookEvent): Promise<void> {
    const customer = event.data.object as any;
    console.log(`Customer updated: ${customer.id}`);
    // Add any additional logic for customer updates
  }

  private async handleCustomerDeleted(event: WebhookEvent): Promise<void> {
    const customer = event.data.object as any;

    // Remove customer ID from user
    await prisma.user.updateMany({
      where: { customerId: customer.id },
      data: { customerId: null },
    });

    console.log(`Customer deleted: ${customer.id}`);
  }

  private async handleSubscriptionCreated(event: WebhookEvent): Promise<void> {
    const subscription = event.data.object as any;
    const customerId = subscription.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Determine subscription tier from price ID
    const priceId = subscription.items?.data[0]?.price?.id;
    const tier = this.getTierFromPriceId(priceId);

    if (!tier) {
      console.error(`Unknown price ID: ${priceId}`);
      return;
    }

    // Update user subscription
    await prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionId: subscription.id,
        subscriptionTier: tier,
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      },
    });

    console.log(`Subscription created for user ${user.id}: ${subscription.id} (${tier})`);
  }

  private async handleSubscriptionUpdated(event: WebhookEvent): Promise<void> {
    const subscription = event.data.object as any;
    const customerId = subscription.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Handle subscription status changes
    if (subscription.status === "canceled") {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          subscriptionTier: "FREE",
          subscriptionId: null,
          currentPeriodEnd: null,
        },
      });
    } else {
      // Determine new tier from price ID
      const priceId = subscription.items?.data[0]?.price?.id;
      const tier = this.getTierFromPriceId(priceId);

      if (tier) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            subscriptionTier: tier,
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          },
        });
      }
    }

    console.log(`Subscription updated for user ${user.id}: ${subscription.id} (${subscription.status})`);
  }

  private async handleSubscriptionDeleted(event: WebhookEvent): Promise<void> {
    const subscription = event.data.object as any;
    const customerId = subscription.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Downgrade user to free tier
    await prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionTier: "FREE",
        subscriptionId: null,
        currentPeriodEnd: null,
      },
    });

    console.log(`Subscription deleted for user ${user.id}: ${subscription.id}`);
  }

  private async handleSubscriptionTrialWillEnd(event: WebhookEvent): Promise<void> {
    const subscription = event.data.object as any;
    const customerId = subscription.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
      select: { id: true, email: true, firstName: true },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Send trial ending notification
    // TODO: Implement email notification
    console.log(`Trial ending for user ${user.id} in 3 days`);

    // You could integrate with your email service here
    // await emailService.sendTrialEndingEmail(user.email, user.firstName);
  }

  private async handleInvoiceCreated(event: WebhookEvent): Promise<void> {
    const invoice = event.data.object as any;
    console.log(`Invoice created: ${invoice.id} for customer: ${invoice.customer}`);
  }

  private async handleInvoicePaymentSucceeded(event: WebhookEvent): Promise<void> {
    const invoice = event.data.object as any;
    const customerId = invoice.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Send payment confirmation email
    console.log(`Payment succeeded for user ${user.id}: ${invoice.id}`);

    // TODO: Send payment confirmation email
    // await emailService.sendPaymentConfirmation(user.email, invoice);
  }

  private async handleInvoicePaymentFailed(event: WebhookEvent): Promise<void> {
    const invoice = event.data.object as any;
    const customerId = invoice.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Send payment failure notification
    console.log(`Payment failed for user ${user.id}: ${invoice.id}`);

    // TODO: Send payment failure email with retry instructions
    // await emailService.sendPaymentFailedEmail(user.email, invoice);
  }

  private async handleInvoiceUpcoming(event: WebhookEvent): Promise<void> {
    const invoice = event.data.object as any;
    const customerId = invoice.customer;

    // Find user by customer ID
    const user = await prisma.user.findFirst({
      where: { customerId },
    });

    if (!user) {
      console.error(`User not found for customer: ${customerId}`);
      return;
    }

    // Send upcoming invoice notification
    console.log(`Upcoming invoice for user ${user.id}: ${invoice.id}`);

    // TODO: Send upcoming invoice email
    // await emailService.sendUpcomingInvoiceEmail(user.email, invoice);
  }

  private async handlePaymentIntentSucceeded(event: WebhookEvent): Promise<void> {
    const paymentIntent = event.data.object as any;
    console.log(`Payment intent succeeded: ${paymentIntent.id}`);
  }

  private async handlePaymentIntentFailed(event: WebhookEvent): Promise<void> {
    const paymentIntent = event.data.object as any;
    console.log(`Payment intent failed: ${paymentIntent.id}`);
  }

  private async handlePaymentMethodAttached(event: WebhookEvent): Promise<void> {
    const paymentMethod = event.data.object as any;
    console.log(`Payment method attached: ${paymentMethod.id} to customer: ${paymentMethod.customer}`);
  }

  private async handleSetupIntentSucceeded(event: WebhookEvent): Promise<void> {
    const setupIntent = event.data.object as any;
    console.log(`Setup intent succeeded: ${setupIntent.id}`);
  }

  private getTierFromPriceId(priceId: string): string | null {
    const priceMap: Record<string, string> = {
      [process.env.STRIPE_STUDENT_PRICE_ID!]: "STUDENT",
      [process.env.STRIPE_PREMIUM_PRICE_ID!]: "PREMIUM",
      [process.env.STRIPE_PRO_PRICE_ID!]: "PRO",
      [process.env.STRIPE_COACH_PRICE_ID!]: "COACH",
    };

    return priceMap[priceId] || null;
  }
}

export const webhookHandler = new StripeWebhookHandler();