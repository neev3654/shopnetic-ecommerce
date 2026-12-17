import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, PackageSearch } from "lucide-react";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import { AdminOrdersToolbar } from "@/components/admin/AdminOrdersToolbar";
import {
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/order-status";
import { getOrdersForAdmin } from "@/lib/services/order.service";
import { getOrderStats } from "@/lib/services/stats.service";
import { cn, firstQueryParam, formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin Orders",
};

type AdminOrderTab = "all" | OrderStatus;

const VALID_STATUSES = new Set<OrderStatus>(ORDER_STATUSES);

const ADMIN_ORDER_TABS: ReadonlyArray<{
  key: AdminOrderTab;
  label: string;
}> = [
  { key: "all", label: "All" },
  { key: "PENDING", label: ORDER_STATUS_LABELS.PENDING },
  { key: "CONFIRMED", label: ORDER_STATUS_LABELS.CONFIRMED },
  { key: "SHIPPED", label: ORDER_STATUS_LABELS.SHIPPED },
  { key: "DELIVERED", label: ORDER_STATUS_LABELS.DELIVERED },
  { key: "CANCELLED", label: ORDER_STATUS_LABELS.CANCELLED },
  { key: "REJECTED", label: ORDER_STATUS_LABELS.REJECTED },
  { key: "RETURN_REQUESTED", label: ORDER_STATUS_LABELS.RETURN_REQUESTED },
  { key: "RETURNED", label: ORDER_STATUS_LABELS.RETURNED },
  { key: "RETURN_REJECTED", label: ORDER_STATUS_LABELS.RETURN_REJECTED },
];

function buildAdminOrdersHref(
  tab: AdminOrderTab,
  search: string | undefined,
  page: number
): string {
  const qs = new URLSearchParams();
  if (tab === "all") {
    qs.set("status", "all");
  } else if (tab !== "PENDING") {
    qs.set("status", tab);
  }
  if (search?.trim()) {
    qs.set("search", search.trim());
  }
  if (page > 1) {
    qs.set("page", String(page));
  }
  const query = qs.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}

function AdminOrdersFallback() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function AdminOrdersContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [guard, rawParams] = await Promise.all([
    guardAdminSection("/admin/orders"),
    searchParams,
  ]);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  const rawStatus = firstQueryParam(rawParams.status);
  let activeTab: AdminOrderTab = "PENDING";
  if (rawStatus?.toLowerCase() === "all") {
    activeTab = "all";
  } else if (rawStatus && VALID_STATUSES.has(rawStatus as OrderStatus)) {
    activeTab = rawStatus as OrderStatus;
  }

  const rawSearch = firstQueryParam(rawParams.search)?.trim() || undefined;
  const rawPage = Number(firstQueryParam(rawParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [ordersResult, stats] = await Promise.all([
    getOrdersForAdmin({
      status: activeTab === "all" ? undefined : activeTab,
      search: rawSearch,
      page,
      limit: 15,
    }),
    getOrderStats(),
  ]);

  const tabCounts: Partial<Record<AdminOrderTab, number>> = {
    all: stats.total,
    PENDING: stats.pending,
    DELIVERED: stats.delivered,
    RETURN_REQUESTED: stats.returnRequested,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
            Orders Management
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            Defaults to Pending queue so new COD orders are reviewed first.
          </p>
        </div>

        <p className="text-sm text-[var(--ink-subtle)]">
          Showing{" "}
          <strong className="text-[var(--ink)]">
            {ordersResult.items.length}
          </strong>{" "}
          of{" "}
          <strong className="text-[var(--ink)]">{ordersResult.total}</strong>{" "}
          matching orders
        </p>
      </div>

      <AdminOrdersToolbar currentSearch={rawSearch} activeTab={activeTab} />

      <div
        role="navigation"
        aria-label="Filter orders by status"
        className="flex flex-wrap gap-2"
      >
        {ADMIN_ORDER_TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          const count = tabCounts[tab.key];

          return (
            <Link
              key={tab.key}
              href={buildAdminOrdersHref(tab.key, rawSearch, 1)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "border-cyan-700 bg-cyan-700 text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              )}
            >
              <span>{tab.label}</span>
              {typeof count === "number" ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[var(--surface-subtle)] text-[var(--ink)]"
                  )}
                >
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {ordersResult.items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
          title={
            rawSearch
              ? "No matching orders found"
              : activeTab === "all"
                ? "No orders yet"
                : `No ${ORDER_STATUS_LABELS[activeTab].toLowerCase()} orders`
          }
          description={
            rawSearch
              ? `No orders matched "${rawSearch}" in this status view.`
              : "Switch tabs above or check back once customers place new orders."
          }
          actionLabel={
            rawSearch || activeTab !== "all" ? "View All Orders" : undefined
          }
          actionHref={
            rawSearch || activeTab !== "all"
              ? "/admin/orders?status=all"
              : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-subtle)]">
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Items</th>
                    <th className="px-4 py-3 font-medium">Total (COD)</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {ordersResult.items.map((order) => {
                    const customerName =
                      typeof order.user === "object" && order.user !== null
                        ? order.user.name
                        : order.shippingAddress.fullName;
                    const customerEmail =
                      typeof order.user === "object" && order.user !== null
                        ? order.user.email
                        : "";
                    const itemsCount = order.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );

                    return (
                      <tr
                        key={order._id}
                        className="transition-colors hover:bg-[var(--surface-muted)]/60"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="font-mono text-xs font-semibold text-cyan-700 hover:underline sm:text-sm"
                          >
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="font-medium text-[var(--ink)]">
                            {customerName}
                          </p>
                          {customerEmail ? (
                            <p className="text-xs text-[var(--ink-subtle)]">
                              {customerEmail}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-[var(--ink-muted)]">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle text-[var(--ink-muted)]">
                          {itemsCount}{" "}
                          {itemsCount === 1 ? "item" : "items"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle font-semibold text-[var(--ink)]">
                          {formatPrice(order.total)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-cyan-500/60 hover:text-cyan-700"
                          >
                            Manage
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Pagination
        page={ordersResult.page}
        totalPages={ordersResult.totalPages}
        buildHref={(targetPage) =>
          buildAdminOrdersHref(activeTab, rawSearch, targetPage)
        }
      />
    </div>
  );
}

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminOrdersFallback />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
