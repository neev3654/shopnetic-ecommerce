"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { Heart, Menu, Package, ShieldCheck, X } from "lucide-react";
import { LogoutFormButton } from "@/components/layout/LogoutFormButton";
import { NavLinks } from "@/components/layout/NavLinks";
import { SearchBox } from "@/components/layout/SearchBox";
import { useDialogFocusTrap } from "@/hooks/useDialogFocusTrap";
import type { SessionUser } from "@/lib/auth-helpers";

export interface MobileMenuProps {
  user: SessionUser | null;
}

export function MobileMenu({ user }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const handleClose = useCallback(() => setOpen(false), []);

  useDialogFocusTrap(open, drawerRef, handleClose);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] cursor-pointer"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          tabIndex={-1}
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-[var(--border)] bg-[var(--surface)] p-4 outline-none"
        >
          <div className="space-y-4">
            <SearchBox onSearch={() => setOpen(false)} />

            <NavLinks orientation="vertical" onNavigate={() => setOpen(false)} />

            <div className="border-t border-[var(--border)] pt-3 space-y-1">
              <Link
                href="/wishlist"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                Wishlist
              </Link>

              {user ? (
                <>
                  <Link
                    href="/orders"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  >
                    <Package className="h-4 w-4" aria-hidden="true" />
                    My Orders
                  </Link>
                  {user.role === "ADMIN" ? (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--primary)] hover:bg-indigo-50"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin Panel
                    </Link>
                  ) : null}
                  <LogoutFormButton
                    onBeforeLogout={() => setOpen(false)}
                    buttonClassName="font-medium"
                  />
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)] text-sm font-medium text-[var(--ink)]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary)] text-sm font-medium text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
