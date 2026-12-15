"use client";

import { Heart } from "lucide-react";
import { toast } from "@/components/ui";
import { useHydrated } from "@/hooks/useHydrated";
import {
  selectWishlistHasHydrated,
  selectWishlistIds,
  useWishlistStore,
} from "@/lib/stores";
import { cn } from "@/lib/utils";

export interface WishlistToggleProps {
  productId: string;
  productName: string;
  display?: "icon" | "button";
  className?: string;
}

export function WishlistToggle({
  productId,
  productName,
  display = "icon",
  className,
}: WishlistToggleProps) {
  const domHydrated = useHydrated();
  const storeHydrated = useWishlistStore(selectWishlistHasHydrated);
  const ids = useWishlistStore(selectWishlistIds);
  const toggle = useWishlistStore((state) => state.toggle);

  const isReady = domHydrated && storeHydrated;
  const wished = isReady && ids.includes(productId);

  const handleToggle = () => {
    const willAdd = !ids.includes(productId);
    toggle(productId);
    toast.success(
      willAdd
        ? `Saved ${productName} to wishlist.`
        : `Removed ${productName} from wishlist.`
    );
  };

  if (display === "button") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={wished}
        aria-label={wished ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border px-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2",
          wished
            ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]",
          className
        )}
      >
        <Heart
          className={cn("h-4 w-4", wished ? "fill-rose-600 text-rose-600" : "")}
          aria-hidden="true"
        />
        {wished ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={wished}
      aria-label={wished ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--ink-muted)] shadow-sm backdrop-blur transition-colors hover:bg-[var(--surface)] hover:text-rose-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
        wished && "border-rose-200 bg-rose-50 text-rose-600",
        className
      )}
    >
      <Heart
        className={cn("h-4 w-4", wished && "fill-rose-600")}
        aria-hidden="true"
      />
    </button>
  );
}
