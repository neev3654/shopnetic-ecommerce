import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RefreshCw, Truck } from "lucide-react";
import { Breadcrumbs, Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how Shopnetic delivers everyday essentials with Cash on Delivery and server-verified pricing.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />

      <Card>
        <CardContent className="space-y-5 p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            About Shopnetic
          </h1>
          <p className="text-sm leading-6 text-[var(--ink-muted)] sm:text-base">
            Shopnetic is built around straightforward online shopping: honest product
            pricing, live inventory checks at checkout, Cash on Delivery convenience,
            and transparent order tracking from confirmation through delivery.
          </p>
          <p className="text-sm leading-6 text-[var(--ink-muted)] sm:text-base">
            Every review on Shopnetic is tied to a delivered order so shoppers can
            rely on genuine customer feedback, and eligible delivered orders qualify
            for a 7-day return request right from your order history.
          </p>

          <div className="grid gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Truck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Cash on Delivery
              </h2>
              <p className="text-xs leading-5 text-[var(--ink-subtle)]">
                Pay when your order arrives with server-verified subtotals and fees.
              </p>
            </div>
            <div className="space-y-1.5">
              <RefreshCw className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                7-Day Return Window
              </h2>
              <p className="text-xs leading-5 text-[var(--ink-subtle)]">
                Submit return requests cleanly within 7 days of order delivery.
              </p>
            </div>
            <div className="space-y-1.5">
              <CheckCircle2 className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Verified Buyer Reviews
              </h2>
              <p className="text-xs leading-5 text-[var(--ink-subtle)]">
                Ratings come exclusively from customers who received the product.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/products"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
            >
              Browse Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
