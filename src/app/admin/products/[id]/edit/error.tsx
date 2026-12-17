"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminEditProductError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load product editor"
      description="We ran into an error loading this product for editing."
      reset={reset}
      homeHref="/admin/products"
      homeLabel="Back to Products"
    />
  );
}
