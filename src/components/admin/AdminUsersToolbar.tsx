"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui";

export interface AdminUsersToolbarProps {
  currentSearch?: string;
}

export function AdminUsersToolbar({ currentSearch = "" }: AdminUsersToolbarProps) {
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
      router.push(qs ? `/admin/users?${qs}` : "/admin/users");
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, currentSearch, searchParams, router]);

  return (
    <div className="w-full max-w-md space-y-1.5">
      <label
        htmlFor="admin-users-search"
        className="block text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]"
      >
        Search Users
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
          aria-hidden="true"
        />
        <Input
          id="admin-users-search"
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by customer name or email..."
          className="pl-9 pr-9"
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              router.push("/admin/users");
            }}
            aria-label="Clear user search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
