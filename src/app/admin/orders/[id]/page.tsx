import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  User,
} from "lucide-react";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { guardAdminSection } from "@/components/admin/admin-page-guard";
import { AdminOrderActions } from "@/components/admin/AdminOrderActions";
import {
  Badge,
  Breadcrumbs,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { AppError, NotFoundError } from "@/lib/api-response";
import { getStatusLabel } from "@/lib/order-status";
import { getOrderForAdmin } from "@/lib/services/order.service";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin Order Details",
};

function AdminOrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-60" />
      <Skeleton className="h-28 w-full rounded-[var(--radius-lg)]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-[var(--radius-lg)] lg:col-span-7" />
        <div className="space-y-6 lg:col-span-5">
          <Skeleton className="h-36 rounded-[var(--radius-lg)]" />
          <Skeleton className="h-36 rounded-[var(--radius-lg)]" />
        </div>
      </div>
      <Skeleton className="h-56 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const guard = await guardAdminSection(`/admin/orders/${id}`);
  if (!guard.ok) {
    return <AdminAccessDenied />;
  }

  let order;
  try {
    order = await getOrderForAdmin(id);
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      (error instanceof AppError &&
        (error.code === "INVALID_ID" || error.statusCode === 404))
    ) {
      notFound();
    }
    throw error;
  }

  const customerAccount =
    typeof order.user === "object" && order.user !== null ? order.user : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Orders", href: "/admin/orders" },
            { label: order.orderNumber },
          ]}
        />
        <Link
          href={`/admin/orders?status=${order.status}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {getStatusLabel(order.status)} Orders
        </Link>
      </div>

      {/* Header + Transition Controls */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-bold text-[var(--ink)] sm:text-2xl">
                {order.orderNumber}
              </h1>
              <StatusBadge status={order.status} />
              <Badge variant="outline">{order.paymentMethod}</Badge>
            </div>
            <p className="text-sm text-[var(--ink-subtle)]">
              Placed on {formatDateTime(order.createdAt)}
              {order.deliveredAt
                ? ` · Delivered ${formatDateTime(order.deliveredAt)}`
                : ""}
            </p>
          </div>

          <div className="lg:max-w-lg lg:text-right">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-subtle)]">
              Status Actions
            </p>
            <AdminOrderActions
              orderId={order._id}
              orderNumber={order.orderNumber}
              status={order.status}
              deliveredAt={order.deliveredAt}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Items */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">
              Ordered Items ({order.items.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[var(--border)]">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product}-${item.variant ?? ""}-${idx}`}
                  className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <Link
                    href={`/products/${item.product}`}
                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]"
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
                        <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <Link
                      href={`/products/${item.product}`}
                      className="block truncate font-semibold text-[var(--ink)] hover:text-cyan-700"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[var(--ink-subtle)]">
                      {formatPrice(item.price)} &times; {item.quantity}
                      {item.variant ? ` · ${item.variant}` : ""}
                    </p>
                  </div>

                  <p className="shrink-0 font-semibold text-[var(--ink)]">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Customer Info, Address & Totals */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-[var(--ink-muted)]">
              <p className="font-semibold text-[var(--ink)]">
                {customerAccount?.name ?? order.shippingAddress.fullName}
              </p>
              {customerAccount?.email ? (
                <p className="flex items-center gap-2 text-xs">
                  <Mail className="h-3.5 w-3.5 text-[var(--ink-subtle)]" aria-hidden="true" />
                  <span>{customerAccount.email}</span>
                </p>
              ) : null}
              <p className="flex items-center gap-2 text-xs">
                <Phone className="h-3.5 w-3.5 text-[var(--ink-subtle)]" aria-hidden="true" />
                <span>{order.shippingAddress.phone}</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-[var(--ink-muted)]">
              <p className="font-semibold text-[var(--ink)]">
                {order.shippingAddress.fullName}
              </p>
              <p>{order.shippingAddress.addressLine}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} &mdash;{" "}
                {order.shippingAddress.pincode}
              </p>
              <p className="pt-1 text-xs text-[var(--ink-subtle)]">
                Phone: {order.shippingAddress.phone}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Price Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Subtotal</span>
                <span className="font-medium text-[var(--ink)]">
                  {formatPrice(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Shipping Fee</span>
                <span className="font-medium text-[var(--ink)]">
                  {order.shippingFee === 0
                    ? "Free"
                    : formatPrice(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-bold text-[var(--ink)]">
                <span>Total (COD)</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-cyan-700" aria-hidden="true" />
            Status History Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-6 border-l-2 border-[var(--border)] pl-5">
            {order.statusHistory.map((entry, idx) => (
              <li
                key={`${entry.status}-${entry.changedAt}-${idx}`}
                className="relative"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-cyan-600"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.status} />
                  <Badge variant="outline">
                    {entry.role === "ADMIN" ? "Admin" : "Customer"}
                  </Badge>
                  <span className="text-xs text-[var(--ink-subtle)]">
                    {formatDateTime(entry.changedAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-[var(--ink)]">
                  {getStatusLabel(entry.status)}
                </p>
                {entry.note ? (
                  <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                    {entry.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminOrderDetailSkeleton />}>
      <AdminOrderDetailContent params={params} />
    </Suspense>
  );
}
