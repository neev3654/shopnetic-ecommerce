import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { IProductVariant } from "@/types";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "₹0";
  }
  return Number.isInteger(amount)
    ? inrFormatter.format(amount)
    : inrPreciseFormatter.format(amount);
}

export function formatDate(
  input: Date | string,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
  },
  timeZone = "Asia/Kolkata"
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-IN", {
    ...options,
    timeZone,
  }).format(date);
}

export function formatDateTime(
  input: Date | string,
  timeZone = "Asia/Kolkata"
): string {
  return formatDate(
    input,
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
    timeZone
  );
}

export function truncateText(text: string, maxLength = 120): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

/** Ensures a client/query redirect target stays a relative in-app path. */
export function sanitizeRelativePath(
  rawUrl?: string | null,
  fallback = "/"
): string {
  const trimmed = (rawUrl ?? "").trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }
  return trimmed;
}

export function firstQueryParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function slugifyCategory(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function resolveVariantSelection(
  variants: IProductVariant[],
  basePrice: number,
  baseStock: number,
  selectedVariant?: string
): {
  hasVariants: boolean;
  price: number;
  stock: number;
  selectedOptionFound: boolean;
} {
  const hasVariants = variants.some((group) => group.options.length > 0);
  if (!hasVariants || !selectedVariant?.trim()) {
    return {
      hasVariants,
      price: basePrice,
      stock: baseStock,
      selectedOptionFound: false,
    };
  }

  for (const group of variants) {
    const match = group.options.find((opt) => opt.value === selectedVariant);
    if (match) {
      return {
        hasVariants,
        price: match.price ?? basePrice,
        stock: match.stock ?? baseStock,
        selectedOptionFound: true,
      };
    }
  }

  return {
    hasVariants,
    price: basePrice,
    stock: baseStock,
    selectedOptionFound: false,
  };
}
