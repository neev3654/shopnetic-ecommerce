"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Heart, LogOut, Package, ShieldCheck, User } from "lucide-react";
import { logoutAction } from "@/actions/auth.actions";
import type { SessionUser } from "@/lib/auth-helpers";

export interface UserDropdownProps {
  user: SessionUser | null;
}

export function UserDropdown({ user }: UserDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) {
    return (
      <div className="hidden sm:flex items-center gap-2">
        <Link
          href="/login"
          className="inline-flex h-9 items-center rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
        >
          Login
        </Link>
        <Link
          href="/register"
          className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--primary)] px-3.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)] transition-colors"
        >
          Register
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
      >
        <User className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
        <span className="hidden sm:inline max-w-[120px] truncate">
          {user.name ?? "Account"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-subtle)]" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-modal)] z-40"
        >
          <div className="border-b border-[var(--border)] px-3 py-2">
            <p className="truncate text-sm font-medium text-[var(--ink)]">
              {user.name ?? "Customer"}
            </p>
            {user.email ? (
              <p className="truncate text-xs text-[var(--ink-subtle)]">
                {user.email}
              </p>
            ) : null}
          </div>

          <Link
            href="/orders"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            My Orders
          </Link>

          <Link
            href="/wishlist"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            Wishlist
          </Link>

          {user.role === "ADMIN" ? (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--primary)] hover:bg-indigo-50"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Panel
            </Link>
          ) : null}

          <form
            action={async () => {
              setOpen(false);
              await logoutAction();
            }}
            className="mt-1 border-t border-[var(--border)] pt-1"
          >
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm text-[var(--danger)] hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
