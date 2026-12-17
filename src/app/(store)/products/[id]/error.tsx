"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function ProductDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load product"
      description="We ran into a temporary issue loading this product's details. Please try again."
      reset={reset}
      homeHref="/products"
      homeLabel="Browse Products"
    />
  );
}
