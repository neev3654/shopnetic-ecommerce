import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Heart } from "lucide-react";
import { CartBadge } from "@/components/layout/CartBadge";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { NavLinks } from "@/components/layout/NavLinks";
import { SearchBox } from "@/components/layout/SearchBox";
import { UserDropdown } from "@/components/layout/UserDropdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { getOptionalUser } from "@/lib/auth-helpers";

async function NavbarAuthControls() {
  await connection();
  const user = await getOptionalUser();

  return (
    <div className="flex items-center gap-2">
      <UserDropdown user={user} />
      <MobileMenu user={user} />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0" aria-label="Shopnetic Home">
            <Image
              src="/images/logo.svg"
              alt="Shopnetic"
              width={148}
              height={32}
              priority
              className="h-8 w-auto"
            />
          </Link>
          <NavLinks />
        </div>

        <div className="hidden md:block flex-1 max-w-sm">
          <SearchBox />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
          </Link>

          <CartBadge />

          <Suspense fallback={<Skeleton className="h-9 w-24" />}>
            <NavbarAuthControls />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
