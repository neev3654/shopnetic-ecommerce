import { connection } from "next/server";
import { CartSync } from "@/components/cart/CartSync";
import { getOptionalUser } from "@/lib/auth-helpers";

/**
 * Server boundary that reads the optional session user dynamically and passes
 * only `userId` to `<CartSync />`, avoiding a global client SessionProvider.
 */
export async function CartSyncMount() {
  await connection();
  const user = await getOptionalUser();
  return <CartSync userId={user?.id ?? null} />;
}
