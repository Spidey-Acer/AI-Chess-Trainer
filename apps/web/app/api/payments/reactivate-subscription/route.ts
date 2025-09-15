import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";

export async function POST(req: NextRequest) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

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
        { error: "No subscription found" },
        { status: 404 }
      );
    }

    // Reactivate subscription in Stripe
    const reactivatedSubscription = await stripeService.reactivateSubscription(
      user.subscriptionId
    );

    // Update user in database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        currentPeriodEnd: new Date(reactivatedSubscription.current_period_end * 1000),
      },
    });

    return NextResponse.json({
      subscriptionId: reactivatedSubscription.id,
      status: reactivatedSubscription.status,
      cancelAtPeriodEnd: reactivatedSubscription.cancel_at_period_end,
      currentPeriodEnd: reactivatedSubscription.current_period_end,
      reactivatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Reactivate subscription error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}