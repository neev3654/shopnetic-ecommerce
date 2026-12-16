import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  Clock,
  MapPin,
  ShoppingBag,
} from "lucide-react";
import { OrderCustomerActions } from "@/components/orders/OrderCustomerActions";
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
import { requireUser } from "@/lib/auth-helpers";
import {
  DEFAULT_RETURN_WINDOW_DAYS,
  getStatusLabel,
} from "@/lib/order-status";
import { getOrderForUser } from "@/lib/services/order.service";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Details",
};

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function getReturnDaysRemaining(deliveredAt?: string): number {
  if (!deliveredAt) return 0;
  const deliveredMs = new Date(deliveredAt).getTime();
  if (Number.isNaN(deliveredMs)) return 0;
  const deadlineMs =
    deliveredMs + DEFAULT_RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}

async function OrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const [user, { id }] = await Promise.all([requireUser(), params]);

  let order;
  try {
    order = await getOrderForUser(user.id, id);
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

  const returnDaysRemaining = getReturnDaysRemaining(order.deliveredAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "My Orders", href: "/orders" },
            { label: order.orderNumber },
          ]}
        />
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Orders
        </Link>
      </div>

      {/* Header Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-bold text-[var(--ink)] sm:text-2xl">
                {order.orderNumber}
              </h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-sm text-[var(--ink-subtle)]">
              Placed on {formatDateTime(order.createdAt)} · Cash on Delivery
              {order.deliveredAt
                ? ` · Delivered ${formatDateTime(order.deliveredAt)}`
                : ""}
            </p>
          </div>

          <OrderCustomerActions
            orderId={order._id}
            orderNumber={order.orderNumber}
            status={order.status}
            deliveredAt={order.deliveredAt}
            returnDaysRemaining={returnDaysRemaining}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Items */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Order Items ({order.items.length})</CardTitle>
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
                      className="block truncate font-semibold text-[var(--ink)] hover:text-[var(--primary)] transition-colors"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[var(--ink-subtle)]">
                      {formatPrice(item.price)} × {item.quantity}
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

        {/* Address & Totals */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin
                  className="h-4 w-4 text-[var(--primary)]"
                  aria-hidden="true"
                />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-[var(--ink-muted)]">
              <p className="font-semibold text-[var(--ink)]">
                {order.shippingAddress.fullName}
              </p>
              <p>{order.shippingAddress.addressLine}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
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
                <span>Order Total (COD)</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            Status Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-6 border-l-2 border-[var(--border)] pl-5">
            {order.statusHistory.map((entry, idx) => (
              <li key={`${entry.status}-${entry.changedAt}-${idx}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[var(--surface)] bg-[var(--primary)]"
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

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
