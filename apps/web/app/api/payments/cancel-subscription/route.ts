import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";

const CancelSubscriptionSchema = z.object({
  immediately: z.boolean().default(false),
  reason: z.string().optional(),
  feedback: z.string().optional(),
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
    const { immediately, reason, feedback } = CancelSubscriptionSchema.parse(body);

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

    // Cancel subscription in Stripe
    const cancelledSubscription = await stripeService.cancelSubscription(
      user.subscriptionId,
      {
        immediately,
        reason: reason || feedback,
      }
    );

    // Update user in database
    const updateData: any = {};

    if (immediately) {
      // Immediate cancellation - downgrade to FREE
      updateData.subscriptionTier = "FREE";
      updateData.subscriptionId = null;
      updateData.currentPeriodEnd = null;
    } else {
      // Cancel at period end - keep access until then
      updateData.currentPeriodEnd = new Date(cancelledSubscription.current_period_end * 1000);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    // Log cancellation feedback for analytics
    if (feedback) {
      // You could store this in a separate cancellation feedback table
      console.log("Cancellation feedback:", {
        userId: user.id,
        tier: user.subscriptionTier,
        reason,
        feedback,
        immediately,
      });
    }

    return NextResponse.json({
      subscriptionId: cancelledSubscription.id,
      status: cancelledSubscription.status,
      cancelAtPeriodEnd: cancelledSubscription.cancel_at_period_end,
      currentPeriodEnd: cancelledSubscription.current_period_end,
      canceledAt: cancelledSubscription.canceled_at,
      accessUntil: immediately
        ? new Date().toISOString()
        : new Date(cancelledSubscription.current_period_end * 1000).toISOString(),
    });

  } catch (error) {
    console.error("Cancel subscription error:", error);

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