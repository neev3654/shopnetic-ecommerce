import { Suspense } from "react";
import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { CatalogToolbar } from "@/components/store/CatalogToolbar";
import { ProductCard } from "@/components/store/ProductCard";
import {
  Breadcrumbs,
  EmptyState,
  Pagination,
  ProductCardSkeleton,
  Skeleton,
} from "@/components/ui";
import {
  buildCatalogPageHref,
  getCachedProductsList,
  normalizeCatalogSearchParams,
} from "@/lib/cache/catalog.cache";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse Shopnetic electronics, fashion, footwear, accessories, and home essentials.",
};

function CatalogResultsFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}

async function CatalogResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const query = normalizeCatalogSearchParams(rawParams, { limit: 12 });
  const result = await getCachedProductsList(query);

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    ...(query.category ? [{ label: query.category }] : []),
    ...(query.subCategory ? [{ label: query.subCategory }] : []),
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={breadcrumbItems} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          {query.subCategory
            ? `${query.category} — ${query.subCategory}`
            : query.category
              ? query.category
              : "All Products"}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Server-filtered catalog cached every 60 seconds with real-time stock status.
        </p>
      </div>

      <CatalogToolbar
        basePath="/products"
        total={result.total}
        page={result.page}
        limit={query.limit}
        currentSort={query.sort}
        currentSearch={query.search ?? ""}
      />

      {result.items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-10 w-10" aria-hidden="true" />}
          title="No products match your filters"
          description="Try clearing a filter, adjusting your price range, or searching with a broader term."
          actionLabel="Reset All Filters"
          actionHref="/products"
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((product, idx) => (
              <ProductCard
                key={product._id}
                product={product}
                priorityImage={idx === 0}
              />
            ))}
          </div>

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(targetPage) =>
              buildCatalogPageHref("/products", query, targetPage)
            }
          />
        </>
      )}
    </div>
  );
}

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Suspense fallback={<CatalogResultsFallback />}>
      <CatalogResults searchParams={searchParams} />
    </Suspense>
  );
}
