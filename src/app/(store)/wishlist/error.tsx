"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function WishlistError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load wishlist"
      description="We encountered an error loading your saved items. Please try again."
      reset={reset}
      homeHref="/products"
      homeLabel="Browse Products"
    />
  );
}
