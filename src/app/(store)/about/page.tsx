import type { Metadata } from "next";
import { Breadcrumbs, Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "About Us",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
      <Card>
        <CardContent className="space-y-4 p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            About Shopnetic
          </h1>
          <p className="text-sm leading-6 text-[var(--ink-muted)] sm:text-base">
            Shopnetic is built around straightforward online shopping: honest product pricing, live inventory checks at checkout, Cash on Delivery convenience, and clear order tracking from confirmation through delivery.
          </p>
          <p className="text-sm leading-6 text-[var(--ink-muted)] sm:text-base">
            Every review on Shopnetic is tied to a delivered order so shoppers can rely on genuine customer feedback.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
