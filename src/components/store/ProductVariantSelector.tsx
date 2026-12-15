"use client";

import { useId } from "react";
import type { IProductVariant } from "@/types";
import { cn, formatPrice } from "@/lib/utils";

export interface ProductVariantSelectorProps {
  variants: IProductVariant[];
  basePrice: number;
  baseStock: number;
  selectedVariant: string;
  onSelectVariant: (variantValue: string) => void;
  compact?: boolean;
}

export function ProductVariantSelector({
  variants,
  basePrice,
  baseStock,
  selectedVariant,
  onSelectVariant,
  compact = false,
}: ProductVariantSelectorProps) {
  const compactSelectId = useId();

  if (variants.length === 0) {
    return null;
  }

  if (compact) {
    const allOptions = variants.flatMap((group) =>
      group.options.map((opt) => ({
        groupName: group.name,
        ...opt,
        effectiveStock: opt.stock ?? baseStock,
        effectivePrice: opt.price ?? basePrice,
      }))
    );

    if (allOptions.length === 0) return null;

    return (
      <div>
        <label htmlFor={compactSelectId} className="sr-only">
          Select variant
        </label>
        <select
          id={compactSelectId}
          name="variant"
          value={selectedVariant}
          onChange={(event) => onSelectVariant(event.target.value)}
          className="h-8 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
        >
          <option value="">Choose variant...</option>
          {allOptions.map((opt) => (
            <option
              key={`${opt.groupName}-${opt.value}`}
              value={opt.value}
              disabled={opt.effectiveStock <= 0}
            >
              {opt.value}
              {opt.effectivePrice !== basePrice
                ? ` (${formatPrice(opt.effectivePrice)})`
                : ""}
              {opt.effectiveStock <= 0 ? " — Out of stock" : ""}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {variants.map((group) => (
        <div key={group.name} className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--ink)]">
              {group.name}
            </span>
            {selectedVariant ? (
              <span className="text-xs text-[var(--ink-subtle)]">
                Selected: <strong className="text-[var(--ink)]">{selectedVariant}</strong>
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={group.name}>
            {group.options.map((option) => {
              const optionStock = option.stock ?? baseStock;
              const optionPrice = option.price ?? basePrice;
              const outOfStock = optionStock <= 0;
              const active = selectedVariant === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={outOfStock}
                  onClick={() => onSelectVariant(option.value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]",
                    active
                      ? "border-[var(--primary)] bg-indigo-50 text-[var(--primary)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]",
                    outOfStock &&
                      "cursor-not-allowed border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink-subtle)] line-through opacity-60"
                  )}
                >
                  <span>{option.value}</span>
                  {optionPrice !== basePrice ? (
                    <span className="text-xs text-[var(--ink-subtle)]">
                      {formatPrice(optionPrice)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
