"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export interface SearchBoxProps {
  initialQuery?: string;
  onSearch?: () => void;
  className?: string;
}

export function SearchBox({
  initialQuery = "",
  onSearch,
  className = "",
}: SearchBoxProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    onSearch?.();
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <form
      role="search"
      aria-label="Search products"
      onSubmit={handleSubmit}
      className={`relative flex items-center ${className}`}
    >
      <label htmlFor="navbar-search" className="sr-only">
        Search products
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ink-subtle)]"
      />
      <input
        id="navbar-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products..."
        className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--primary)] focus:bg-[var(--surface)] transition-colors"
      />
    </form>
  );
}
