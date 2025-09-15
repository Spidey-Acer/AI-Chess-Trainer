import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { z } from "zod";
import { revenueAnalytics } from "@chessmind/payments";
import { prisma } from "@chessmind/database";

const RevenueAnalyticsSchema = z.object({
  startDate: z.string().transform(str => new Date(str)),
  endDate: z.string().transform(str => new Date(str)),
  organizationId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { userId } = auth();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user has admin access
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: {
        organizations: {
          where: {
            role: { in: ["ADMIN", "SUPER_ADMIN"] }
          }
        }
      }
    });

    if (!user || user.organizations.length === 0) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const params = RevenueAnalyticsSchema.parse({
      startDate: searchParams.get("startDate") || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: searchParams.get("endDate") || new Date().toISOString(),
      organizationId: searchParams.get("organizationId") || undefined,
    });

    // If organizationId is specified, verify user has access
    if (params.organizationId) {
      const hasAccess = user.organizations.some(org => org.organizationId === params.organizationId);
      if (!hasAccess) {
        return NextResponse.json(
          { error: "Access denied to organization" },
          { status: 403 }
        );
      }
    }

    const metrics = await revenueAnalytics.getRevenueMetrics(params);

    return NextResponse.json(metrics);

  } catch (error) {
    console.error("Revenue analytics error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request parameters", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}