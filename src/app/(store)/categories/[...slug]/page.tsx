import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  getCachedCategoriesTree,
  getCachedProductsList,
  normalizeCatalogSearchParams,
  resolveCategorySlug,
} from "@/lib/cache/catalog.cache";
import { cn, slugifyCategory } from "@/lib/utils";

export async function generateStaticParams(): Promise<Array<{ slug: string[] }>> {
  try {
    const tree = await getCachedCategoriesTree();
    const params: Array<{ slug: string[] }> = [];
    for (const cat of tree) {
      const catSlug = slugifyCategory(cat.category);
      params.push({ slug: [catSlug] });
      for (const sub of cat.subCategories) {
        params.push({ slug: [catSlug, slugifyCategory(sub.name)] });
      }
    }
    return params;
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tree = await getCachedCategoriesTree();
  const resolved = resolveCategorySlug(slug, tree);

  if (!resolved) {
    return { title: "Category Not Found" };
  }

  return {
    title: resolved.subCategory
      ? `${resolved.subCategory} — ${resolved.category}`
      : resolved.category,
    description: resolved.subCategory
      ? `Shop ${resolved.subCategory} in ${resolved.category} on Shopnetic.`
      : `Shop ${resolved.category} products on Shopnetic.`,
  };
}

function CategoryProductsFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-56" />
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}

async function CategoryProductsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, rawSearchParams, tree] = await Promise.all([
    params,
    searchParams,
    getCachedCategoriesTree(),
  ]);

  const resolved = resolveCategorySlug(slug, tree);
  if (!resolved) {
    notFound();
  }

  const catSlug = slugifyCategory(resolved.category);
  const basePath = resolved.subCategory
    ? `/categories/${catSlug}/${slugifyCategory(resolved.subCategory)}`
    : `/categories/${catSlug}`;

  const query = normalizeCatalogSearchParams(rawSearchParams, { limit: 12 });
  const scopedQuery = {
    search: query.search,
    page: query.page,
    limit: query.limit,
    sort: query.sort,
    category: resolved.category,
    ...(resolved.subCategory ? { subCategory: resolved.subCategory } : {}),
  };

  const result = await getCachedProductsList(scopedQuery);

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories" },
    ...(resolved.subCategory
      ? [
          { label: resolved.category, href: `/categories/${catSlug}` },
          { label: resolved.subCategory },
        ]
      : [{ label: resolved.category }]),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={breadcrumbItems} />

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          {resolved.subCategory
            ? `${resolved.category} — ${resolved.subCategory}`
            : resolved.category}
        </h1>
        <p className="text-sm text-[var(--ink-subtle)]">
          {result.total} active product{result.total === 1 ? "" : "s"} found in{" "}
          {resolved.subCategory ?? resolved.category}.
        </p>
      </div>

      {/* Subcategory navigation pills */}
      {resolved.categoryNode.subCategories.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/categories/${catSlug}`}
            className={cn(
              "inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              !resolved.subCategory
                ? "border-[var(--primary)] bg-indigo-50 text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
            )}
          >
            All {resolved.category} ({resolved.categoryNode.totalCount})
          </Link>
          {resolved.categoryNode.subCategories.map((sub) => {
            const active = resolved.subCategory === sub.name;
            return (
              <Link
                key={sub.name}
                href={`/categories/${catSlug}/${slugifyCategory(sub.name)}`}
                className={cn(
                  "inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-[var(--primary)] bg-indigo-50 text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
                )}
              >
                {sub.name} ({sub.count})
              </Link>
            );
          })}
        </div>
      ) : null}

      <CatalogToolbar
        basePath={basePath}
        total={result.total}
        page={result.page}
        limit={query.limit}
        currentSort={query.sort}
        currentSearch={query.search ?? ""}
        showFilterChips={false}
      />

      {result.items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-10 w-10" aria-hidden="true" />}
          title="No products in this category view"
          description="Try clearing the search term or exploring another category."
          actionLabel="View All Products"
          actionHref="/products"
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {result.items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(targetPage) =>
              buildCatalogPageHref(
                basePath,
                { search: query.search, sort: query.sort },
                targetPage
              )
            }
          />
        </>
      )}
    </div>
  );
}

export default function CategorySlugPage({
  params,
  searchParams,
}: PageProps<"/categories/[...slug]">) {
  return (
    <Suspense fallback={<CategoryProductsFallback />}>
      <CategoryProductsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
