import Link from "next/link";
import { PackageX } from "lucide-react";

export default function ProductsNotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[var(--ink-subtle)]">
        <PackageX className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold text-[var(--ink)]">
        Product not found
      </h1>
      <p className="mt-1.5 text-sm text-[var(--ink-subtle)]">
        This product may have been removed or is currently unavailable.
      </p>
      <Link
        href="/products"
        className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
      >
        Browse All Products
      </Link>
    </div>
  );
}
