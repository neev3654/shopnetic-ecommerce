"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ErrorFallbackProps {
  title?: string;
  description?: string;
  reset: () => void;
  homeHref?: string;
  homeLabel?: string;
}

export function ErrorFallback({
  title = "Something went wrong",
  description = "We ran into an unexpected problem loading this page. Please try again.",
  reset,
  homeHref = "/",
  homeLabel = "Go Home",
}: ErrorFallbackProps) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[var(--danger)]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-semibold text-[var(--ink)]">{title}</h2>
      <p className="mt-2 text-sm text-[var(--ink-subtle)]">{description}</p>
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={reset} variant="primary" className="gap-2">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </Button>
        <Link
          href={homeHref}
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
