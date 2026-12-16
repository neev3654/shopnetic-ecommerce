"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { resolveWishlistProductsAction } from "@/actions/wishlist.actions";
import { ProductVariantSelector } from "@/components/store/ProductVariantSelector";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  EmptyState,
  ProductCardSkeleton,
  Skeleton,
  StarRating,
  toast,
} from "@/components/ui";
import { useHydrated } from "@/hooks/useHydrated";
import type { SerializedProduct } from "@/lib/services/product.service";
import {
  selectWishlistHasHydrated,
  selectWishlistIds,
  useCartStore,
  useWishlistStore,
} from "@/lib/stores";
import { formatPrice, resolveVariantSelection } from "@/lib/utils";

function WishlistSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-9 w-48" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}

interface WishlistProductCardProps {
  product: SerializedProduct;
  onMoveToCart: (product: SerializedProduct, variant?: string) => void;
  onRemove: (productId: string, name: string) => void;
}

function WishlistProductCard({
  product,
  onMoveToCart,
  onRemove,
}: WishlistProductCardProps) {
  const [selectedVariant, setSelectedVariant] = useState("");
  const { hasVariants, price, stock } = resolveVariantSelection(
    product.variants,
    product.price,
    product.stock,
    selectedVariant
  );

  const primaryImage = product.images[0] ?? "";
  const isOutOfStock = stock <= 0;
  const needsVariant = hasVariants && !selectedVariant;

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <Link
        href={`/products/${product._id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-muted)]"
      >
        {primaryImage ? (
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
            <ShoppingBag className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
      </Link>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
            <span>{product.category}</span>
            <span>{product.brand}</span>
          </div>

          <Link
            href={`/products/${product._id}`}
            className="block font-semibold text-[var(--ink)] hover:text-[var(--primary)] transition-colors"
          >
            {product.name}
          </Link>

          <StarRating
            value={product.rating}
            size="sm"
            showValue
            count={product.numReviews}
          />
        </div>

        <div className="space-y-3 border-t border-[var(--border)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-lg font-bold text-[var(--ink)]">
              {formatPrice(price)}
            </p>
            {isOutOfStock ? (
              <Badge variant="danger">Out of Stock</Badge>
            ) : stock <= 5 ? (
              <Badge variant="warning">Only {stock} left</Badge>
            ) : null}
          </div>

          {hasVariants && stock > 0 ? (
            <ProductVariantSelector
              variants={product.variants}
              basePrice={product.price}
              baseStock={product.stock}
              selectedVariant={selectedVariant}
              onSelectVariant={setSelectedVariant}
              compact
            />
          ) : null}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={isOutOfStock ? "secondary" : "primary"}
              size="sm"
              disabled={isOutOfStock || needsVariant}
              onClick={() => onMoveToCart(product, selectedVariant || undefined)}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {isOutOfStock
                ? "Out of Stock"
                : needsVariant
                  ? "Select Variant"
                  : "Move to Cart"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onRemove(product._id, product.name)}
              aria-label={`Remove ${product.name} from wishlist`}
              className="text-[var(--danger)] hover:bg-red-50 hover:text-[var(--danger)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function WishlistPageClient() {
  const domHydrated = useHydrated();
  const storeHydrated = useWishlistStore(selectWishlistHasHydrated);
  const ids = useWishlistStore(selectWishlistIds);
  const removeFromWishlist = useWishlistStore((state) => state.remove);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const addToCart = useCartStore((state) => state.addItem);

  const isReady = domHydrated && storeHydrated;
  const idsKey = ids.join(",");

  const [resolved, setResolved] = useState<{
    key: string;
    products: SerializedProduct[];
    unavailableIds: string[];
    error: string | null;
  }>({
    key: "",
    products: [],
    unavailableIds: [],
    error: null,
  });

  useEffect(() => {
    if (!isReady || ids.length === 0) return;

    let cancelled = false;
    void resolveWishlistProductsAction(ids).then((res) => {
      if (cancelled) return;
      if (res.success && res.data) {
        setResolved({
          key: idsKey,
          products: res.data.products,
          unavailableIds: res.data.unavailableIds,
          error: null,
        });
      } else {
        setResolved({
          key: idsKey,
          products: [],
          unavailableIds: [],
          error: res.message || "Could not load saved products.",
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isReady, idsKey, ids]);

  if (!isReady) {
    return <WishlistSkeleton />;
  }

  const isLoading = ids.length > 0 && resolved.key !== idsKey;
  const products = ids.length === 0 ? [] : resolved.products;
  const unavailableIds = ids.length === 0 ? [] : resolved.unavailableIds;

  const handleMoveToCart = (product: SerializedProduct, variant?: string) => {
    const { price, stock } = resolveVariantSelection(
      product.variants,
      product.price,
      product.stock,
      variant
    );
    if (stock <= 0) return;

    addToCart({
      productId: product._id,
      name: product.name,
      image: product.images[0] ?? "",
      price,
      ...(variant ? { variant } : {}),
      quantity: 1,
      stock,
    });
    removeFromWishlist(product._id);
    toast.success(`Moved ${product.name} to cart.`);
  };

  const handleRemove = (id: string, name: string) => {
    removeFromWishlist(id);
    toast.success(`Removed ${name} from wishlist.`);
  };

  const handlePruneUnavailable = () => {
    for (const id of unavailableIds) {
      removeFromWishlist(id);
    }
    toast.success("Removed unavailable items from wishlist.");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Wishlist" }]} />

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

      {resolved.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{resolved.error}</span>
        </div>
      ) : null}

      {!isLoading && unavailableIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              {unavailableIds.length} saved item
              {unavailableIds.length === 1 ? " is" : "s are"} no longer available
              or inactive.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePruneUnavailable}
          >
            Remove unavailable items
          </Button>
        </div>
      ) : null}

      {ids.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-10 w-10" aria-hidden="true" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      ) : isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <ProductCardSkeleton />
          <ProductCardSkeleton />
          <ProductCardSkeleton />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-10 w-10" aria-hidden="true" />}
          title="No active saved products found"
          description="The items in your wishlist are currently unavailable."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <WishlistProductCard
              key={product._id}
              product={product}
              onMoveToCart={handleMoveToCart}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
