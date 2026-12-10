import { z } from "zod";
import { ORDER_STATUSES, requiresReason } from "@/lib/order-status";

export const updateStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUSES),
    reason: z
      .string()
      .trim()
      .max(500, "Reason cannot exceed 500 characters")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (requiresReason(data.status)) {
      const trimmed = data.reason?.trim() ?? "";
      if (trimmed.length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["reason"],
          message:
            "A reason of at least 5 characters is required for this status update",
        });
      }
    }
  });

export const cancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Cancellation reason must be at least 5 characters")
    .max(500, "Cancellation reason cannot exceed 500 characters"),
});

export const returnRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Return reason must be at least 10 characters")
    .max(500, "Return reason cannot exceed 500 characters"),
});

export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type ReturnRequestInput = z.infer<typeof returnRequestSchema>;
