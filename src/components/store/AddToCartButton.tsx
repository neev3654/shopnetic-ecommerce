"use client";

import { ShoppingBag } from "lucide-react";
import { Button, toast } from "@/components/ui";
import { useCartStore } from "@/lib/stores";

export interface AddToCartButtonProps {
  productId: string;
  name: string;
  image: string;
  price: number;
  stock: number;
  variant?: string;
  quantity?: number;
  hasVariants?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AddToCartButton({
  productId,
  name,
  image,
  price,
  stock,
  variant,
  quantity = 1,
  hasVariants = false,
  size = "md",
  className,
}: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);

  const isOutOfStock = stock <= 0;
  const missingRequiredVariant = hasVariants && !variant?.trim();
  const isDisabled = isOutOfStock || missingRequiredVariant;

  const label = isOutOfStock
    ? "Out of Stock"
    : missingRequiredVariant
      ? "Select Variant"
      : "Add to Cart";

  const handleAdd = () => {
    if (isDisabled) return;

    const safeQty = Math.max(1, Math.min(stock, Math.floor(quantity)));
    addItem({
      productId,
      name,
      image,
      price,
      ...(variant?.trim() ? { variant: variant.trim() } : {}),
      quantity: safeQty,
      stock,
    });

    toast.success(
      `Added ${safeQty > 1 ? `${safeQty}× ` : ""}${name}${variant ? ` (${variant})` : ""} to cart.`
    );
  };

  return (
    <Button
      type="button"
      variant={isOutOfStock ? "secondary" : "primary"}
      size={size}
      disabled={isDisabled}
      onClick={handleAdd}
      className={className}
    >
      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
