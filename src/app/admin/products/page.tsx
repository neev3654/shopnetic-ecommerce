import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { PackageSearch, Pencil, Plus, ShoppingBag } from "lucide-react";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminProductDeleteButton } from "@/components/admin/AdminProductDeleteButton";
import { AdminProductsToolbar } from "@/components/admin/AdminProductsToolbar";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
  StarRating,
} from "@/components/ui";
import {
  getCategoriesTree,
  listProducts,
} from "@/lib/services/product.service";
import { firstQueryParam, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin Products",
};

function buildAdminProductsHref(
  search: string | undefined,
  category: string | undefined,
  page: number
): string {
  const qs = new URLSearchParams();
  if (search?.trim()) qs.set("search", search.trim());
  if (category?.trim()) qs.set("category", category.trim());
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `/admin/products?${query}` : "/admin/products";
}

function AdminProductsFallback() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-10 w-36" />
      </div>
      <Skeleton className="h-20 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-96 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function AdminProductsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [guard, rawParams] = await Promise.all([
    guardAdminSection("/admin/products"),
    searchParams,
  ]);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  const search = firstQueryParam(rawParams.search)?.trim() || undefined;
  const category = firstQueryParam(rawParams.category)?.trim() || undefined;
  const rawPage = Number(firstQueryParam(rawParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [productsResult, categoriesTree] = await Promise.all([
    listProducts({
      search,
      category,
      page,
      limit: 15,
      includeInactive: true,
      sort: "newest",
    }),
    getCategoriesTree(true),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            Products Catalog
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Showing{" "}
            <strong className="text-[var(--ink)]">
              {productsResult.items.length}
            </strong>{" "}
            of{" "}
            <strong className="text-[var(--ink)]">
              {productsResult.total}
            </strong>{" "}
            products (including inactive).
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-cyan-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-cyan-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Product
        </Link>
      </div>

      <AdminProductsToolbar
        categoriesTree={categoriesTree}
        currentSearch={search}
        currentCategory={category}
      />

      {productsResult.items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
          title={
            search || category
              ? "No products match your search"
              : "No products in catalog"
          }
          description={
            search || category
              ? "Try clearing filters or searching for another keyword."
              : "Create your first product to make it available on the storefront."
          }
          actionLabel={search || category ? "Reset Filters" : "Add Product"}
          actionHref={
            search || category ? "/admin/products" : "/admin/products/new"
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-subtle)]">
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Rating</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {productsResult.items.map((product) => {
                    const thumb = product.images[0] ?? "";
                    return (
                      <tr
                        key={product._id}
                        className="transition-colors hover:bg-[var(--surface-muted)]/60"
                      >
                        <td className="px-4 py-3 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
                              {thumb ? (
                                <Image
                                  src={thumb}
                                  alt={product.name}
                                  fill
                                  unoptimized
                                  sizes="48px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
                                  <ShoppingBag
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 max-w-xs">
                              <Link
                                href={`/admin/products/${product._id}/edit`}
                                className="block truncate font-semibold text-[var(--ink)] hover:text-cyan-700"
                              >
                                {product.name}
                              </Link>
                              <p className="truncate text-xs text-[var(--ink-subtle)]">
                                {product.brand}
                                {product.variants.length > 0
                                  ? ` · ${product.variants.length} variant group${product.variants.length === 1 ? "" : "s"}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <p className="font-medium text-[var(--ink)]">
                            {product.category}
                          </p>
                          <p className="text-xs text-[var(--ink-subtle)]">
                            {product.subCategory}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle font-semibold text-[var(--ink)]">
                          {formatPrice(product.price)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <Badge
                            variant={
                              product.stock === 0
                                ? "danger"
                                : product.stock <= 5
                                  ? "warning"
                                  : "default"
                            }
                          >
                            {product.stock === 0
                              ? "Out of stock"
                              : product.stock <= 5
                                ? `Low: ${product.stock}`
                                : `${product.stock} in stock`}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <div className="flex items-center gap-1.5">
                            <StarRating value={product.rating} size="sm" />
                            <span className="text-xs text-[var(--ink-subtle)]">
                              ({product.numReviews})
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <Badge
                            variant={product.isActive ? "success" : "default"}
                          >
                            {product.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right align-middle">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/admin/products/${product._id}/edit`}
                              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Edit
                            </Link>
                            <AdminProductDeleteButton
                              productId={product._id}
                              productName={product.name}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Pagination
        page={productsResult.page}
        totalPages={productsResult.totalPages}
        buildHref={(targetPage) =>
          buildAdminProductsHref(search, category, targetPage)
        }
      />
    </div>
  );
}

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminProductsFallback />}>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
