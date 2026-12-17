"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function CartError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load shopping cart"
      description="Something went wrong while loading your cart. Please retry."
      reset={reset}
      homeHref="/products"
      homeLabel="Browse Products"
    />
  );
}
