import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Package } from "lucide-react";
import {
  Breadcrumbs,
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { requireUser } from "@/lib/auth-helpers";
import {
  getOrdersForUser,
  type UserOrderStatusFilter,
} from "@/lib/services/order.service";
import { cn, firstQueryParam, formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My Orders",
};

const ORDER_TABS: ReadonlyArray<{
  key: UserOrderStatusFilter;
  label: string;
}> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "returns", label: "Returns" },
];

const VALID_FILTERS = new Set<UserOrderStatusFilter>([
  "all",
  "active",
  "delivered",
  "cancelled",
  "returns",
]);

function OrdersListFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

function buildOrdersHref(
  status: UserOrderStatusFilter,
  page: number
): string {
  const qs = new URLSearchParams();
  if (status !== "all") qs.set("status", status);
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `/orders?${query}` : "/orders";
}

async function OrdersListContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [user, rawParams] = await Promise.all([requireUser(), searchParams]);

  const rawStatus = firstQueryParam(rawParams.status) as
    | UserOrderStatusFilter
    | undefined;
  const statusFilter: UserOrderStatusFilter =
    rawStatus && VALID_FILTERS.has(rawStatus) ? rawStatus : "all";

  const rawPage = Number(firstQueryParam(rawParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const result = await getOrdersForUser(user.id, {
    statusFilter,
    page,
    limit: 10,
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "My Orders" }]} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          My Orders
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Track active deliveries, cancel eligible orders, or request a 7-day return.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <nav aria-label="Order status filters" className="flex flex-wrap gap-2">
        {ORDER_TABS.map((tab) => {
          const active = tab.key === statusFilter;
          return (
            <Link
              key={tab.key}
              href={buildOrdersHref(tab.key, 1)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-[var(--primary)] bg-indigo-50 text-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {result.items.length === 0 ? (
        <EmptyState
          icon={<Package className="h-10 w-10" aria-hidden="true" />}
          title={
            statusFilter === "all"
              ? "You have no orders yet"
              : `No ${statusFilter} orders found`
          }
          description={
            statusFilter === "all"
              ? "Once you complete checkout, your orders and tracking timeline will appear here."
              : "Try switching to another status tab or browse our catalog."
          }
          actionLabel={statusFilter === "all" ? "Browse Products" : "View All Orders"}
          actionHref={statusFilter === "all" ? "/products" : "/orders"}
        />
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((order) => {
              const itemCount = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              return (
                <Card
                  key={order._id}
                  className="transition-shadow hover:shadow-md"
                >
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/orders/${order._id}`}
                          className="font-mono text-sm font-bold text-[var(--ink)] hover:text-[var(--primary)] transition-colors"
                        >
                          {order.orderNumber}
                        </Link>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-xs text-[var(--ink-subtle)]">
                        Placed {formatDateTime(order.createdAt)} · {itemCount} item
                        {itemCount === 1 ? "" : "s"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-[var(--ink-subtle)]">Total</p>
                        <p className="text-base font-bold text-[var(--ink)]">
                          {formatPrice(order.total)}
                        </p>
                      </div>

                      <Link
                        href={`/orders/${order._id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            buildHref={(targetPage) =>
              buildOrdersHref(statusFilter, targetPage)
            }
          />
        </>
      )}
    </div>
  );
}

export default function MyOrdersPage({
  searchParams,
}: PageProps<"/orders">) {
  return (
    <Suspense fallback={<OrdersListFallback />}>
      <OrdersListContent searchParams={searchParams} />
    </Suspense>
  );
}
