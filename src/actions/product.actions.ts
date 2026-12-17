"use server";

import { revalidatePath, updateTag } from "next/cache";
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
import { slugifyCategory } from "@/lib/utils";
import { productPatchSchema, productSchema } from "@/lib/validations/product";

function revalidateProductCaches(
  id?: string,
  category?: string,
  subCategory?: string
): void {
  updateTag("products");
  if (id) {
    updateTag(`product-${id}`);
    revalidatePath(`/products/${id}`);
    revalidatePath(`/admin/products/${id}/edit`);
  }
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  if (category) {
    const categorySlug = slugifyCategory(category);
    if (categorySlug) {
      revalidatePath(`/categories/${categorySlug}`);
      if (subCategory) {
        const subCategorySlug = slugifyCategory(subCategory);
        if (subCategorySlug) {
          revalidatePath(`/categories/${categorySlug}/${subCategorySlug}`);
        }
      }
    }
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
    revalidateProductCaches(product._id, product.category, product.subCategory);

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
    revalidateProductCaches(product._id, product.category, product.subCategory);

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
