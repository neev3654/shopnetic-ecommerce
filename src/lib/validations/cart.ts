import { z } from "zod";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid product ID");

export const cartItemSchema = z.object({
  productId: objectIdSchema,
  variant: z
    .string()
    .trim()
    .max(120, "Variant cannot exceed 120 characters")
    .optional(),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(99, "Quantity cannot exceed 99"),
});

export const syncCartSchema = z.object({
  items: z
    .array(cartItemSchema)
    .max(50, "Cart cannot contain more than 50 items"),
});

export const updateCartItemSchema = z.object({
  productId: objectIdSchema,
  variant: z
    .string()
    .trim()
    .max(120, "Variant cannot exceed 120 characters")
    .optional(),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(0, "Quantity cannot be negative")
    .max(99, "Quantity cannot exceed 99"),
});

export type CartItemInput = z.infer<typeof cartItemSchema>;
export type SyncCartInput = z.infer<typeof syncCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
