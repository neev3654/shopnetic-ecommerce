import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { createProductAction } from "@/actions/product.actions";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { ProductForm } from "@/components/admin/ProductForm";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import { Breadcrumbs, Skeleton } from "@/components/ui";
import { getCategoriesTree } from "@/lib/services/product.service";

export const metadata: Metadata = {
  title: "Add Product",
};

function NewProductFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-96 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function NewProductContent() {
  await connection();
  const guard = await guardAdminSection("/admin/products/new");
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  const categoriesTree = await getCategoriesTree(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: "New Product" },
          ]}
        />
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Products
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
          Add New Product
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Create a storefront catalog item with optional variants and stock tracking.
        </p>
      </div>

      <ProductForm
        mode="create"
        categoriesTree={categoriesTree}
        submitAction={createProductAction}
      />
    </div>
  );
}

export default function AdminNewProductPage() {
  return (
    <Suspense fallback={<NewProductFallback />}>
      <NewProductContent />
    </Suspense>
  );
}
