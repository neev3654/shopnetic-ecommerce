import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  CheckoutFormClient,
  CheckoutSkeleton,
} from "@/components/orders/CheckoutFormClient";
import { requireUser } from "@/lib/auth-helpers";
import { getServerShippingConfig } from "@/lib/shipping";

export const metadata: Metadata = {
  title: "Checkout",
};

async function CheckoutContent() {
  await connection();
  const [user, shippingConfig] = await Promise.all([
    requireUser(),
    Promise.resolve(getServerShippingConfig()),
  ]);

  return (
    <CheckoutFormClient
      defaultFullName={user.name ?? ""}
      shippingConfig={shippingConfig}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutContent />
    </Suspense>
  );
}
