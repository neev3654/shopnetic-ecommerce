"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminOrderDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load order details"
      description="We ran into a problem fetching this order. Please retry or return to the orders queue."
      reset={reset}
      homeHref="/admin/orders"
      homeLabel="Back to Orders"
    />
  );
}
