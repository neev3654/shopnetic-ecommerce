"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { requireAdmin, requireUser } from "@/lib/auth-helpers";
import {
  createReview,
  deleteReview,
  updateReview,
  type SerializedReview,
} from "@/lib/services/review.service";
import { reviewSchema } from "@/lib/validations/review";

function revalidateProductReviewPaths(productId: string): void {
  updateTag("products");
  updateTag(`product-${productId}`);
  updateTag(`reviews-${productId}`);
  revalidatePath("/");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
}

export async function addReviewAction(
  productId: string,
  rawInput: unknown
): Promise<ActionResult<SerializedReview>> {
  try {
    const user = await requireUser();
    const parsed = reviewSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const review = await createReview(user.id, productId, parsed.data);
    revalidateProductReviewPaths(productId);
    return actionSuccess("Review submitted successfully.", review);
  } catch (error) {
    return actionError(error, "Unable to submit review.");
  }
}

export async function updateReviewAction(
  reviewId: string,
  rawInput: unknown
): Promise<ActionResult<SerializedReview>> {
  try {
    const user = await requireUser();
    const parsed = reviewSchema.safeParse(rawInput);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const review = await updateReview(user.id, reviewId, parsed.data);
    revalidateProductReviewPaths(review.product);
    return actionSuccess("Review updated successfully.", review);
  } catch (error) {
    return actionError(error, "Unable to update review.");
  }
}

export async function deleteReviewAction(
  reviewId: string
): Promise<ActionResult<{ deleted: true; productId: string }>> {
  try {
    const user = await requireUser();
    const result = await deleteReview(
      { id: user.id, role: user.role },
      reviewId
    );
    revalidateProductReviewPaths(result.productId);
    return actionSuccess("Review deleted.", result);
  } catch (error) {
    return actionError(error, "Unable to delete review.");
  }
}

export async function adminDeleteReviewAction(
  reviewId: string
): Promise<ActionResult<{ deleted: true; productId: string }>> {
  try {
    const admin = await requireAdmin();
    const result = await deleteReview(
      { id: admin.id, role: admin.role },
      reviewId
    );
    revalidateProductReviewPaths(result.productId);
    revalidatePath("/admin/reviews");
    return actionSuccess("Review removed by admin.", result);
  } catch (error) {
    return actionError(error, "Unable to remove review.");
  }
}
