"use client";

import { Minus, Plus } from "lucide-react";

export interface ProductQuantitySelectorProps {
  quantity: number;
  maxStock: number;
  onChange: (nextQuantity: number) => void;
  disabled?: boolean;
}

const MAX_QUANTITY = 99;

export function ProductQuantitySelector({
  quantity,
  maxStock,
  onChange,
  disabled = false,
}: ProductQuantitySelectorProps) {
  const effectiveMax = Math.max(0, Math.min(MAX_QUANTITY, Math.floor(maxStock)));
  const isBlocked = disabled || effectiveMax <= 0;

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-[var(--ink)]">Quantity</span>
      <div
        role="group"
        aria-label="Product quantity"
        className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)]"
      >
        <button
          type="button"
          disabled={isBlocked || quantity <= 1}
          onClick={() => onChange(Math.max(1, quantity - 1))}
          aria-label="Decrease quantity"
          className="inline-flex h-10 w-10 items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          className="min-w-10 px-2 text-center text-sm font-semibold text-[var(--ink)]"
        >
          {effectiveMax <= 0 ? 0 : quantity}
        </span>
        <button
          type="button"
          disabled={isBlocked || quantity >= effectiveMax}
          onClick={() => onChange(Math.min(effectiveMax, quantity + 1))}
          aria-label="Increase quantity"
          className="inline-flex h-10 w-10 items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
