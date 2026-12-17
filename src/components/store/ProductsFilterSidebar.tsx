"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import type { BrandCount, CategoryTreeNode } from "@/lib/services/product.service";
import { cn } from "@/lib/utils";

export interface ProductsFilterSidebarProps {
  categoriesTree: CategoryTreeNode[];
  brands: BrandCount[];
}

export function ProductsFilterSidebar({
  categoriesTree,
  brands,
}: ProductsFilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useDialogFocusTrap(mobileOpen, mobileDrawerRef, closeMobile);

  const currentCategory = searchParams.get("category") ?? "";
  const currentSubCategory = searchParams.get("subCategory") ?? "";
  const currentBrand = searchParams.get("brand") ?? "";
  const currentMinPrice = searchParams.get("minPrice") ?? "";
  const currentMaxPrice = searchParams.get("maxPrice") ?? "";

  const [minPrice, setMinPrice] = useState(currentMinPrice);
  const [maxPrice, setMaxPrice] = useState(currentMaxPrice);
  const [prevUrlPrices, setPrevUrlPrices] = useState({
    min: currentMinPrice,
    max: currentMaxPrice,
  });

  if (
    prevUrlPrices.min !== currentMinPrice ||
    prevUrlPrices.max !== currentMaxPrice
  ) {
    setPrevUrlPrices({ min: currentMinPrice, max: currentMaxPrice });
    setMinPrice(currentMinPrice);
    setMaxPrice(currentMaxPrice);
  }

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value && value.trim().length > 0) {
        next.set(key, value.trim());
      } else {
        next.delete(key);
      }
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  const handlePriceSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({
      minPrice: minPrice || null,
      maxPrice: maxPrice || null,
    });
    setMobileOpen(false);
  };

  const handleClearAll = () => {
    setMinPrice("");
    setMaxPrice("");
    const search = searchParams.get("search");
    router.push(search ? `/products?search=${encodeURIComponent(search)}` : "/products");
    setMobileOpen(false);
  };

  const hasActiveFilters = Boolean(
    currentCategory ||
      currentSubCategory ||
      currentBrand ||
      currentMinPrice ||
      currentMaxPrice
  );

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
          <Filter className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          Filters
        </h2>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {/* Categories & Sub-Categories */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
          Categories
        </h3>
        <ul className="space-y-1">
          <li>
            <button
              type="button"
              onClick={() => {
                updateParams({ category: null, subCategory: null });
                setMobileOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm cursor-pointer",
                !currentCategory
                  ? "bg-indigo-50 font-medium text-[var(--primary)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              )}
            >
              <span>All Categories</span>
            </button>
          </li>
          {categoriesTree.map((cat) => {
            const catSelected = currentCategory === cat.category;
            return (
              <li key={cat.category} className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    updateParams({
                      category: catSelected ? null : cat.category,
                      subCategory: null,
                    });
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm cursor-pointer",
                    catSelected && !currentSubCategory
                      ? "bg-indigo-50 font-medium text-[var(--primary)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
                  )}
                >
                  <span>{cat.category}</span>
                  <span className="text-xs text-[var(--ink-subtle)]">
                    {cat.totalCount}
                  </span>
                </button>

                {cat.subCategories.length > 0 ? (
                  <ul className="ml-3 space-y-0.5 border-l border-[var(--border)] pl-2">
                    {cat.subCategories.map((sub) => {
                      const subSelected =
                        catSelected && currentSubCategory === sub.name;
                      return (
                        <li key={sub.name}>
                          <button
                            type="button"
                            onClick={() => {
                              updateParams({
                                category: cat.category,
                                subCategory: subSelected ? null : sub.name,
                              });
                              setMobileOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2 py-1 text-xs cursor-pointer",
                              subSelected
                                ? "bg-indigo-50 font-medium text-[var(--primary)]"
                                : "text-[var(--ink-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                            )}
                          >
                            <span>{sub.name}</span>
                            <span>{sub.count}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Brands */}
      {brands.length > 0 ? (
        <div className="space-y-2 border-t border-[var(--border)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
            Brands
          </h3>
          <ul className="space-y-1">
            {brands.map((item) => {
              const selected = currentBrand === item.brand;
              return (
                <li key={item.brand}>
                  <button
                    type="button"
                    onClick={() => {
                      updateParams({ brand: selected ? null : item.brand });
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-sm cursor-pointer",
                      selected
                        ? "bg-indigo-50 font-medium text-[var(--primary)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
                    )}
                  >
                    <span>{item.brand}</span>
                    <span className="text-xs text-[var(--ink-subtle)]">
                      {item.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Price Range */}
      <form
        onSubmit={handlePriceSubmit}
        className="space-y-3 border-t border-[var(--border)] pt-4"
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
          Price Range (INR)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="sr-only">
              Minimum price
            </label>
            <Input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="Min ₹"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="sr-only">
              Maximum price
            </label>
            <Input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
            />
          </div>
        </div>
        <Button type="submit" variant="outline" size="sm" className="w-full">
          Apply Price
        </Button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile Filter Trigger */}
      <div className="mb-4 lg:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileOpen(true)}
          className="gap-2"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filter Products
          {hasActiveFilters ? (
            <span className="ml-1 rounded-full bg-[var(--primary)] px-1.5 py-0.5 text-[10px] text-white">
              Active
            </span>
          ) : null}
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] h-fit">
        {filterPanel}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            tabIndex={-1}
            className="relative z-10 h-full w-80 max-w-full overflow-y-auto bg-[var(--surface)] p-5 shadow-xl outline-none"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
              <span className="text-sm font-semibold text-[var(--ink)]">
                Filter Products
              </span>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileOpen(false)}
                className="rounded p-1 text-[var(--ink-subtle)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </aside>
        </div>
      ) : null}
    </>
  );
}
