"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Admin panel error"
      description="Could not load admin dashboard data. Please try again."
      reset={reset}
      homeHref="/admin"
      homeLabel="Admin Dashboard"
    />
  );
}
