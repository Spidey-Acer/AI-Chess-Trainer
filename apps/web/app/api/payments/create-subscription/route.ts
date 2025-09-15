import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";
import type { SubscriptionTier } from "@chessmind/database";

const CreateSubscriptionSchema = z.object({
  tier: z.enum(["STUDENT", "PREMIUM", "PRO", "COACH"]),
  trialDays: z.number().optional(),
  paymentMethodId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { tier, trialDays, paymentMethodId } = CreateSubscriptionSchema.parse(body);

    // Get user with customer ID
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: {
        id: true,
        customerId: true,
        subscriptionId: true,
        subscriptionTier: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (!user.customerId) {
      return NextResponse.json(
        { error: "Customer not found. Please create a customer first." },
        { status: 400 }
      );
    }

    if (user.subscriptionId) {
      return NextResponse.json(
        { error: "User already has an active subscription" },
        { status: 400 }
      );
    }

    // Get price ID for the tier
    const priceId = stripeService.getPriceIdForTier(tier);
    if (!priceId) {
      return NextResponse.json(
        { error: "Invalid subscription tier" },
        { status: 400 }
      );
    }

    // Attach payment method if provided
    if (paymentMethodId) {
      await stripeService.attachPaymentMethod(user.customerId, paymentMethodId);
      await stripeService.setDefaultPaymentMethod(user.customerId, paymentMethodId);
    }

    // Create subscription
    const subscription = await stripeService.createSubscription({
      customerId: user.customerId,
      priceId,
      trialDays,
      paymentBehavior: trialDays ? "default_incomplete" : "error_if_incomplete",
    });

    // Update user in database
    const updateData: {
      subscriptionId: string;
      subscriptionTier: SubscriptionTier;
      currentPeriodEnd?: Date;
    } = {
      subscriptionId: subscription.id,
      subscriptionTier: tier,
    };

    if (subscription.current_period_end) {
      updateData.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    // Return subscription details
    const responseData: any = {
      subscriptionId: subscription.id,
      status: subscription.status,
      currentPeriodStart: subscription.current_period_start,
      currentPeriodEnd: subscription.current_period_end,
      tier,
    };

    // If payment requires action, include client secret
    if (subscription.latest_invoice && typeof subscription.latest_invoice === 'object') {
      const invoice = subscription.latest_invoice;
      if (invoice.payment_intent && typeof invoice.payment_intent === 'object') {
        const paymentIntent = invoice.payment_intent;
        if (paymentIntent.client_secret) {
          responseData.clientSecret = paymentIntent.client_secret;
          responseData.requiresAction = paymentIntent.status === 'requires_action';
        }
      }
    }

    return NextResponse.json(responseData);

  } catch (error) {
    console.error("Create subscription error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}