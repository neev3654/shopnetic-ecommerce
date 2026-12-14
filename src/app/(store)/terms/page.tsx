import type { Metadata } from "next";
import { Breadcrumbs, Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms & Return Policy",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Terms & Returns" }]} />
      <Card>
        <CardContent className="space-y-5 p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Terms &amp; Return Policy
          </h1>
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              1. Cash on Delivery (COD) Orders
            </h2>
            <p className="text-sm leading-6 text-[var(--ink-muted)]">
              All orders are fulfilled via Cash on Delivery. Prices, shipping fees, and free-shipping thresholds are calculated on the server from live catalog prices at checkout.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              2. Cancellations
            </h2>
            <p className="text-sm leading-6 text-[var(--ink-muted)]">
              Customers may cancel orders while in Pending or Confirmed status directly from their order page. Once shipped, orders cannot be cancelled.
            </p>
          </section>
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              3. 7-Day Returns
            </h2>
            <p className="text-sm leading-6 text-[var(--ink-muted)]">
              Delivered items are eligible for a return request within 7 days of the recorded delivery timestamp. Approved returns restore inventory and issue a ledger refund.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
