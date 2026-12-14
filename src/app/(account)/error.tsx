"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AccountError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Account section error"
      description="Could not load your account data. Please try again."
      reset={reset}
      homeHref="/"
      homeLabel="Back to Home"
    />
  );
}
