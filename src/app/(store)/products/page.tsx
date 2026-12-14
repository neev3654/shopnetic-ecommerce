import { Suspense } from "react";
import { Breadcrumbs, Card, CardContent, Skeleton } from "@/components/ui";

async function ProductsPlaceholderContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const activeEntries = Object.entries(params).filter(
    ([, val]) => typeof val === "string" && val.length > 0
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          ...(typeof params.category === "string"
            ? [{ label: params.category }]
            : []),
        ]}
      />
      <Card>
        <CardContent className="space-y-3 p-6">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            Product Catalog
          </h1>
          <p className="text-sm text-[var(--ink-subtle)]">
            Filter sidebar and URL search parameter wiring are active. The full product grid and detail views will render here in the storefront catalog phase.
          </p>
          {activeEntries.length > 0 ? (
            <div className="rounded-[var(--radius-md)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--ink-muted)]">
              Active URL filters:{" "}
              {activeEntries.map(([k, v]) => `${k}=${String(v)}`).join(" · ")}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: PageProps<"/products">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <ProductsPlaceholderContent searchParams={searchParams} />
    </Suspense>
  );
}
