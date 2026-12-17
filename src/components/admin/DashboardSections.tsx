import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import { RevenueChartSvg } from "@/components/admin/RevenueChartSvg";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { getAppTimeZone } from "@/lib/date-ranges";
import {
  getCounts,
  getLowStock,
  getOrderStats,
  getRecentOrders,
  getRevenueStats,
  getTopSellingProducts,
} from "@/lib/services/stats.service";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";

export function OrderStatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Skeleton key={idx} className="h-28 rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

export function RevenueStatsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 rounded-[var(--radius-lg)]" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-[var(--radius-lg)]" />
    </div>
  );
}

export function CountsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-24 rounded-[var(--radius-lg)]" />
      <Skeleton className="h-24 rounded-[var(--radius-lg)]" />
    </div>
  );
}

export function TableSectionSkeleton() {
  return <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />;
}

export async function OrderStatsSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const stats = await getOrderStats();

  const cards = [
    {
      label: "Total Orders",
      value: stats.total,
      hint: "All order statuses",
      href: "/admin/orders?status=all",
      icon: ShoppingBag,
      accent: "text-slate-700 bg-slate-100",
      highlight: false,
    },
    {
      label: "Pending",
      value: stats.pending,
      hint: "Awaiting confirmation",
      href: "/admin/orders?status=PENDING",
      icon: Clock,
      accent: "text-amber-700 bg-amber-100",
      highlight: stats.pending > 0,
    },
    {
      label: "In Progress",
      value: stats.inProgress,
      hint: "Confirmed + Shipped",
      href: "/admin/orders?status=CONFIRMED",
      icon: Package,
      accent: "text-cyan-700 bg-cyan-100",
      highlight: false,
    },
    {
      label: "Delivered",
      value: stats.delivered,
      hint: "Completed COD sales",
      href: "/admin/orders?status=DELIVERED",
      icon: CheckCircle2,
      accent: "text-emerald-700 bg-emerald-100",
      highlight: false,
    },
    {
      label: "Cancelled / Rejected",
      value: stats.cancelledOrRejected,
      hint: "Cancelled + Rejected",
      href: "/admin/orders?status=CANCELLED",
      icon: XCircle,
      accent: "text-rose-700 bg-rose-100",
      highlight: false,
    },
    {
      label: "Return Requests",
      value: stats.returnRequested,
      hint: "Awaiting admin decision",
      href: "/admin/orders?status=RETURN_REQUESTED",
      icon: RotateCcw,
      accent: "text-orange-700 bg-orange-100",
      highlight: stats.returnRequested > 0,
    },
  ];

  return (
    <section aria-labelledby="order-stats-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="order-stats-heading"
          className="text-base font-semibold text-[var(--ink)]"
        >
          Order Pipeline
        </h2>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
        >
          Manage orders
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group block focus-visible:outline-none"
            >
              <Card
                className={cn(
                  "h-full transition-all group-hover:border-cyan-500/60 group-hover:shadow-md",
                  card.highlight && "border-amber-300"
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                      {card.label}
                    </p>
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                        card.accent
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[var(--ink)]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-subtle)]">
                    {card.hint}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export async function RevenueStatsSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const [revenue, timeZone] = await Promise.all([
    getRevenueStats(),
    Promise.resolve(getAppTimeZone()),
  ]);

  const metrics = [
    { label: "Today", value: revenue.today, note: "Delivered minus refunds" },
    { label: "Yesterday", value: revenue.yesterday, note: "Full prior day" },
    { label: "This Week", value: revenue.thisWeek, note: "Monday to now" },
    { label: "Last Week", value: revenue.lastWeek, note: "Previous Mon–Sun" },
    { label: "This Month", value: revenue.thisMonth, note: "Month to date" },
    { label: "All-Time Net", value: revenue.allTime, note: "Net ledger total" },
  ];

  return (
    <section aria-labelledby="revenue-stats-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IndianRupee
            className="h-4 w-4 text-cyan-700"
            aria-hidden="true"
          />
          <h2
            id="revenue-stats-heading"
            className="text-base font-semibold text-[var(--ink)]"
          >
            Revenue Ledger
          </h2>
        </div>
        <Badge variant="outline">Timezone: {timeZone}</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map((metric) => (
          <Card key={metric.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                {metric.label}
              </p>
              <p
                className={cn(
                  "mt-2 text-xl font-bold",
                  metric.value < 0 ? "text-rose-700" : "text-[var(--ink)]"
                )}
              >
                {formatPrice(metric.value)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-subtle)]">
                {metric.note}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Last 7 Days Net Revenue</CardTitle>
          <CardDescription>
            Daily sales recognized on delivery minus approved returns ({timeZone}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RevenueChartSvg
            points={revenue.dailyLast7Days}
            timeZone={timeZone}
          />
        </CardContent>
      </Card>
    </section>
  );
}

export async function CatalogCustomerCountsSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const counts = await getCounts();

  return (
    <section
      aria-labelledby="catalog-customer-counts-heading"
      className="space-y-3"
    >
      <h2
        id="catalog-customer-counts-heading"
        className="text-base font-semibold text-[var(--ink)]"
      >
        Catalog & Customers
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/admin/products" className="group block">
          <Card className="transition-all group-hover:border-cyan-500/60 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                  Total Products
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--ink)]">
                  {counts.totalProducts}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                  {counts.activeProducts} active on storefront
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/users" className="group block">
          <Card className="transition-all group-hover:border-cyan-500/60 group-hover:shadow-md">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                  Total Customers
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--ink)]">
                  {counts.totalCustomers}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                  Registered storefront accounts
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        </Link>
      </div>
    </section>
  );
}

export async function RecentOrdersSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const recentOrders = await getRecentOrders(8);

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <CardDescription>Latest {recentOrders.length} orders placed</CardDescription>
        </div>
        <Link
          href="/admin/orders?status=all"
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {recentOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--ink-subtle)]">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--ink-subtle)]">
                  <th className="py-2.5 pr-3 font-medium">Order</th>
                  <th className="py-2.5 px-3 font-medium">Customer</th>
                  <th className="py-2.5 px-3 font-medium">Items</th>
                  <th className="py-2.5 px-3 font-medium">Total</th>
                  <th className="py-2.5 pl-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {recentOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="hover:bg-[var(--surface-muted)]/70"
                  >
                    <td className="py-3 pr-3 align-top">
                      <Link
                        href={`/admin/orders/${order._id}`}
                        className="font-mono text-xs font-semibold text-cyan-700 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <p className="font-medium text-[var(--ink)]">
                        {order.customerName}
                      </p>
                      {order.customerEmail ? (
                        <p className="text-xs text-[var(--ink-subtle)]">
                          {order.customerEmail}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 px-3 align-top text-[var(--ink-muted)]">
                      {order.itemCount}
                    </td>
                    <td className="py-3 px-3 align-top font-semibold text-[var(--ink)]">
                      {formatPrice(order.total)}
                    </td>
                    <td className="py-3 pl-3 align-top">
                      <StatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export async function LowStockSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const products = await getLowStock(5, 10);

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle
              className="h-4 w-4 text-amber-600"
              aria-hidden="true"
            />
            Low Stock Products
          </CardTitle>
          <CardDescription>Active items with stock &le; 5 units</CardDescription>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
        >
          All products
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--ink-subtle)]">
            All active products currently have healthy stock levels.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {products.map((product) => (
              <li
                key={product._id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/products/${product._id}/edit`}
                    className="block truncate text-sm font-medium text-[var(--ink)] hover:text-cyan-700"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[var(--ink-subtle)]">
                    {product.brand} · {product.category} ·{" "}
                    {formatPrice(product.price)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <Badge variant={product.stock === 0 ? "danger" : "warning"}>
                    {product.stock === 0
                      ? "Out of stock"
                      : `${product.stock} left`}
                  </Badge>
                  <Link
                    href={`/admin/products/${product._id}/edit`}
                    className="text-xs font-semibold text-cyan-700 hover:underline"
                  >
                    Edit
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export async function TopSellingSection() {
  await connection();
  const guard = await guardAdminSection("/admin");
  if (!guard.ok) return null;
  const topProducts = await getTopSellingProducts(5);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-cyan-700" aria-hidden="true" />
            Top-Selling Products
          </CardTitle>
          <CardDescription>
            Ranked by units sold across delivered and return-rejected orders
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {topProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--ink-subtle)]">
            No completed deliveries yet to rank top-selling products.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {topProducts.map((product) => (
              <li
                key={product.productId}
                className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] p-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]">
                    {product.image ? (
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${product.productId}`}
                      className="line-clamp-2 text-sm font-medium text-[var(--ink)] hover:text-cyan-700"
                    >
                      {product.name}
                    </Link>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 text-xs">
                  <span className="text-[var(--ink-subtle)]">
                    {product.unitsSold} sold
                  </span>
                  <span className="font-semibold text-[var(--ink)]">
                    {formatPrice(product.grossRevenue)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
