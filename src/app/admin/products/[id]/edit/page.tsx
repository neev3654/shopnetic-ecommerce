import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { updateProductAction } from "@/actions/product.actions";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { ProductForm } from "@/components/admin/ProductForm";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import { Breadcrumbs, Skeleton } from "@/components/ui";
import { AppError, NotFoundError } from "@/lib/api-response";
import {
  getCategoriesTree,
  getProductById,
} from "@/lib/services/product.service";

export const metadata: Metadata = {
  title: "Edit Product",
};

function EditProductFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-96 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function EditProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const guard = await guardAdminSection(`/admin/products/${id}/edit`);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  let product;
  try {
    product = await getProductById(id, { includeInactive: true });
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      (error instanceof AppError &&
        (error.code === "INVALID_ID" || error.statusCode === 404))
    ) {
      notFound();
    }
    throw error;
  }

  const categoriesTree = await getCategoriesTree(true);
  const boundUpdateAction = updateProductAction.bind(null, product._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: product.name },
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
          Edit Product
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Update pricing, inventory, category assignment, or active visibility for{" "}
          <strong className="text-[var(--ink)]">{product.name}</strong>.
        </p>
      </div>

      <ProductForm
        mode="edit"
        initialProduct={product}
        categoriesTree={categoriesTree}
        submitAction={boundUpdateAction}
      />
    </div>
  );
}

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EditProductFallback />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}
