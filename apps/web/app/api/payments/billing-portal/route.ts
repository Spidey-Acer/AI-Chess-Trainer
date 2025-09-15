import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";

const BillingPortalSchema = z.object({
  returnUrl: z.string().url().optional(),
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
    const { returnUrl } = BillingPortalSchema.parse(body);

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

    // Create billing portal session
    const session = await stripeService.createBillingPortalSession(
      user.customerId,
      returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing`
    );

    return NextResponse.json({
      url: session.url,
    });

  } catch (error) {
    console.error("Billing portal error:", error);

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