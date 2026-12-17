"use client";

import { ErrorFallback } from "@/components/ui/ErrorFallback";

export default function AdminUsersError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      title="Could not load users directory"
      description="There was a problem loading registered accounts. Please retry."
      reset={reset}
      homeHref="/admin"
      homeLabel="Admin Dashboard"
    />
  );
}
