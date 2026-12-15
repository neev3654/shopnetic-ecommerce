"use client";

import { useCallback } from "react";
import {
  CART_SYNC_CHANNEL,
  markLoggingOutAndCancelSync,
  type CartSyncBroadcastMessage,
} from "@/components/cart/cart-sync-state";
import { useCartStore, useWishlistStore } from "@/lib/stores";

/**
 * Client-side cleanup run right before/while signing out.
 *
 * Cancels any pending debounced DB cart write, clears the local Zustand cart &
 * wishlist stores (and their localStorage keys), and notifies sibling tabs —
 * while keeping the user's persisted DB cart intact on the server.
 */
export function useLogoutCleanup() {
  const clearLocalStoresOnLogout = useCallback(() => {
    markLoggingOutAndCancelSync();
    useCartStore.getState().setItems([]);
    useWishlistStore.getState().clearWishlist();

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("shopnetic-cart");
        window.localStorage.removeItem("shopnetic-wishlist");
      } catch {
        // Ignore storage access errors in restricted browser contexts.
      }

      if (typeof BroadcastChannel !== "undefined") {
        try {
          const channel = new BroadcastChannel(CART_SYNC_CHANNEL);
          channel.postMessage({
            type: "CART_LOGOUT",
          } satisfies CartSyncBroadcastMessage);
          channel.close();
        } catch {
          // Ignore BroadcastChannel errors.
        }
      }
    }
  }, []);

  return { clearLocalStoresOnLogout };
}
