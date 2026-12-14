"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useHydrated } from "@/hooks/useHydrated";

export interface CartBadgeProps {
  /**
   * Temporary stub count until the persisted Zustand cart store is wired up.
   */
  stubCount?: number;
}

export function CartBadge({ stubCount = 0 }: CartBadgeProps) {
  const hydrated = useHydrated();
  const itemCount = hydrated ? stubCount : null;

  return (
    <Link
      href="/cart"
      aria-label={
        itemCount !== null
          ? `Shopping cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`
          : "Shopping cart"
      }
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
    >
      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
      {itemCount !== null && itemCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[11px] font-semibold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      ) : null}
    </Link>
  );
}
