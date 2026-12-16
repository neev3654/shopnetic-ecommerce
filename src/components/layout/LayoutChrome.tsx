"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export interface LayoutChromeProps {
  navbar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

function StorefrontOnlySlot({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  return isAdminRoute ? null : <>{children}</>;
}

function MainLandmarkSlot({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) {
    return <div className="flex min-h-screen flex-col">{children}</div>;
  }

  return <main className="flex-1">{children}</main>;
}

/**
 * Client wrapper around server-rendered Navbar, Footer, and route children
 * so /admin renders its own isolated admin chrome while storefront routes share Navbar/Footer.
 * Isolates `usePathname()` inside Suspense leaves so dynamic segments satisfy Cache Components.
 */
export function LayoutChrome({ navbar, footer, children }: LayoutChromeProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="h-16 border-b border-[var(--border)] bg-[var(--surface)]"
          />
        }
      >
        <StorefrontOnlySlot>{navbar}</StorefrontOnlySlot>
      </Suspense>

      <Suspense fallback={<main className="flex-1">{children}</main>}>
        <MainLandmarkSlot>{children}</MainLandmarkSlot>
      </Suspense>

      <Suspense fallback={null}>
        <StorefrontOnlySlot>{footer}</StorefrontOnlySlot>
      </Suspense>
    </div>
  );
}
