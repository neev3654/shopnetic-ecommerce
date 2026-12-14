"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

export interface LayoutChromeProps {
  navbar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

/**
 * Client wrapper around server-rendered Navbar, Footer, and route children
 * so /admin renders its own isolated admin chrome while storefront routes share Navbar/Footer.
 */
export function LayoutChrome({ navbar, footer, children }: LayoutChromeProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) {
    return <div className="min-h-screen flex flex-col">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {navbar}
      <main className="flex-1">{children}</main>
      {footer}
    </div>
  );
}
