import { auth } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { BillingDashboard } from "./components/billing-dashboard";

export default async function BillingPage() {
  const { userId } = auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Billing & Subscription</h1>
        <p className="text-gray-600 mt-2">
          Manage your subscription, payment methods, and billing history.
        </p>
      </div>

      <BillingDashboard userId={userId} />
    </div>
  );
}