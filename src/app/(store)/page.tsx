import Link from "next/link";
import { ArrowRight, ShieldCheck, Truck, RefreshCw } from "lucide-react";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 shadow-[var(--shadow-card)] sm:px-12">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[var(--primary)]">
            Welcome to Shopnetic
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-5xl">
            Everyday essentials, delivered with Cash on Delivery.
          </h1>
          <p className="mt-4 text-base text-[var(--ink-muted)] sm:text-lg">
            Discover curated electronics, apparel, footwear, and home goods backed by real-time stock, verified buyer reviews, and 7-day returns.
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
              href="/about"
              className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-6 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <Truck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            Cash on Delivery
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Pay securely at your doorstep with transparent server-verified totals.
          </p>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <RefreshCw className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            7-Day Returns
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Request returns right from your order details within 7 days of delivery.
          </p>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
          <ShieldCheck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-[var(--ink)]">
            Verified Reviews
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Only customers who received the product can leave verified ratings.
          </p>
        </div>
      </section>
    </div>
  );
}
