"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const WISHLIST_STORAGE_KEY = "shopnetic-wishlist";

interface WishlistState {
  ids: string[];
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  add: (productId: string) => void;
  remove: (productId: string) => void;
  toggle: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      hasHydrated: false,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      add: (productId) =>
        set((state) => {
          const clean = productId.trim();
          if (!clean || state.ids.includes(clean)) return state;
          return { ids: [...state.ids, clean] };
        }),

      remove: (productId) =>
        set((state) => {
          const clean = productId.trim();
          if (!state.ids.includes(clean)) return state;
          return { ids: state.ids.filter((id) => id !== clean) };
        }),

      toggle: (productId) =>
        set((state) => {
          const clean = productId.trim();
          if (!clean) return state;
          return state.ids.includes(clean)
            ? { ids: state.ids.filter((id) => id !== clean) }
            : { ids: [...state.ids, clean] };
        }),

      isWishlisted: (productId) => get().ids.includes(productId.trim()),

      clearWishlist: () => set({ ids: [] }),
    }),
    {
      name: WISHLIST_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ ids: state.ids }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export const selectWishlistIds = (state: WishlistState): string[] => state.ids;
export const selectWishlistCount = (state: WishlistState): number =>
  state.ids.length;
export const selectWishlistHasHydrated = (state: WishlistState): boolean =>
  state.hasHydrated;
