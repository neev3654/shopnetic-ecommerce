"use client";

import { useEffect, useRef } from "react";
import {
  CART_SYNC_CHANNEL,
  setPendingDebounceTimer,
  writeSessionSyncedUser,
  type CartSyncBroadcastMessage,
} from "@/components/cart/cart-sync-state";
import { useCartStore } from "@/lib/stores";

export function ClearCartAfterOrder({ userId }: { userId: string }) {
  const clearedRef = useRef(false);

  useEffect(() => {
    if (clearedRef.current) return;
    clearedRef.current = true;

    setPendingDebounceTimer(null);
    useCartStore.getState().setItems([]);
    writeSessionSyncedUser(userId);

    if (typeof BroadcastChannel !== "undefined") {
      try {
        const channel = new BroadcastChannel(CART_SYNC_CHANNEL);
        channel.postMessage({
          type: "CART_SYNCED",
          userId,
          items: [],
        } satisfies CartSyncBroadcastMessage);
        channel.close();
      } catch {
        // Ignore BroadcastChannel errors.
      }
    }
  }, [userId]);

  return null;
}
