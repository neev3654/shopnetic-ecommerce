import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Breadcrumbs, Card, CardContent, EmptyState } from "@/components/ui";
import { getCachedCategoriesTree } from "@/lib/cache/catalog.cache";
import { slugifyCategory } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse Shopnetic categories and curated product collections.",
};

export default async function CategoriesPage() {
  const tree = await getCachedCategoriesTree();

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          Browse by Category
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Explore every active product category and subcategory across Shopnetic.
        </p>
      </div>

      {tree.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-10 w-10" aria-hidden="true" />}
          title="No categories available"
          description="Check back soon as new catalog items are added."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tree.map((node) => {
            const catSlug = slugifyCategory(node.category);
            return (
              <Card key={node.category} className="flex flex-col justify-between">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--ink)]">
                        <Link
                          href={`/categories/${catSlug}`}
                          prefetch={true}
                          className="hover:text-[var(--primary)] transition-colors"
                        >
                          {node.category}
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                        {node.totalCount} active product
                        {node.totalCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Link
                      href={`/categories/${catSlug}`}
                      prefetch={true}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
                    >
                      Explore
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {node.subCategories.length > 0 ? (
                    <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                      {node.subCategories.map((sub) => (
                        <Link
                          key={sub.name}
                          href={`/categories/${catSlug}/${slugifyCategory(sub.name)}`}
                          prefetch={true}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors"
                        >
                          <span>{sub.name}</span>
                          <span className="text-[11px] text-[var(--ink-subtle)]">
                            ({sub.count})
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
