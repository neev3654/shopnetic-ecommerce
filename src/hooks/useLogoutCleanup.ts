"use client";

import { useCallback } from "react";

/**
 * Client-side cleanup run right before/while signing out.
 *
 * Keeps the user's persisted DB cart intact on the server while clearing
 * browser-local Zustand stores (cart and wishlist) so stale items do not
 * leak across sessions on the same browser.
 */
export function useLogoutCleanup() {
  const clearLocalStoresOnLogout = useCallback(() => {
    // TODO(cart-store): Call useCartStore.getState().clearCart() once Zustand cart store exists.
    // TODO(wishlist-store): Call useWishlistStore.getState().clearWishlist() once Zustand wishlist store exists.
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("shopnetic-cart");
        window.localStorage.removeItem("shopnetic-wishlist");
      } catch {
        // Ignore storage access errors in restricted browser contexts.
      }
    }
  }, []);

  return { clearLocalStoresOnLogout };
}
