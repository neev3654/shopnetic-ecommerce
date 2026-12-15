"use client";

import { useState } from "react";
import type { IProductVariant } from "@/types";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import { ProductVariantSelector } from "@/components/store/ProductVariantSelector";
import { resolveVariantSelection } from "@/lib/utils";

export interface ProductCardQuickActionsProps {
  productId: string;
  name: string;
  image: string;
  price: number;
  stock: number;
  variants: IProductVariant[];
}

export function ProductCardQuickActions({
  productId,
  name,
  image,
  price,
  stock,
  variants,
}: ProductCardQuickActionsProps) {
  const [selectedVariant, setSelectedVariant] = useState("");
  const { hasVariants, price: effectivePrice, stock: effectiveStock } =
    resolveVariantSelection(variants, price, stock, selectedVariant);

  return (
    <div className="space-y-2">
      {hasVariants && stock > 0 ? (
        <ProductVariantSelector
          variants={variants}
          basePrice={price}
          baseStock={stock}
          selectedVariant={selectedVariant}
          onSelectVariant={setSelectedVariant}
          compact
        />
      ) : null}

      <AddToCartButton
        productId={productId}
        name={name}
        image={image}
        price={effectivePrice}
        stock={effectiveStock}
        variant={selectedVariant || undefined}
        hasVariants={hasVariants}
        size="sm"
        className="w-full"
      />
    </div>
  );
}
