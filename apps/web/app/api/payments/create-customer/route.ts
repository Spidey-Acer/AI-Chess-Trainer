import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { stripeService } from "@chessmind/payments";
import { prisma } from "@chessmind/database";

const CreateCustomerSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  organizationId: z.string().optional(),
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
    const { email, name, organizationId } = CreateCustomerSchema.parse(body);

    // Check if user already has a customer ID
    const existingUser = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { customerId: true },
    });

    if (existingUser?.customerId) {
      return NextResponse.json(
        { error: "Customer already exists" },
        { status: 400 }
      );
    }

    // Create Stripe customer
    const customer = await stripeService.createCustomer({
      email,
      name,
      userId,
      organizationId,
    });

    // Update user with customer ID
    await prisma.user.update({
      where: { clerkId: userId },
      data: { customerId: customer.id },
    });

    return NextResponse.json({
      customerId: customer.id,
      email: customer.email,
    });

  } catch (error) {
    console.error("Create customer error:", error);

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