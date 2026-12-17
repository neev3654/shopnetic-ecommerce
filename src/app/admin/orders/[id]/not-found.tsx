import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function AdminOrderNotFound() {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[var(--ink-subtle)]">
        <FileQuestion className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold text-[var(--ink)]">Order not found</h1>
      <p className="mt-1.5 text-sm text-[var(--ink-subtle)]">
        No order matched that ID, or the order ID format is invalid.
      </p>
      <Link
        href="/admin/orders"
        className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-md)] bg-cyan-700 px-4 text-sm font-medium text-white hover:bg-cyan-800"
      >
        Back to Orders Queue
      </Link>
    </div>
  );
}
