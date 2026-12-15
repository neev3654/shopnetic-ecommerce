import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" aria-label="Shopnetic Home" className="inline-block">
              <Image
                src="/images/logo.svg"
                alt="Shopnetic"
                width={136}
                height={30}
                className="h-[30px] w-[136px]"
              />
            </Link>
            <p className="text-sm text-[var(--ink-subtle)]">
              Curated everyday essentials, electronics, apparel, and home goods with transparent Cash on Delivery checkout.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
              Shop
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-muted)]">
              <li>
                <Link href="/products" className="hover:text-[var(--primary)]">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Electronics"
                  className="hover:text-[var(--primary)]"
                >
                  Electronics
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Fashion"
                  className="hover:text-[var(--primary)]"
                >
                  Fashion
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Home%20%26%20Living"
                  className="hover:text-[var(--primary)]"
                >
                  Home &amp; Living
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-muted)]">
              <li>
                <Link href="/orders" className="hover:text-[var(--primary)]">
                  My Orders
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-[var(--primary)]">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[var(--primary)]">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
              Company
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-muted)]">
              <li>
                <Link href="/about" className="hover:text-[var(--primary)]">
                  About Shopnetic
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[var(--primary)]">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--primary)]">
                  Terms &amp; Return Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--ink-subtle)] sm:flex-row">
          <p>&copy; 2026 Shopnetic. All rights reserved.</p>
          <p>Cash on Delivery · 7-day hassle-free returns</p>
        </div>
      </div>
    </footer>
  );
}
