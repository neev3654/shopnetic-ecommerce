import { z } from "zod";

export const productVariantOptionSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, "Option value is required")
    .max(80, "Option value cannot exceed 80 characters"),
  price: z.number().positive("Variant price must be greater than 0").optional(),
  stock: z
    .number()
    .int("Variant stock must be a whole number")
    .min(0, "Variant stock cannot be negative")
    .optional(),
});

export const productVariantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Variant name is required")
    .max(60, "Variant name cannot exceed 60 characters"),
  options: z
    .array(productVariantOptionSchema)
    .min(1, "Each variant must have at least one option"),
});

const baseProductFields = {
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(160, "Product name cannot exceed 160 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(5000, "Description cannot exceed 5000 characters"),
  price: z.number().positive("Price must be greater than 0"),
  stock: z
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative"),
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters")
    .max(80, "Category cannot exceed 80 characters"),
  subCategory: z
    .string()
    .trim()
    .min(2, "Sub-category must be at least 2 characters")
    .max(80, "Sub-category cannot exceed 80 characters"),
  brand: z
    .string()
    .trim()
    .min(1, "Brand is required")
    .max(80, "Brand cannot exceed 80 characters"),
  images: z
    .array(z.string().trim().pipe(z.url("Each image must be a valid URL")))
    .min(1, "At least one product image URL is required"),
  variants: z.array(productVariantSchema),
  isActive: z.boolean(),
};

export const productSchema = z.object({
  ...baseProductFields,
  variants: baseProductFields.variants.default([]),
  isActive: baseProductFields.isActive.default(true),
});

export const productPatchSchema = z
  .object(baseProductFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the product",
  });

export type ProductVariantOptionInput = z.infer<
  typeof productVariantOptionSchema
>;
export type ProductVariantInput = z.infer<typeof productVariantSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ProductPatchInput = z.infer<typeof productPatchSchema>;
