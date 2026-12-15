"use client";

import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import {
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  EmptyState,
  Skeleton,
  toast,
} from "@/components/ui";
import { useHydrated } from "@/hooks/useHydrated";
import {
  selectWishlistHasHydrated,
  selectWishlistIds,
  useWishlistStore,
} from "@/lib/stores";

function WishlistSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-9 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  );
}

export function WishlistPageClient() {
  const domHydrated = useHydrated();
  const storeHydrated = useWishlistStore(selectWishlistHasHydrated);
  const ids = useWishlistStore(selectWishlistIds);
  const remove = useWishlistStore((state) => state.remove);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);

  if (!domHydrated || !storeHydrated) {
    return <WishlistSkeleton />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Wishlist" },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Wishlist
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-subtle)]">
            {ids.length === 0
              ? "Save products here while browsing Shopnetic."
              : `${ids.length} saved product${ids.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {ids.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              clearWishlist();
              toast.success("Wishlist cleared.");
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear wishlist
          </Button>
        ) : null}
      </div>

      {ids.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-10 w-10" aria-hidden="true" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ids.map((productId) => (
            <Card key={productId}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-subtle)]">
                    Saved Product
                  </p>
                  <Link
                    href={`/products/${productId}`}
                    className="block truncate font-mono text-sm font-semibold text-[var(--primary)] hover:underline"
                  >
                    {productId}
                  </Link>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    remove(productId);
                    toast.success("Removed from wishlist.");
                  }}
                  aria-label={`Remove ${productId} from wishlist`}
                  className="text-[var(--danger)] hover:bg-red-50 hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
