"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import { ProductQuantitySelector } from "@/components/store/ProductQuantitySelector";
import { ProductVariantSelector } from "@/components/store/ProductVariantSelector";
import { WishlistToggle } from "@/components/store/WishlistToggle";
import type { IProductVariant } from "@/types";
import { formatPrice, resolveVariantSelection } from "@/lib/utils";

export interface ProductPurchaseControlsProps {
  productId: string;
  name: string;
  image: string;
  price: number;
  stock: number;
  variants: IProductVariant[];
}

export function ProductPurchaseControls({
  productId,
  name,
  image,
  price,
  stock,
  variants,
}: ProductPurchaseControlsProps) {
  const firstAvailableOption =
    variants
      .flatMap((group) => group.options)
      .find((opt) => (opt.stock ?? stock) > 0)?.value ?? "";

  const [selectedVariant, setSelectedVariant] = useState(firstAvailableOption);
  const [quantity, setQuantity] = useState(1);

  const { hasVariants, price: activePrice, stock: activeStock } =
    resolveVariantSelection(variants, price, stock, selectedVariant);

  const clampedQty =
    activeStock > 0 ? Math.max(1, Math.min(activeStock, quantity)) : 1;

  const handleVariantChange = (nextVariant: string) => {
    setSelectedVariant(nextVariant);
    const { stock: nextStock } = resolveVariantSelection(
      variants,
      price,
      stock,
      nextVariant
    );
    if (nextStock > 0 && quantity > nextStock) {
      setQuantity(nextStock);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">
          {formatPrice(activePrice)}
        </span>
        {activeStock <= 0 ? (
          <Badge variant="danger">Out of Stock</Badge>
        ) : activeStock <= 5 ? (
          <Badge variant="warning">Low Stock ({activeStock} left)</Badge>
        ) : (
          <Badge variant="success">In Stock ({activeStock} available)</Badge>
        )}
      </div>

      {hasVariants ? (
        <ProductVariantSelector
          variants={variants}
          basePrice={price}
          baseStock={stock}
          selectedVariant={selectedVariant}
          onSelectVariant={handleVariantChange}
        />
      ) : null}

      <ProductQuantitySelector
        quantity={clampedQty}
        maxStock={activeStock}
        onChange={setQuantity}
        disabled={activeStock <= 0}
      />

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <AddToCartButton
          productId={productId}
          name={name}
          image={image}
          price={activePrice}
          stock={activeStock}
          variant={selectedVariant || undefined}
          quantity={clampedQty}
          hasVariants={hasVariants}
          size="lg"
          className="flex-1 min-w-[180px]"
        />
        <WishlistToggle
          productId={productId}
          productName={name}
          display="button"
        />
      </div>
    </div>
  );
}
