"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminProductsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load admin products"
      description="There was a problem loading the product catalog. Please try again."
      reset={reset}
      homeHref="/admin"
      homeLabel="Admin Dashboard"
    />
  );
}
