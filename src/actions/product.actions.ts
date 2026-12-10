"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-helpers";
import {
  createProduct,
  deleteProduct,
  updateProduct,
  type DeleteProductResult,
  type SerializedProduct,
} from "@/lib/services/product.service";
import { productPatchSchema, productSchema } from "@/lib/validations/product";

function revalidateProductCaches(id?: string, category?: string): void {
  revalidateTag("products", "max");
  if (id) {
    revalidateTag(`product-${id}`, "max");
    revalidatePath(`/products/${id}`);
  }
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/products");
  if (category) {
    revalidatePath(`/categories/${encodeURIComponent(category)}`);
  }
}

export async function createProductAction(
  rawInput: unknown
): Promise<ActionResult<SerializedProduct>> {
  try {
    await requireAdmin();

    const parsed = productSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const product = await createProduct(parsed.data);
    revalidateProductCaches(product._id, product.category);

    return actionSuccess("Product created successfully.", product);
  } catch (error) {
    return actionError(error, "Unable to create product.");
  }
}

export async function updateProductAction(
  id: string,
  rawInput: unknown
): Promise<ActionResult<SerializedProduct>> {
  try {
    await requireAdmin();

    const parsed = productPatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const product = await updateProduct(id, parsed.data);
    revalidateProductCaches(product._id, product.category);

    return actionSuccess("Product updated successfully.", product);
  } catch (error) {
    return actionError(error, "Unable to update product.");
  }
}

export async function deleteProductAction(
  id: string
): Promise<ActionResult<DeleteProductResult>> {
  try {
    await requireAdmin();

    const result = await deleteProduct(id);
    revalidateProductCaches(id, result.category);

    const message = result.softDeleted
      ? "Product is referenced by existing orders and has been deactivated."
      : "Product deleted permanently.";

    return actionSuccess(message, result);
  } catch (error) {
    return actionError(error, "Unable to delete product.");
  }
}
