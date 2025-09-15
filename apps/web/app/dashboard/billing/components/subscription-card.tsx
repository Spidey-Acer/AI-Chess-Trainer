"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@chessmind/ui";
import { Badge } from "@chessmind/ui";
import { Button } from "@chessmind/ui";
import { Crown, Calendar, AlertTriangle, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import type { BillingInfo } from "@chessmind/payments";

interface SubscriptionCardProps {
  billingInfo: BillingInfo;
  onRefresh: () => void;
}

export function SubscriptionCard({ billingInfo, onRefresh }: SubscriptionCardProps) {
  const [cancelling, setCancelling] = useState(false);
  const [reactivating, setReactivating] = useState(false);

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You'll still have access until the end of your billing period.")) {
      return;
    }

    try {
      setCancelling(true);
      const response = await fetch("/api/payments/cancel-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          immediately: false,
          reason: "User requested cancellation",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to cancel subscription");
      }

      onRefresh();
    } catch (error) {
      console.error("Error cancelling subscription:", error);
      alert("Failed to cancel subscription. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const handleReactivateSubscription = async () => {
    try {
      setReactivating(true);
      const response = await fetch("/api/payments/reactivate-subscription", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to reactivate subscription");
      }

      onRefresh();
    } catch (error) {
      console.error("Error reactivating subscription:", error);
      alert("Failed to reactivate subscription. Please try again.");
    } finally {
      setReactivating(false);
    }
  };

  const getStatusBadge = () => {
    switch (billingInfo.status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Active</Badge>;
      case "trialing":
        return <Badge className="bg-blue-100 text-blue-800">Trial</Badge>;
      case "past_due":
        return <Badge className="bg-yellow-100 text-yellow-800">Past Due</Badge>;
      case "canceled":
        return <Badge className="bg-red-100 text-red-800">Canceled</Badge>;
      case "unpaid":
        return <Badge className="bg-red-100 text-red-800">Unpaid</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">Inactive</Badge>;
    }
  };

  const getPlanBadge = () => {
    const colors = {
      FREE: "bg-gray-100 text-gray-800",
      STUDENT: "bg-blue-100 text-blue-800",
      PREMIUM: "bg-purple-100 text-purple-800",
      PRO: "bg-indigo-100 text-indigo-800",
      COACH: "bg-orange-100 text-orange-800",
      ENTERPRISE: "bg-gradient-to-r from-purple-600 to-blue-600 text-white",
    };

    return (
      <Badge className={colors[billingInfo.currentPlan]}>
        {billingInfo.currentPlan === "ENTERPRISE" && <Crown className="w-3 h-3 mr-1" />}
        {billingInfo.currentPlan}
      </Badge>
    );
  };

  const isTrialing = billingInfo.status === "trialing" && billingInfo.trialEnd;
  const isCancelled = billingInfo.cancelAtPeriodEnd;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            Current Subscription
          </span>
          {getStatusBadge()}
        </CardTitle>
        <CardDescription>
          Your current plan and billing information.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Plan Information */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Plan</p>
            <div className="flex items-center gap-2 mt-1">
              {getPlanBadge()}
            </div>
          </div>
          {billingInfo.currentPlan !== "FREE" && (
            <div className="text-right">
              <p className="font-medium text-2xl">
                ${getPlanPrice(billingInfo.currentPlan)}/mo
              </p>
              <p className="text-sm text-gray-500">Billed monthly</p>
            </div>
          )}
        </div>

        {/* Trial Information */}
        {isTrialing && (
          <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            <div>
              <p className="font-medium text-blue-900">Free Trial Active</p>
              <p className="text-sm text-blue-700">
                Trial ends on {format(billingInfo.trialEnd!, "MMMM d, yyyy")}
              </p>
            </div>
          </div>
        )}

        {/* Cancellation Notice */}
        {isCancelled && (
          <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            <div className="flex-1">
              <p className="font-medium text-orange-900">Subscription Cancelled</p>
              <p className="text-sm text-orange-700">
                Access continues until {format(billingInfo.currentPeriodEnd, "MMMM d, yyyy")}
              </p>
            </div>
          </div>
        )}

        {/* Billing Period */}
        {billingInfo.subscriptionId && (
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium">
                Current billing period
              </p>
              <p className="text-sm text-gray-600">
                {format(billingInfo.currentPeriodStart, "MMM d")} - {format(billingInfo.currentPeriodEnd, "MMM d, yyyy")}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t">
          {billingInfo.currentPlan === "FREE" ? (
            <Button className="flex-1">
              Upgrade Plan
            </Button>
          ) : (
            <>
              {isCancelled ? (
                <Button
                  onClick={handleReactivateSubscription}
                  disabled={reactivating}
                  className="flex-1"
                >
                  {reactivating ? "Reactivating..." : "Reactivate Subscription"}
                </Button>
              ) : (
                <>
                  <Button variant="outline" className="flex-1">
                    Change Plan
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleCancelSubscription}
                    disabled={cancelling}
                    className="text-red-600 hover:text-red-700"
                  >
                    {cancelling ? "Cancelling..." : "Cancel"}
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function getPlanPrice(plan: string): string {
  const prices = {
    STUDENT: "4.99",
    PREMIUM: "14.99",
    PRO: "29.99",
    COACH: "49.99",
    ENTERPRISE: "Custom",
  };
  return prices[plan as keyof typeof prices] || "0";
}