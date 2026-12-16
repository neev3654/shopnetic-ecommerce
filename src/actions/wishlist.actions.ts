"use server";

import { Types } from "mongoose";
import { z } from "zod";
import {
  actionError,
  actionSuccess,
  actionValidationError,
  type ActionResult,
} from "@/lib/api-response";
import { connectToDatabase } from "@/lib/mongodb";
import {
  serializeProduct,
  type SerializedProduct,
} from "@/lib/services/product.service";
import { Product } from "@/models/Product";

const wishlistIdsSchema = z
  .array(z.string().trim().min(1))
  .max(50, "Wishlist cannot exceed 50 items");

export interface ResolvedWishlistResult {
  products: SerializedProduct[];
  unavailableIds: string[];
}

export async function resolveWishlistProductsAction(
  rawIds: unknown
): Promise<ActionResult<ResolvedWishlistResult>> {
  try {
    const parsed = wishlistIdsSchema.safeParse(rawIds);
    if (!parsed.success) {
      return actionValidationError(parsed.error);
    }

    const requestedIds = Array.from(new Set(parsed.data));
    if (requestedIds.length === 0) {
      return actionSuccess("Wishlist empty.", {
        products: [],
        unavailableIds: [],
      });
    }

    const validIds = requestedIds.filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return actionSuccess("Wishlist resolved.", {
        products: [],
        unavailableIds: requestedIds,
      });
    }

    await connectToDatabase();

    const docs = await Product.find({
      _id: { $in: validIds },
      isActive: true,
    }).lean();

    const byId = new Map<string, SerializedProduct>();
    for (const doc of docs) {
      const serialized = serializeProduct(doc);
      byId.set(serialized._id, serialized);
    }

    const products: SerializedProduct[] = [];
    const unavailableIds: string[] = [];

    for (const id of requestedIds) {
      const match = byId.get(id);
      if (match) {
        products.push(match);
      } else {
        unavailableIds.push(id);
      }
    }

    return actionSuccess("Wishlist resolved.", { products, unavailableIds });
  } catch (error) {
    return actionError(error, "Unable to load wishlist products.");
  }
}
