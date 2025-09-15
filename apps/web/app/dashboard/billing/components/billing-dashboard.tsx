"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@chessmind/ui";
import { Badge } from "@chessmind/ui";
import { Button } from "@chessmind/ui";
import { CreditCard, Download, ExternalLink, AlertCircle } from "lucide-react";
import { SubscriptionCard } from "./subscription-card";
import { PaymentMethodsCard } from "./payment-methods-card";
import { InvoiceHistoryCard } from "./invoice-history-card";
import { UsageCard } from "./usage-card";
import type { BillingInfo } from "@chessmind/payments";

interface BillingDashboardProps {
  userId: string;
}

export function BillingDashboard({ userId }: BillingDashboardProps) {
  const [billingInfo, setBillingInfo] = useState<BillingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBillingInfo();
  }, []);

  const fetchBillingInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/payments/billing-info");

      if (!response.ok) {
        throw new Error("Failed to fetch billing information");
      }

      const data = await response.json();
      setBillingInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await fetch("/api/payments/billing-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnUrl: window.location.href,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create billing portal session");
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (err) {
      console.error("Error opening billing portal:", err);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <p>Error loading billing information: {error}</p>
          </div>
          <Button onClick={fetchBillingInfo} className="mt-4">
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!billingInfo) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-gray-600">No billing information found.</p>
            <p className="text-sm text-gray-500 mt-1">
              You may need to set up a subscription first.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      {/* Current Subscription */}
      <SubscriptionCard
        billingInfo={billingInfo}
        onRefresh={fetchBillingInfo}
      />

      {/* Usage & Limits */}
      <UsageCard currentPlan={billingInfo.currentPlan} />

      {/* Payment Methods */}
      <PaymentMethodsCard
        paymentMethods={billingInfo.paymentMethods}
        defaultPaymentMethod={billingInfo.defaultPaymentMethod}
        onRefresh={fetchBillingInfo}
      />

      {/* Invoice History */}
      <InvoiceHistoryCard />

      {/* Billing Portal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            Manage Billing
          </CardTitle>
          <CardDescription>
            Access the full billing portal to manage all aspects of your subscription.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleManageBilling} className="w-full sm:w-auto">
            Open Billing Portal
          </Button>
          <p className="text-sm text-gray-500 mt-2">
            This will redirect you to Stripe&apos;s secure billing portal where you can
            update payment methods, download invoices, and manage your subscription.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}