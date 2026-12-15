import Link from "next/link";
import { FolderSearch } from "lucide-react";

export default function CategoryNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-[var(--shadow-card)]">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[var(--ink-subtle)]">
          <FolderSearch className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold text-[var(--ink)]">
          Category not found
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-subtle)]">
          This category or subcategory does not exist or has no active products.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/categories"
            className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
          >
            Browse Categories
          </Link>
          <Link
            href="/products"
            className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            All Products
          </Link>
        </div>
      </div>
    </div>
  );
}
