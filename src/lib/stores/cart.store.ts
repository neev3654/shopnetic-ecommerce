"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const CART_STORAGE_KEY = "shopnetic-cart";
export const MAX_ITEM_QUANTITY = 99;

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  variant?: string;
  quantity: number;
  stock?: number;
}

interface CartState {
  items: CartItem[];
  hasHydrated: boolean;
  /** Incremented only on user-initiated local mutations (never on setItems/hydration). */
  mutationVersion: number;
  setHasHydrated: (hydrated: boolean) => void;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, variant?: string) => void;
  increaseQuantity: (productId: string, variant?: string) => void;
  decreaseQuantity: (productId: string, variant?: string) => void;
  clearCart: () => void;
  setItems: (items: CartItem[]) => void;
}

function normalizeVariant(variant?: string | null): string | undefined {
  const trimmed = variant?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function isSameLine(
  item: Pick<CartItem, "productId" | "variant">,
  productId: string,
  variant?: string
): boolean {
  return (
    item.productId === productId &&
    (item.variant ?? "") === (normalizeVariant(variant) ?? "")
  );
}

function getStockCap(stock?: number): number {
  if (typeof stock !== "number" || !Number.isFinite(stock)) {
    return MAX_ITEM_QUANTITY;
  }
  const normalized = Math.floor(stock);
  if (normalized <= 0) {
    return 0;
  }
  return Math.min(MAX_ITEM_QUANTITY, normalized);
}

function clampQuantity(quantity: number, stock?: number): number {
  const cap = getStockCap(stock);
  if (cap <= 0) {
    return 0;
  }
  const safeQty = Number.isFinite(quantity) ? Math.floor(quantity) : 1;
  return Math.min(cap, Math.max(1, safeQty));
}

function sanitizeItems(rawItems: CartItem[]): CartItem[] {
  const result: CartItem[] = [];
  for (const raw of rawItems) {
    const productId = raw.productId?.trim();
    if (!productId) continue;

    const variant = normalizeVariant(raw.variant);
    const existing = result.find((entry) =>
      isSameLine(entry, productId, variant)
    );
    const stock = raw.stock;

    if (existing) {
      const mergedStock = stock ?? existing.stock;
      const clamped = clampQuantity(existing.quantity + raw.quantity, mergedStock);
      if (clamped > 0) {
        existing.quantity = clamped;
        existing.stock = mergedStock;
      }
      continue;
    }

    const clamped = clampQuantity(raw.quantity, stock);
    if (clamped <= 0) continue;

    result.push({
      productId,
      name: raw.name,
      price: Number.isFinite(raw.price) && raw.price >= 0 ? raw.price : 0,
      image: raw.image ?? "",
      ...(variant ? { variant } : {}),
      quantity: clamped,
      ...(typeof stock === "number" ? { stock } : {}),
    });
  }
  return result;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hasHydrated: false,
      mutationVersion: 0,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      addItem: (incoming) =>
        set((state) => {
          const variant = normalizeVariant(incoming.variant);
          const cap = getStockCap(incoming.stock);
          if (cap <= 0) {
            return state;
          }

          const existingIndex = state.items.findIndex((item) =>
            isSameLine(item, incoming.productId, variant)
          );

          if (existingIndex >= 0) {
            const nextItems = state.items.map((item, idx) => {
              if (idx !== existingIndex) return item;
              const effectiveStock = incoming.stock ?? item.stock;
              const nextQty = clampQuantity(
                item.quantity + Math.max(1, Math.floor(incoming.quantity || 1)),
                effectiveStock
              );
              return {
                ...item,
                name: incoming.name || item.name,
                price: Number.isFinite(incoming.price)
                  ? incoming.price
                  : item.price,
                image: incoming.image || item.image,
                ...(typeof effectiveStock === "number"
                  ? { stock: effectiveStock }
                  : {}),
                quantity: Math.max(1, nextQty),
              };
            });

            return {
              items: nextItems,
              mutationVersion: state.mutationVersion + 1,
            };
          }

          const qty = clampQuantity(incoming.quantity || 1, incoming.stock);
          if (qty <= 0) {
            return state;
          }

          const newItem: CartItem = {
            productId: incoming.productId,
            name: incoming.name,
            price: Number.isFinite(incoming.price) && incoming.price >= 0 ? incoming.price : 0,
            image: incoming.image ?? "",
            ...(variant ? { variant } : {}),
            quantity: qty,
            ...(typeof incoming.stock === "number" ? { stock: incoming.stock } : {}),
          };

          return {
            items: [...state.items, newItem],
            mutationVersion: state.mutationVersion + 1,
          };
        }),

      removeItem: (productId, variant) =>
        set((state) => {
          const nextItems = state.items.filter(
            (item) => !isSameLine(item, productId, variant)
          );
          if (nextItems.length === state.items.length) {
            return state;
          }
          return {
            items: nextItems,
            mutationVersion: state.mutationVersion + 1,
          };
        }),

      increaseQuantity: (productId, variant) =>
        set((state) => {
          let changed = false;
          const nextItems = state.items.map((item) => {
            if (!isSameLine(item, productId, variant)) return item;
            const nextQty = clampQuantity(item.quantity + 1, item.stock);
            if (nextQty <= 0 || nextQty === item.quantity) return item;
            changed = true;
            return { ...item, quantity: nextQty };
          });

          if (!changed) return state;
          return {
            items: nextItems,
            mutationVersion: state.mutationVersion + 1,
          };
        }),

      decreaseQuantity: (productId, variant) =>
        set((state) => {
          let changed = false;
          const nextItems = state.items.map((item) => {
            if (!isSameLine(item, productId, variant)) return item;
            const nextQty = clampQuantity(item.quantity - 1, item.stock);
            if (nextQty <= 0 || nextQty === item.quantity) return item;
            changed = true;
            return { ...item, quantity: nextQty };
          });

          if (!changed) return state;
          return {
            items: nextItems,
            mutationVersion: state.mutationVersion + 1,
          };
        }),

      clearCart: () =>
        set((state) => {
          if (state.items.length === 0) return state;
          return {
            items: [],
            mutationVersion: state.mutationVersion + 1,
          };
        }),

      setItems: (items) => set({ items: sanitizeItems(items) }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export const selectCartItems = (state: CartState): CartItem[] => state.items;

export const selectTotalItems = (state: CartState): number =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);

export const selectCartSubtotal = (state: CartState): number =>
  state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

export const selectCartHasHydrated = (state: CartState): boolean =>
  state.hasHydrated;
