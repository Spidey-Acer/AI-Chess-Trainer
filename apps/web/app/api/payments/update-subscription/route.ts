import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";
import type { SubscriptionTier } from "@chessmind/database";

const UpdateSubscriptionSchema = z.object({
  newTier: z.enum(["STUDENT", "PREMIUM", "PRO", "COACH"]),
  proration: z.boolean().default(true),
  effectiveDate: z.enum(["now", "next_cycle"]).default("now"),
});

export async function PUT(req: NextRequest) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { newTier, proration, effectiveDate } = UpdateSubscriptionSchema.parse(body);

    // Get user with subscription details
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: {
        id: true,
        subscriptionId: true,
        subscriptionTier: true,
      },
    });

    if (!user || !user.subscriptionId) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Validate tier change
    const validation = stripeService.validateTierChange(user.subscriptionTier, newTier);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.reason },
        { status: 400 }
      );
    }

    // Get new price ID
    const newPriceId = stripeService.getPriceIdForTier(newTier);
    if (!newPriceId) {
      return NextResponse.json(
        { error: "Invalid subscription tier" },
        { status: 400 }
      );
    }

    // Update subscription in Stripe
    const updateParams: {
      priceId: string;
      prorationBehavior: "create_prorations" | "none";
      billingCycleAnchor?: "now" | "unchanged";
    } = {
      priceId: newPriceId,
      prorationBehavior: proration ? "create_prorations" : "none",
    };

    if (effectiveDate === "now") {
      updateParams.billingCycleAnchor = "now";
    }

    const updatedSubscription = await stripeService.updateSubscription(
      user.subscriptionId,
      updateParams
    );

    // Update user in database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionTier: newTier,
        currentPeriodEnd: new Date(updatedSubscription.current_period_end * 1000),
      },
    });

    return NextResponse.json({
      subscriptionId: updatedSubscription.id,
      status: updatedSubscription.status,
      newTier,
      currentPeriodStart: updatedSubscription.current_period_start,
      currentPeriodEnd: updatedSubscription.current_period_end,
      prorationDate: effectiveDate === "now" ? Date.now() / 1000 : null,
    });

  } catch (error) {
    console.error("Update subscription error:", error);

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