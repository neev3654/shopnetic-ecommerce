"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminOrdersError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load admin orders"
      description="There was a problem loading the orders queue. Please try again."
      reset={reset}
      homeHref="/admin"
      homeLabel="Admin Dashboard"
    />
  );
}
