import Link from "next/link";
import { SearchX } from "lucide-react";

export default function RootNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-[var(--primary)]">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
        404 · Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold text-[var(--ink)]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[var(--ink-subtle)]">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
        >
          Back to Home
        </Link>
        <Link
          href="/products"
          className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          Browse Products
        </Link>
      </div>
    </div>
  );
}
