"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  Banknote,
  Lock,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { placeOrderAction } from "@/actions/order.actions";
import { getInFlightSync } from "@/components/cart/cart-sync-state";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Skeleton,
  toast,
} from "@/components/ui";
import { useHydrated } from "@/hooks/useHydrated";
import {
  calculateShippingFromConfig,
  type ShippingConfig,
} from "@/lib/shipping";
import {
  selectCartHasHydrated,
  selectCartItems,
  selectCartSubtotal,
  selectTotalItems,
  useCartStore,
  type CartItem,
} from "@/lib/stores";
import { formatPrice } from "@/lib/utils";
import {
  shippingAddressSchema,
  type ShippingAddressInput,
} from "@/lib/validations/checkout";

export interface CheckoutFormClientProps {
  defaultFullName?: string;
  shippingConfig: ShippingConfig;
}

const SHIPPING_FIELDS: ReadonlyArray<keyof ShippingAddressInput> = [
  "fullName",
  "phone",
  "addressLine",
  "city",
  "state",
  "pincode",
];

function isNextRedirectSignal(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

export function CheckoutSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-44" />
      <Skeleton className="h-9 w-52" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-96 lg:col-span-7" />
        <Skeleton className="h-80 lg:col-span-5" />
      </div>
    </div>
  );
}

export function CheckoutFormClient({
  defaultFullName = "",
  shippingConfig,
}: CheckoutFormClientProps) {
  const router = useRouter();
  const domHydrated = useHydrated();
  const storeHydrated = useCartStore(selectCartHasHydrated);
  const items = useCartStore(selectCartItems);
  const totalItems = useCartStore(selectTotalItems);
  const subtotal = useCartStore(selectCartSubtotal);

  const isReady = domHydrated && storeHydrated;
  const submitLockRef = useRef(false);

  const [orderCompleted, setOrderCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverBanner, setServerBanner] = useState<string | null>(null);
  const [showCartReviewCta, setShowCartReviewCta] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ShippingAddressInput>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: {
      fullName: defaultFullName,
      phone: "",
      addressLine: "",
      city: "",
      state: "",
      pincode: "",
    },
  });

  useEffect(() => {
    if (!isReady) return;
    if (items.length === 0 && !orderCompleted) {
      router.replace("/cart");
    }
  }, [isReady, items.length, orderCompleted, router]);

  if (!isReady || (items.length === 0 && !orderCompleted)) {
    return <CheckoutSkeleton />;
  }

  const shippingFee = calculateShippingFromConfig(subtotal, shippingConfig);
  const estimatedTotal = subtotal + shippingFee;
  const pending = submitting || isSubmitting;

  const refreshCartFromServer = async () => {
    try {
      const response = await fetch("/api/cart", { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json()) as {
        success?: boolean;
        data?: { items?: CartItem[] };
      };
      if (Array.isArray(payload?.data?.items)) {
        useCartStore.getState().setItems(payload.data.items);
      }
    } catch {
      // Ignore secondary refresh error; primary error message stays visible.
    }
  };

  const onSubmit = async (values: ShippingAddressInput) => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setServerBanner(null);
    setShowCartReviewCta(false);

    try {
      const { promise } = getInFlightSync();
      if (promise) {
        await promise;
      }

      const result = await placeOrderAction(values);

      if (result && !result.success) {
        if (result.fieldErrors) {
          for (const field of SHIPPING_FIELDS) {
            const firstMsg = result.fieldErrors[field]?.[0];
            if (firstMsg) {
              setError(field, { type: "server", message: firstMsg });
            }
          }
        }

        const msg =
          result.message || "Unable to place order. Please review your details.";
        setServerBanner(msg);
        toast.error(msg);

        if (!result.fieldErrors) {
          setShowCartReviewCta(true);
          await refreshCartFromServer();
        }

        submitLockRef.current = false;
        setSubmitting(false);
        return;
      }

      // Fallback if action returned success payload without throwing NEXT_REDIRECT
      setOrderCompleted(true);
      useCartStore.getState().setItems([]);
      if (result?.data?.orderId) {
        router.push(`/orders/${result.data.orderId}/success`);
      }
    } catch (error) {
      if (isNextRedirectSignal(error)) {
        setOrderCompleted(true);
        useCartStore.getState().setItems([]);
        throw error;
      }

      const fallbackMsg = "Unexpected error placing your order. Please try again.";
      setServerBanner(fallbackMsg);
      toast.error(fallbackMsg);
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-subtle)]">
          Enter your delivery address and confirm your Cash on Delivery order.
        </p>
      </div>

      {serverBanner ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-[var(--danger)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{serverBanner}</span>
          </div>
          {showCartReviewCta ? (
            <Link
              href="/cart"
              className="inline-flex h-8 items-center rounded-[var(--radius-md)] border border-red-300 bg-white px-3 text-xs font-semibold text-[var(--danger)] hover:bg-red-50 transition-colors"
            >
              Review Cart
            </Link>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event);
        }}
        noValidate
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Truck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Full Name"
                  required
                  error={errors.fullName?.message}
                >
                  <Input
                    {...register("fullName")}
                    type="text"
                    autoComplete="name"
                    placeholder="Aarav Sharma"
                    disabled={pending}
                  />
                </FormField>

                <FormField
                  label="Phone Number"
                  required
                  hint="10-digit Indian mobile number"
                  error={errors.phone?.message}
                >
                  <Input
                    {...register("phone")}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="9876543210"
                    disabled={pending}
                  />
                </FormField>
              </div>

              <FormField
                label="Address Line"
                required
                error={errors.addressLine?.message}
              >
                <Input
                  {...register("addressLine")}
                  type="text"
                  autoComplete="street-address"
                  placeholder="House/Flat no., Street, Locality"
                  disabled={pending}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="City" required error={errors.city?.message}>
                  <Input
                    {...register("city")}
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Bengaluru"
                    disabled={pending}
                  />
                </FormField>

                <FormField label="State" required error={errors.state?.message}>
                  <Input
                    {...register("state")}
                    type="text"
                    autoComplete="address-level1"
                    placeholder="Karnataka"
                    disabled={pending}
                  />
                </FormField>

                <FormField
                  label="Pincode"
                  required
                  error={errors.pincode?.message}
                >
                  <Input
                    {...register("pincode")}
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="560001"
                    disabled={pending}
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Banknote
                  className="h-5 w-5 text-[var(--primary)]"
                  aria-hidden="true"
                />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3 rounded-[var(--radius-md)] border-2 border-[var(--primary)] bg-indigo-50/50 p-4">
                <input
                  type="radio"
                  id="payment-cod"
                  name="paymentMethod"
                  value="COD"
                  checked
                  readOnly
                  className="mt-1 h-4 w-4 accent-[var(--primary)]"
                />
                <label htmlFor="payment-cod" className="space-y-1 cursor-pointer">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                    Cash on Delivery (COD)
                    <Badge variant="primary">Selected</Badge>
                  </span>
                  <span className="block text-xs text-[var(--ink-subtle)]">
                    Pay directly at your doorstep when your order arrives. Online
                    card/wallet gateways are not required.
                  </span>
                </label>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-24 lg:col-span-5">
          <CardHeader>
            <CardTitle>Order Summary ({totalItems} items)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="divide-y divide-[var(--border)]">
              {items.map((item) => {
                const lineKey = `${item.productId}::${item.variant ?? ""}`;
                return (
                  <li key={lineKey} className="flex items-start gap-3 py-3 first:pt-0">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
                          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--ink)]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[var(--ink-subtle)]">
                        Qty {item.quantity}
                        {item.variant ? ` · ${item.variant}` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-[var(--ink)]">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-2 border-t border-[var(--border)] pt-3 text-sm">
              <div className="flex items-center justify-between text-[var(--ink-muted)]">
                <span>Display Subtotal</span>
                <span className="font-medium text-[var(--ink)]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[var(--ink-muted)]">
                <span>Estimated Shipping</span>
                <span className="font-medium text-[var(--ink)]">
                  {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 text-base font-bold text-[var(--ink)]">
                <span>Estimated Total</span>
                <span>{formatPrice(estimatedTotal)}</span>
              </div>
            </div>

            <p className="rounded-[var(--radius-md)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--ink-subtle)]">
              <Lock className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
              Final product prices, available stock, and shipping fees are confirmed
              from live database records on the server.
            </p>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={pending}
              disabled={pending}
              className="w-full"
            >
              {pending ? "Placing Order..." : "Place Order (Cash on Delivery)"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
