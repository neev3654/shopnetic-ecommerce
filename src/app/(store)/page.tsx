import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import {
  getCachedCategoriesTree,
  getCachedFeaturedProducts,
  getCachedNewArrivals,
} from "@/lib/cache/catalog.cache";
import { slugifyCategory } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shopnetic — Modern Everyday Storefront",
  description:
    "Explore curated electronics, fashion, footwear, and home goods backed by real-time stock checks, verified buyer reviews, and Cash on Delivery.",
  openGraph: {
    title: "Shopnetic — Modern Everyday Storefront",
    description:
      "Explore curated electronics, fashion, footwear, and home goods with Cash on Delivery and 7-day returns.",
  },
};

export default async function HomePage() {
  const [featuredProducts, newArrivals, categoriesTree] = await Promise.all([
    getCachedFeaturedProducts(4),
    getCachedNewArrivals(4),
    getCachedCategoriesTree(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--surface)] via-[var(--surface)] to-indigo-50/70 px-6 py-12 shadow-[var(--shadow-card)] sm:px-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[var(--primary)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Shopnetic Storefront
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-5xl">
              Everyday essentials, delivered with Cash on Delivery.
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
              Explore curated electronics, apparel, footwear, and home goods backed by
              live inventory checks, verified buyer reviews, and 7-day returns.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
              >
                Browse Catalog
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                Explore Categories
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-4 lg:grid-cols-1">
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-sm">
              <Truck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-[var(--ink)]">
                Cash on Delivery
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                Pay securely at your doorstep with server-verified order totals.
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-sm">
              <RefreshCw className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-[var(--ink)]">
                7-Day Returns
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                Request returns directly from delivered order details within 7 days.
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]/90 p-4 shadow-sm">
              <ShieldCheck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-semibold text-[var(--ink)]">
                Verified Buyer Reviews
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                Only customers who received an item can submit a product review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      {categoriesTree.length > 0 ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                Shop by Category
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-subtle)]">
                Jump directly into popular product collections.
              </p>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              All categories
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categoriesTree.map((cat) => {
              const catSlug = slugifyCategory(cat.category);
              return (
                <Link
                  key={cat.category}
                  href={`/categories/${catSlug}`}
                  prefetch={true}
                  className="group flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-all hover:border-[var(--primary)] hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-indigo-50 text-[var(--primary)]">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-[var(--ink-subtle)]">
                      {cat.totalCount} {cat.totalCount === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <div className="mt-4">
                    <h3 className="font-semibold text-[var(--ink)] group-hover:text-[var(--primary)] transition-colors">
                      {cat.category}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--ink-subtle)] line-clamp-1">
                      {cat.subCategories.map((s) => s.name).join(" · ")}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Featured Products */}
      {featuredProducts.length > 0 ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                Featured Products
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-subtle)]">
                Top-rated picks currently in stock.
              </p>
            </div>
            <Link
              href="/products?sort=rating"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              View top rated
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <ProductCard
                key={product._id}
                product={product}
                priorityImage={idx === 0}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* New Arrivals */}
      {newArrivals.length > 0 ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                New Arrivals
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-subtle)]">
                Latest additions across the Shopnetic catalog.
              </p>
            </div>
            <Link
              href="/products?sort=newest"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              Browse all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
