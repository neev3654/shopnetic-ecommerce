"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function ProductsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load products"
      description="There was a problem loading the product catalog. Please try again."
      reset={reset}
      homeHref="/"
      homeLabel="Back to Home"
    />
  );
}
