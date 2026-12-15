"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function CategoriesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <ErrorFallback
        title="Could not load category"
        description="Something went wrong while fetching category products. Please try again."
        reset={reset}
        homeHref="/categories"
        homeLabel="All Categories"
      />
    </div>
  );
}
