import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CartPageClient, CartPageSkeleton } from "@/components/cart/CartPageClient";
import { getOptionalUser } from "@/lib/auth-helpers";
import { getServerShippingConfig } from "@/lib/shipping";

export const metadata: Metadata = {
  title: "Shopping Cart",
  robots: {
    index: false,
    follow: false,
  },
};

async function CartPageContent() {
  await connection();
  const [user, shippingConfig] = await Promise.all([
    getOptionalUser(),
    Promise.resolve(getServerShippingConfig()),
  ]);

  return (
    <CartPageClient
      isAuthenticated={Boolean(user)}
      shippingConfig={shippingConfig}
    />
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<CartPageSkeleton />}>
      <CartPageContent />
    </Suspense>
  );
}
