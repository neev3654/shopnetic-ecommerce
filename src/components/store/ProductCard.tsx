import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Badge, Card, CardContent, StarRating } from "@/components/ui";
import { ProductCardQuickActions } from "@/components/store/ProductCardQuickActions";
import { WishlistToggle } from "@/components/store/WishlistToggle";
import type { SerializedProduct } from "@/lib/services/product.service";
import { formatPrice, slugifyCategory } from "@/lib/utils";

export interface ProductCardProps {
  product: SerializedProduct;
  priorityImage?: boolean;
}

export function ProductCard({
  product,
  priorityImage = false,
}: ProductCardProps) {
  const primaryImage = product.images[0] ?? "";
  const categorySlug = slugifyCategory(product.category);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-muted)]">
        <Link
          href={`/products/${product._id}`}
          prefetch={true}
          className="block h-full w-full"
        >
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              priority={priorityImage}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--ink-subtle)]">
              <ShoppingBag className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </Link>

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
          {isOutOfStock ? (
            <Badge variant="danger">Out of Stock</Badge>
          ) : isLowStock ? (
            <Badge variant="warning">Only {product.stock} left</Badge>
          ) : null}
        </div>

        <div className="absolute right-2.5 top-2.5">
          <WishlistToggle productId={product._id} productName={product.name} />
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
            <Link
              href={`/categories/${categorySlug}`}
              className="truncate font-medium hover:text-[var(--primary)] transition-colors"
            >
              {product.category}
            </Link>
            <span className="shrink-0 font-medium">{product.brand}</span>
          </div>

          <Link
            href={`/products/${product._id}`}
            prefetch={true}
            className="block font-semibold text-[var(--ink)] line-clamp-2 hover:text-[var(--primary)] transition-colors"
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
          <p className="text-lg font-bold text-[var(--ink)]">
            {formatPrice(product.price)}
          </p>

          <ProductCardQuickActions
            productId={product._id}
            name={product.name}
            image={primaryImage}
            price={product.price}
            stock={product.stock}
            variants={product.variants}
          />
        </div>
      </CardContent>
    </Card>
  );
}
