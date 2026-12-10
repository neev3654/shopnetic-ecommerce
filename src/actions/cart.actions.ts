"use server";

import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { requireUser } from "@/lib/auth-helpers";
import {
  clearCart,
  mergeCart,
  setCart,
  type CartItemDTO,
} from "@/lib/services/cart.service";
import { syncCartSchema } from "@/lib/validations/cart";

function normalizeCartPayload(rawInput: unknown): unknown {
  if (Array.isArray(rawInput)) {
    return { items: rawInput };
  }
  return rawInput;
}

export async function syncCartAction(
  rawInput: unknown
): Promise<ActionResult<CartItemDTO[]>> {
  try {
    const user = await requireUser();
    const parsed = syncCartSchema.safeParse(normalizeCartPayload(rawInput));
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const items = await mergeCart(user.id, parsed.data.items);
    return actionSuccess("Cart synced successfully.", items);
  } catch (error) {
    return actionError(error, "Unable to sync your cart.");
  }
}

export async function saveCartAction(
  rawInput: unknown
): Promise<ActionResult<CartItemDTO[]>> {
  try {
    const user = await requireUser();
    const parsed = syncCartSchema.safeParse(normalizeCartPayload(rawInput));
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const items = await setCart(user.id, parsed.data.items);
    return actionSuccess("Cart saved.", items);
  } catch (error) {
    return actionError(error, "Unable to save your cart.");
  }
}

export async function clearCartAction(): Promise<ActionResult<CartItemDTO[]>> {
  try {
    const user = await requireUser();
    await clearCart(user.id);
    return actionSuccess("Cart cleared.", []);
  } catch (error) {
    return actionError(error, "Unable to clear your cart.");
  }
}
