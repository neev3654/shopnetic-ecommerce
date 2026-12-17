"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminReviewsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load reviews moderation"
      description="There was a problem loading customer reviews. Please try again."
      reset={reset}
      homeHref="/admin"
      homeLabel="Admin Dashboard"
    />
  );
}
