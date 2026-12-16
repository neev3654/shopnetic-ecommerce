import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, MapPin, ShoppingBag } from "lucide-react";
import { ClearCartAfterOrder } from "@/components/orders/ClearCartAfterOrder";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { AppError, NotFoundError } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-helpers";
import { getOrderForUser } from "@/lib/services/order.service";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Confirmed",
};

function OrderSuccessSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

async function OrderSuccessContent({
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

  return (
    <div className="space-y-6">
      <ClearCartAfterOrder userId={user.id} />

      <Card className="border-emerald-200 bg-emerald-50/70">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Order Confirmed
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-emerald-950">
                Thank you! Order {order.orderNumber} placed.
              </h1>
              <p className="text-sm text-emerald-900">
                Placed on {formatDateTime(order.createdAt)} · Cash on Delivery
              </p>
            </div>
          </div>

          <StatusBadge status={order.status} className="self-start sm:self-center" />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Order Items ({order.items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[var(--border)]">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product}-${item.variant ?? ""}-${idx}`}
                  className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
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
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[var(--ink)]">{item.name}</p>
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

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin
                  className="h-4 w-4 text-[var(--primary)]"
                  aria-hidden="true"
                />
                Shipping Address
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
              <CardTitle className="text-base">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Subtotal</span>
                <span className="font-medium text-[var(--ink)]">
                  {formatPrice(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Shipping</span>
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

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/orders/${order._id}`}
          className="inline-flex h-11 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] transition-colors"
        >
          View Order
        </Link>
        <Link
          href="/products"
          className="inline-flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderSuccessSkeleton />}>
      <OrderSuccessContent params={params} />
    </Suspense>
  );
}
