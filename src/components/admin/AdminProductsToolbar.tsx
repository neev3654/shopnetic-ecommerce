"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button, Input, Select } from "@/components/ui";
import type { CategoryTreeNode } from "@/lib/services/product.service";

export interface AdminProductsToolbarProps {
  categoriesTree: CategoryTreeNode[];
  currentSearch?: string;
  currentCategory?: string;
}

export function AdminProductsToolbar({
  categoriesTree,
  currentSearch = "",
  currentCategory = "",
}: AdminProductsToolbarProps) {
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
      router.push(qs ? `/admin/products?${qs}` : "/admin/products");
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, currentSearch, searchParams, router]);

  const handleCategoryChange = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value.trim()) {
      next.set("category", value.trim());
    } else {
      next.delete("category");
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `/admin/products?${qs}` : "/admin/products");
  };

  const handleClearFilters = () => {
    setSearchInput("");
    router.push("/admin/products");
  };

  const hasFilters = Boolean(currentSearch.trim() || currentCategory.trim());

  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-1.5">
        <label
          htmlFor="admin-products-search"
          className="block text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]"
        >
          Search Products
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
            aria-hidden="true"
          />
          <Input
            id="admin-products-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Name, brand, category, or description..."
            className="pl-9 pr-9"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                const next = new URLSearchParams(searchParams.toString());
                next.delete("search");
                next.delete("page");
                const qs = next.toString();
                router.push(qs ? `/admin/products?${qs}` : "/admin/products");
              }}
              aria-label="Clear product search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="w-full space-y-1.5 sm:w-64">
        <label
          htmlFor="admin-products-category"
          className="block text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]"
        >
          Category
        </label>
        <Select
          id="admin-products-category"
          value={currentCategory}
          onChange={(event) => handleCategoryChange(event.target.value)}
          options={[
            { value: "", label: "All Categories" },
            ...categoriesTree.map((node) => ({
              value: node.category,
              label: `${node.category} (${node.totalCount})`,
            })),
          ]}
        />
      </div>

      {hasFilters ? (
        <Button type="button" variant="outline" onClick={handleClearFilters}>
          Reset Filters
        </Button>
      ) : null}
    </div>
  );
}
