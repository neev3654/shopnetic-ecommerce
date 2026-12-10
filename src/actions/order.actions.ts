"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { requireAdmin, requireUser } from "@/lib/auth-helpers";
import {
  changeStatus,
  placeOrder,
  type SerializedOrder,
} from "@/lib/services/order.service";
import { shippingAddressSchema } from "@/lib/validations/checkout";
import {
  cancelOrderSchema,
  returnRequestSchema,
  updateStatusSchema,
} from "@/lib/validations/order";

function revalidateOrderAndProductPaths(
  orderId: string,
  affectedProductIds: string[] = []
): void {
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);

  if (affectedProductIds.length > 0) {
    revalidateTag("products", "max");
    revalidatePath("/");
    revalidatePath("/products");
    for (const productId of affectedProductIds) {
      revalidateTag(`product-${productId}`, "max");
      revalidatePath(`/products/${productId}`);
    }
  }
}

export async function placeOrderAction(
  rawInput: unknown
): Promise<ActionResult<{ orderId: string; clearLocalCart: true }>> {
  let createdOrderId: string | null = null;

  try {
    const user = await requireUser();
    const parsed = shippingAddressSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const { order, affectedProductIds } = await placeOrder(
      user.id,
      parsed.data
    );
    createdOrderId = order._id;
    revalidateOrderAndProductPaths(order._id, affectedProductIds);
  } catch (error) {
    return actionError(error, "Unable to place your order.");
  }

  redirect(`/orders/${createdOrderId}/success`);
}

export async function cancelOrderAction(
  orderId: string,
  rawInput: unknown
): Promise<ActionResult<SerializedOrder>> {
  try {
    const user = await requireUser();
    const parsed = cancelOrderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const { order, affectedProductIds } = await changeStatus({
      orderId,
      to: "CANCELLED",
      actor: { id: user.id, role: user.role },
      reason: parsed.data.reason,
    });

    revalidateOrderAndProductPaths(orderId, affectedProductIds);
    return actionSuccess("Order cancelled successfully.", order);
  } catch (error) {
    return actionError(error, "Unable to cancel this order.");
  }
}

export async function requestReturnAction(
  orderId: string,
  rawInput: unknown
): Promise<ActionResult<SerializedOrder>> {
  try {
    const user = await requireUser();
    const parsed = returnRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const { order, affectedProductIds } = await changeStatus({
      orderId,
      to: "RETURN_REQUESTED",
      actor: { id: user.id, role: user.role },
      reason: parsed.data.reason,
    });

    revalidateOrderAndProductPaths(orderId, affectedProductIds);
    return actionSuccess("Return request submitted.", order);
  } catch (error) {
    return actionError(error, "Unable to submit return request.");
  }
}

export async function adminUpdateOrderStatusAction(
  orderId: string,
  rawInput: unknown
): Promise<ActionResult<SerializedOrder>> {
  try {
    const admin = await requireAdmin();
    const parsed = updateStatusSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const { order, affectedProductIds } = await changeStatus({
      orderId,
      to: parsed.data.status,
      actor: { id: admin.id, role: admin.role },
      reason: parsed.data.reason,
    });

    revalidateOrderAndProductPaths(orderId, affectedProductIds);
    return actionSuccess("Order status updated.", order);
  } catch (error) {
    return actionError(error, "Unable to update order status.");
  }
}
