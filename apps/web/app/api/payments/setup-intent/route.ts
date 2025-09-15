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

    // Get user with customer ID
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: {
        customerId: true,
      },
    });

    if (!user || !user.customerId) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Create setup intent for adding payment method
    const setupIntent = await stripeService.createSetupIntent(user.customerId);

    return NextResponse.json({
      clientSecret: setupIntent.client_secret,
      setupIntentId: setupIntent.id,
    });

  } catch (error) {
    console.error("Setup intent error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}