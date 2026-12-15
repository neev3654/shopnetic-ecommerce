"use client";

import { useCallback, useEffect, useRef } from "react";
import { saveCartAction, syncCartAction } from "@/actions/cart.actions";
import { toast } from "@/components/ui";
import {
  CART_STORAGE_KEY,
  selectCartHasHydrated,
  useCartStore,
  type CartItem,
} from "@/lib/stores";
import {
  CART_SYNC_CHANNEL,
  clearLogoutSyncPause,
  getBrowserTabId,
  getInFlightSync,
  isSyncPausedForLogout,
  readSessionSyncedUser,
  readStoredCartOwner,
  releaseCrossTabLock,
  setInFlightSync,
  setPendingDebounceTimer,
  tryAcquireCrossTabLock,
  writeSessionSyncedUser,
  writeStoredCartOwner,
  type CartSyncBroadcastMessage,
} from "@/components/cart/cart-sync-state";

export interface CartSyncProps {
  userId: string | null;
}

const SAVE_DEBOUNCE_MS = 400;

function makeKey(item: Pick<CartItem, "productId" | "variant">): string {
  return `${item.productId}::${item.variant ?? ""}`;
}

function toActionItems(items: CartItem[]) {
  return items.map((item) => ({
    productId: item.productId,
    ...(item.variant ? { variant: item.variant } : {}),
    quantity: item.quantity,
  }));
}

/**
 * If a shopper clicked Add/Remove/+/- in the tiny window while initial sync
 * was in flight, apply that local net quantity delta on top of the server response
 * so neither DB-only items nor mid-flight user clicks are lost.
 */
function applyInFlightDelta(
  serverItems: CartItem[],
  preSyncItems: CartItem[],
  latestItems: CartItem[]
): CartItem[] {
  const preMap = new Map(preSyncItems.map((i) => [makeKey(i), i]));
  const latestMap = new Map(latestItems.map((i) => [makeKey(i), i]));
  const merged = new Map(serverItems.map((i) => [makeKey(i), { ...i }]));

  const keys = new Set([...preMap.keys(), ...latestMap.keys()]);
  for (const key of keys) {
    const preQty = preMap.get(key)?.quantity ?? 0;
    const latest = latestMap.get(key);
    const delta = (latest?.quantity ?? 0) - preQty;
    if (delta === 0) continue;

    const existing = merged.get(key);
    if (existing) {
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        merged.delete(key);
      } else {
        existing.quantity =
          typeof existing.stock === "number"
            ? Math.min(existing.stock, nextQty)
            : nextQty;
      }
    } else if (delta > 0 && latest) {
      merged.set(key, {
        ...latest,
        quantity:
          typeof latest.stock === "number"
            ? Math.min(latest.stock, delta)
            : delta,
      });
    }
  }

  return Array.from(merged.values());
}

/**
 * Invisible client-side cart synchronizer mounted once inside RootLayout.
 *
 * Sync & persistence flow:
 * 1. Guest mode (`userId === null`): cart changes live in Zustand + localStorage
 *    under `shopnetic-cart` with `shopnetic-cart-owner` unset. If a previously
 *    logged-in session transitions to `null` (e.g. logout in another tab), local
 *    state is cleared without touching the saved DB cart.
 * 2. Authentication transition (`userId` becomes non-null):
 *    - Waits for Zustand `persist` hydration so `localStorage` guest items are loaded.
 *    - Guards against duplicate runs across React Strict Mode, re-renders, and multiple
 *      open browser tabs via a module-level in-flight promise, `sessionStorage`,
 *      a `localStorage` cross-tab lock, `BroadcastChannel`, and `shopnetic-cart-owner`.
 *    - If `shopnetic-cart-owner !== userId` (first sync for this browser login), sends
 *      local guest items once to `syncCartAction`, merges with DB on the server, and calls
 *      `setItems(mergedDbCart)` without bumping `mutationVersion`.
 *    - If `shopnetic-cart-owner === userId` (already merged on this browser, e.g. new tab),
 *      fetches `GET /api/cart` instead of re-calling `mergeCart` so quantities are never
 *      double-added and stale local items never overwrite DB.
 * 3. Ongoing edits while authenticated:
 *    - Any user action (`addItem`, `removeItem`, `increaseQuantity`, `decreaseQuantity`,
 *      `clearCart`) bumps `mutationVersion`. After initial sync completes, `CartSync`
 *      debounces `saveCartAction` (400ms), keeps optimistic UI immediate, and rolls back to
 *      the last confirmed server snapshot + shows a toast if saving fails.
 * 4. Logout:
 *    - `useLogoutCleanup` calls `markLoggingOutAndCancelSync()` + `setItems([])` before
 *      `logoutAction`, canceling any pending debounced DB write so the DB cart remains safe.
 */
export function CartSync({ userId }: CartSyncProps) {
  const storeHydrated = useCartStore(selectCartHasHydrated);
  const items = useCartStore((state) => state.items);
  const mutationVersion = useCartStore((state) => state.mutationVersion);

  const prevUserIdRef = useRef<string | null>(null);
  const readyForUserRef = useRef<string | null>(null);
  const lastConfirmedItemsRef = useRef<CartItem[]>([]);
  const lastSavedVersionRef = useRef<number>(mutationVersion);
  const saveSequenceRef = useRef<number>(0);

  const scheduleDebouncedSave = useCallback((activeUserId: string) => {
    if (readyForUserRef.current !== activeUserId) return;
    if (isSyncPausedForLogout()) return;

    const latest = useCartStore.getState();
    if (latest.mutationVersion <= lastSavedVersionRef.current) return;

    const targetVersion = latest.mutationVersion;
    const snapshotItems = latest.items;
    const rollbackSnapshot = lastConfirmedItemsRef.current;

    const timer = setTimeout(() => {
      if (isSyncPausedForLogout()) return;

      const seq = ++saveSequenceRef.current;
      void saveCartAction(toActionItems(snapshotItems))
        .then((res) => {
          if (isSyncPausedForLogout()) return;
          if (seq !== saveSequenceRef.current) return;

          if (!res.success || !res.data) {
            if (useCartStore.getState().mutationVersion === targetVersion) {
              useCartStore.getState().setItems(rollbackSnapshot);
              lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
            }
            toast.error(res.message || "Could not save cart changes.");
            return;
          }

          lastConfirmedItemsRef.current = res.data;
          lastSavedVersionRef.current = targetVersion;

          if (useCartStore.getState().mutationVersion === targetVersion) {
            useCartStore.getState().setItems(res.data);
          }
        })
        .catch(() => {
          if (isSyncPausedForLogout()) return;
          if (useCartStore.getState().mutationVersion === targetVersion) {
            useCartStore.getState().setItems(rollbackSnapshot);
            lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
          }
          toast.error("Network error while saving cart. Changes reverted.");
        });
    }, SAVE_DEBOUNCE_MS);

    setPendingDebounceTimer(timer);
  }, []);

  // Sync changes across open browser tabs via localStorage & BroadcastChannel.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        void useCartStore.persist.rehydrate();
      }
    };

    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(CART_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<CartSyncBroadcastMessage>) => {
        const msg = event.data;
        if (msg?.type === "CART_SYNCED" && msg.userId === userId) {
          useCartStore.getState().setItems(msg.items);
          lastConfirmedItemsRef.current = msg.items;
          lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
          writeSessionSyncedUser(msg.userId);
          readyForUserRef.current = msg.userId;
        } else if (msg?.type === "CART_LOGOUT") {
          setPendingDebounceTimer(null);
          useCartStore.getState().setItems([]);
          lastConfirmedItemsRef.current = [];
          readyForUserRef.current = null;
          writeSessionSyncedUser(null);
        }
      };
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }, [userId]);

  // Step 1 & 2: Handle guest transitions and initial per-session DB merge/restore.
  useEffect(() => {
    if (!storeHydrated) return;

    if (!userId) {
      clearLogoutSyncPause();
      setPendingDebounceTimer(null);

      if (prevUserIdRef.current !== null) {
        useCartStore.getState().setItems([]);
        writeSessionSyncedUser(null);
        writeStoredCartOwner(null);
      }

      prevUserIdRef.current = null;
      readyForUserRef.current = null;
      lastConfirmedItemsRef.current = useCartStore.getState().items;
      lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
      return;
    }

    prevUserIdRef.current = userId;
    clearLogoutSyncPause();

    if (readyForUserRef.current === userId) {
      return;
    }

    const sessionSynced = readSessionSyncedUser() === userId;
    const storedOwner = readStoredCartOwner();

    if (sessionSynced && storedOwner === userId) {
      lastConfirmedItemsRef.current = useCartStore.getState().items;
      lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
      readyForUserRef.current = userId;
      return;
    }

    let cancelled = false;
    const tabId = getBrowserTabId();

    const runInitialSync = async () => {
      const existingInFlight = getInFlightSync();
      if (existingInFlight.userId === userId && existingInFlight.promise) {
        await existingInFlight.promise;
        if (!cancelled) {
          lastConfirmedItemsRef.current = useCartStore.getState().items;
          lastSavedVersionRef.current = useCartStore.getState().mutationVersion;
          readyForUserRef.current = userId;
        }
        return;
      }

      const task = (async () => {
        const currentOwner = readStoredCartOwner();

        if (!tryAcquireCrossTabLock(tabId, userId)) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          await useCartStore.persist.rehydrate();
          if (readStoredCartOwner() === userId) {
            writeSessionSyncedUser(userId);
            return;
          }
        }

        const startMutationVersion = useCartStore.getState().mutationVersion;
        const preSyncItems = useCartStore.getState().items;

        try {
          if (currentOwner !== userId) {
            const res = await syncCartAction(toActionItems(preSyncItems));
            if (res.success && res.data) {
              writeStoredCartOwner(userId);
              writeSessionSyncedUser(userId);

              const latestState = useCartStore.getState();
              lastConfirmedItemsRef.current = res.data;

              if (latestState.mutationVersion === startMutationVersion) {
                latestState.setItems(res.data);
                lastSavedVersionRef.current = latestState.mutationVersion;
              } else {
                const reconciled = applyInFlightDelta(
                  res.data,
                  preSyncItems,
                  latestState.items
                );
                latestState.setItems(reconciled);
              }

              if (typeof BroadcastChannel !== "undefined") {
                const channel = new BroadcastChannel(CART_SYNC_CHANNEL);
                channel.postMessage({
                  type: "CART_SYNCED",
                  userId,
                  items: res.data,
                } satisfies CartSyncBroadcastMessage);
                channel.close();
              }
            }
          } else {
            const response = await fetch("/api/cart", { cache: "no-store" });
            if (response.ok) {
              const payload = (await response.json()) as {
                success?: boolean;
                data?: { items?: CartItem[] };
              };
              const dbItems = payload?.data?.items;
              if (Array.isArray(dbItems)) {
                writeSessionSyncedUser(userId);
                const latestState = useCartStore.getState();
                lastConfirmedItemsRef.current = dbItems;

                if (latestState.mutationVersion === startMutationVersion) {
                  latestState.setItems(dbItems);
                  lastSavedVersionRef.current = latestState.mutationVersion;
                } else {
                  const reconciled = applyInFlightDelta(
                    dbItems,
                    preSyncItems,
                    latestState.items
                  );
                  latestState.setItems(reconciled);
                }
              }
            }
          }
        } catch {
          // Non-fatal: keep local store usable; next change retries saveCartAction.
        } finally {
          releaseCrossTabLock(tabId);
        }
      })();

      setInFlightSync(userId, task);
      try {
        await task;
      } finally {
        setInFlightSync(null, null);
      }
    };

    void runInitialSync().then(() => {
      if (!cancelled) {
        readyForUserRef.current = userId;
        scheduleDebouncedSave(userId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [storeHydrated, userId, scheduleDebouncedSave]);

  // Step 3: While logged in and post-initial-sync, persist user mutations to DB (debounced).
  useEffect(() => {
    if (!storeHydrated || !userId) return;
    scheduleDebouncedSave(userId);
  }, [storeHydrated, userId, mutationVersion, items, scheduleDebouncedSave]);

  return null;
}
