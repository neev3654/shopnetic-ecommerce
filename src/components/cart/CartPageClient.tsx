"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

const ConfirmDialog = dynamic(
  () => import("@/components/ui/ConfirmDialog").then((mod) => mod.ConfirmDialog),
  { ssr: false }
);
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  toast,
} from "@/components/ui";
import { useHydrated } from "@/hooks/useHydrated";
import {
  calculateShippingFromConfig,
  type ShippingConfig,
} from "@/lib/shipping";
import {
  MAX_ITEM_QUANTITY,
  selectCartHasHydrated,
  selectCartItems,
  selectCartSubtotal,
  selectTotalItems,
  useCartStore,
} from "@/lib/stores";
import { formatPrice } from "@/lib/utils";

export interface CartPageClientProps {
  isAuthenticated: boolean;
  shippingConfig: ShippingConfig;
}

export function CartPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-9 w-56" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}

export function CartPageClient({
  isAuthenticated,
  shippingConfig,
}: CartPageClientProps) {
  const domHydrated = useHydrated();
  const storeHydrated = useCartStore(selectCartHasHydrated);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const items = useCartStore(selectCartItems);
  const totalItems = useCartStore(selectTotalItems);
  const subtotal = useCartStore(selectCartSubtotal);

  const increaseQuantity = useCartStore((state) => state.increaseQuantity);
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  if (!domHydrated || !storeHydrated) {
    return <CartPageSkeleton />;
  }

  const shippingFee = calculateShippingFromConfig(subtotal, shippingConfig);
  const total = subtotal + shippingFee;
  const freeThresholdRemaining =
    shippingConfig.freeShippingThreshold > 0 &&
    subtotal > 0 &&
    subtotal < shippingConfig.freeShippingThreshold
      ? shippingConfig.freeShippingThreshold - subtotal
      : 0;
  const checkoutHref = isAuthenticated
    ? "/checkout"
    : "/login?callbackUrl=%2Fcheckout";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shopping Cart" },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            {totalItems === 0
              ? "Review your selected products before checkout."
              : `${totalItems} item${totalItems === 1 ? "" : "s"} in your cart`}
          </p>
        </div>

        {items.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setClearConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear cart
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" aria-hidden="true" />}
          title="Your cart is empty"
          description="Looks like you have not added any items yet. Explore our catalog to find something you love."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-3 lg:items-start">
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => {
              const lineKey = `${item.productId}::${item.variant ?? ""}`;
              const maxAllowed =
                typeof item.stock === "number"
                  ? Math.min(MAX_ITEM_QUANTITY, Math.max(0, item.stock))
                  : MAX_ITEM_QUANTITY;
              const atMaxStock = item.quantity >= maxAllowed;
              const lineSubtotal = item.price * item.quantity;

              return (
                <Card key={lineKey}>
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-start gap-4">
                      <Link
                        href={`/products/${item.productId}`}
                        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]"
                      >
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
                            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                          </div>
                        )}
                      </Link>

                      <div className="space-y-1">
                        <Link
                          href={`/products/${item.productId}`}
                          className="font-semibold text-[var(--ink)] hover:text-[var(--primary)] transition-colors"
                        >
                          {item.name}
                        </Link>
                        {item.variant ? (
                          <div>
                            <Badge variant="outline">Variant: {item.variant}</Badge>
                          </div>
                        ) : null}
                        <p className="text-sm font-medium text-[var(--ink-muted)]">
                          {formatPrice(item.price)} each
                        </p>
                        {atMaxStock && typeof item.stock === "number" ? (
                          <p className="text-xs font-medium text-amber-700">
                            Max available stock reached ({item.stock})
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <p className="text-base font-bold text-[var(--ink)]">
                        {formatPrice(lineSubtotal)}
                      </p>

                      <div className="flex items-center gap-3">
                        <div
                          className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]"
                          role="group"
                          aria-label={`Quantity controls for ${item.name}`}
                        >
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              decreaseQuantity(item.productId, item.variant)
                            }
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span
                            className="min-w-8 px-2 text-center text-sm font-semibold text-[var(--ink)]"
                            aria-live="polite"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atMaxStock}
                            onClick={() =>
                              increaseQuantity(item.productId, item.variant)
                            }
                            aria-label={`Increase quantity of ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            removeItem(item.productId, item.variant);
                            toast.success(`Removed ${item.name} from cart.`);
                          }}
                          aria-label={`Remove ${item.name}${item.variant ? ` (${item.variant})` : ""} from cart`}
                          className="text-[var(--danger)] hover:bg-red-50 hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-[var(--ink-muted)]">
                  <span>Subtotal ({totalItems} items)</span>
                  <span className="font-medium text-[var(--ink)]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[var(--ink-muted)]">
                  <span>Shipping (Cash on Delivery)</span>
                  <span className="font-medium text-[var(--ink)]">
                    {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
                  </span>
                </div>
              </div>

              {freeThresholdRemaining > 0 ? (
                <p className="rounded-[var(--radius-md)] border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
                  Add {formatPrice(freeThresholdRemaining)} more to qualify for free
                  shipping.
                </p>
              ) : shippingConfig.freeShippingThreshold > 0 && shippingFee === 0 ? (
                <p className="rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  You unlocked free shipping on orders over{" "}
                  {formatPrice(shippingConfig.freeShippingThreshold)}.
                </p>
              ) : null}

              <div className="border-t border-[var(--border)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-[var(--ink)]">
                    Estimated Total
                  </span>
                  <span className="text-lg font-bold text-[var(--ink)]">
                    {formatPrice(total)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--ink-subtle)]">
                  Totals shown here are estimates. Final prices, stock, and totals are
                  verified on the server at checkout.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <Link
                  href={checkoutHref}
                  className="inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                >
                  Proceed to Checkout
                </Link>
                {!isAuthenticated ? (
                  <p className="text-center text-xs text-[var(--ink-subtle)]">
                    You will sign in first and return straight to checkout with your
                    cart merged.
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {clearConfirmOpen ? (
        <ConfirmDialog
          open={true}
          onClose={() => setClearConfirmOpen(false)}
          onConfirm={() => {
            clearCart();
            setClearConfirmOpen(false);
            toast.success("Cart cleared.");
          }}
          title="Clear your shopping cart?"
          description="All items will be removed from your cart. You can always add products back later."
          confirmLabel="Clear Cart"
          confirmVariant="danger"
          requireReason={false}
        />
      ) : null}
    </div>
  );
}
