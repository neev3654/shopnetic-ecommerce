import Link from "next/link";
import { ShieldQuestion } from "lucide-react";

export default function AdminNotFound() {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[var(--ink-subtle)]">
        <ShieldQuestion className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold text-[var(--ink)]">
        Admin resource not found
      </h1>
      <p className="mt-1.5 text-sm text-[var(--ink-subtle)]">
        The requested product, order, or admin page does not exist.
      </p>
      <Link
        href="/admin"
        className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-md)] bg-cyan-700 px-4 text-sm font-medium text-white hover:bg-cyan-800"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
