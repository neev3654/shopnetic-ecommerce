"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui";
import type { ProductSortOption } from "@/lib/services/product.service";

export interface CatalogToolbarProps {
  basePath?: string;
  total: number;
  page: number;
  limit: number;
  currentSort: ProductSortOption;
  currentSearch?: string;
  showSearch?: boolean;
  showFilterChips?: boolean;
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export function CatalogToolbar({
  basePath = "/products",
  total,
  page,
  limit,
  currentSort,
  currentSearch = "",
  showSearch = true,
  showFilterChips = true,
}: CatalogToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevExternalSearch, setPrevExternalSearch] = useState(currentSearch);

  if (prevExternalSearch !== currentSearch) {
    setPrevExternalSearch(currentSearch);
    if (searchInput.trim() !== currentSearch.trim()) {
      setSearchInput(currentSearch);
    }
  }

  useEffect(() => {
    if (!showSearch) return;
    const trimmed = searchInput.trim();
    if (trimmed === currentSearch.trim()) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        next.set("search", trimmed);
      } else {
        next.delete("search");
      }
      next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${basePath}?${qs}` : basePath);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, currentSearch, searchParams, router, basePath, showSearch]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value && value.trim()) {
      next.set(key, value.trim());
    } else {
      next.delete(key);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const activeChips: Array<{ key: string; label: string }> = [];
  if (showFilterChips) {
    const filterKeys: Array<[string, string]> = [
      ["category", "Category"],
      ["subCategory", "Subcategory"],
      ["brand", "Brand"],
      ["minPrice", "Min ₹"],
      ["maxPrice", "Max ₹"],
      ["search", "Search"],
    ];
    for (const [key, label] of filterKeys) {
      const val = searchParams.get(key);
      if (val) {
        activeChips.push({ key, label: `${label}: ${val}` });
      }
    }
  }

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(total, page * limit);

  return (
    <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {showSearch ? (
          <div className="relative flex-1 max-w-md">
            <label htmlFor="catalog-search-input" className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
              aria-hidden="true"
            />
            <Input
              id="catalog-search-input"
              type="search"
              placeholder="Search products, brands..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="pl-9 pr-8"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput("");
                  updateParam("search", null);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-[var(--ink-subtle)]">
            Showing {startIndex}–{endIndex} of {total} product
            {total === 1 ? "" : "s"}
          </p>
        )}

        <div className="flex items-center gap-3">
          {showSearch ? (
            <p className="hidden text-xs text-[var(--ink-subtle)] sm:block">
              {startIndex}–{endIndex} of {total}
            </p>
          ) : null}
          <div className="w-48">
            <label htmlFor="catalog-sort-select" className="sr-only">
              Sort products
            </label>
            <Select
              id="catalog-sort-select"
              aria-label="Sort products"
              value={currentSort}
              options={SORT_OPTIONS}
              onChange={(event) => updateParam("sort", event.target.value)}
            />
          </div>
        </div>
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <span className="text-xs font-medium text-[var(--ink-subtle)]">
            Active:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                if (chip.key === "search") setSearchInput("");
                updateParam(chip.key, null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-[var(--primary)] hover:bg-indigo-100 cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
