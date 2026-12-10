import mongoose, { Types, type ClientSession } from "mongoose";
import { AppError, ConflictError, NotFoundError } from "@/lib/api-response";
import { AuthError } from "@/lib/auth-helpers";
import { connectToDatabase } from "@/lib/mongodb";
import type { ReviewInput } from "@/lib/validations/review";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Review } from "@/models/Review";
import type { UserRole } from "@/types";

export interface SerializedReview {
  _id: string;
  product: string;
  user: {
    _id: string;
    name: string;
  };
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedReviewsResult {
  items: SerializedReview[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CanUserReviewResult {
  canReview: boolean;
  verifiedPurchase: boolean;
  alreadyReviewed: boolean;
  reason?: string;
}

function assertValidObjectId(id: string, label = "ID"): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400, "INVALID_ID");
  }
}

async function recalculateProductRating(
  productId: string,
  session: ClientSession
): Promise<void> {
  const stats = await Review.aggregate<{
    avgRating: number;
    numReviews: number;
  }>([
    { $match: { product: new Types.ObjectId(productId) } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]).session(session);

  const avgRating =
    stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const numReviews = stats.length > 0 ? stats[0].numReviews : 0;

  await Product.updateOne(
    { _id: productId },
    { $set: { rating: avgRating, numReviews } },
    { session }
  );
}

export async function listReviews(
  productId: string,
  options: { page?: number; limit?: number } = {}
): Promise<PaginatedReviewsResult> {
  assertValidObjectId(productId, "product ID");
  await connectToDatabase();

  const productExists = await Product.exists({
    _id: productId,
    isActive: true,
  });
  if (!productExists) {
    throw new NotFoundError("Product not found");
  }

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 10)));
  const skip = (page - 1) * limit;

  const [docs, total] = await Promise.all([
    Review.find({ product: productId })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ product: productId }),
  ]);

  const userIds = docs
    .map((doc) => {
      const userObj = doc.user as unknown as
        | { _id?: Types.ObjectId; name?: string }
        | Types.ObjectId;
      return userObj && typeof userObj === "object" && "_id" in userObj
        ? userObj._id
        : (userObj as Types.ObjectId);
    })
    .filter((id): id is Types.ObjectId => Boolean(id));

  const verifiedBuyerIds =
    userIds.length > 0
      ? await Order.distinct("user", {
          user: { $in: userIds },
          status: "DELIVERED",
          "items.product": productId,
        })
      : [];

  const verifiedSet = new Set(
    verifiedBuyerIds.map((id) => (id as Types.ObjectId).toString())
  );

  const items: SerializedReview[] = docs.map((doc) => {
    const populatedUser = doc.user as unknown as {
      _id: Types.ObjectId;
      name?: string;
    };
    const userIdStr = populatedUser._id.toString();

    return {
      _id: doc._id.toString(),
      product: doc.product.toString(),
      user: {
        _id: userIdStr,
        name: populatedUser.name ?? "Customer",
      },
      rating: doc.rating,
      comment: doc.comment,
      verifiedPurchase: verifiedSet.has(userIdStr),
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : String(doc.createdAt),
      updatedAt:
        doc.updatedAt instanceof Date
          ? doc.updatedAt.toISOString()
          : String(doc.updatedAt),
    };
  });

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function canUserReview(
  userId: string,
  productId: string
): Promise<CanUserReviewResult> {
  assertValidObjectId(productId, "product ID");
  await connectToDatabase();

  const [hasDeliveredOrder, existingReview] = await Promise.all([
    Order.exists({
      user: userId,
      status: "DELIVERED",
      "items.product": productId,
    }),
    Review.exists({
      user: userId,
      product: productId,
    }),
  ]);

  const verifiedPurchase = Boolean(hasDeliveredOrder);
  const alreadyReviewed = Boolean(existingReview);

  if (!verifiedPurchase) {
    return {
      canReview: false,
      verifiedPurchase: false,
      alreadyReviewed,
      reason: "Only customers who have received this product can leave a review.",
    };
  }

  if (alreadyReviewed) {
    return {
      canReview: false,
      verifiedPurchase: true,
      alreadyReviewed: true,
      reason: "You have already reviewed this product.",
    };
  }

  return {
    canReview: true,
    verifiedPurchase: true,
    alreadyReviewed: false,
  };
}

export async function createReview(
  userId: string,
  productId: string,
  data: ReviewInput
): Promise<SerializedReview> {
  assertValidObjectId(productId, "product ID");
  await connectToDatabase();

  const session = await mongoose.startSession();
  let createdReviewId: string | null = null;

  try {
    await session.withTransaction(async () => {
      const productExists = await Product.exists({ _id: productId }).session(
        session
      );
      if (!productExists) {
        throw new NotFoundError("Product not found");
      }

      const deliveredOrder = await Order.exists({
        user: userId,
        status: "DELIVERED",
        "items.product": productId,
      }).session(session);

      if (!deliveredOrder) {
        throw new AuthError(
          "Only customers who have received this product can leave a review.",
          403
        );
      }

      const duplicate = await Review.exists({
        user: userId,
        product: productId,
      }).session(session);

      if (duplicate) {
        throw new ConflictError("You have already reviewed this product.");
      }

      const [created] = await Review.create(
        [
          {
            product: new Types.ObjectId(productId),
            user: new Types.ObjectId(userId),
            rating: data.rating,
            comment: data.comment,
          },
        ],
        { session }
      );

      createdReviewId = created._id.toString();
      await recalculateProductRating(productId, session);
    });
  } finally {
    await session.endSession();
  }

  const populated = await Review.findById(createdReviewId)
    .populate("user", "name")
    .lean();

  if (!populated) {
    throw new AppError("Failed to create review.", 500, "REVIEW_CREATE_FAILED");
  }

  const populatedUser = populated.user as unknown as {
    _id: Types.ObjectId;
    name?: string;
  };

  return {
    _id: populated._id.toString(),
    product: populated.product.toString(),
    user: {
      _id: populatedUser._id.toString(),
      name: populatedUser.name ?? "Customer",
    },
    rating: populated.rating,
    comment: populated.comment,
    verifiedPurchase: true,
    createdAt:
      populated.createdAt instanceof Date
        ? populated.createdAt.toISOString()
        : String(populated.createdAt),
    updatedAt:
      populated.updatedAt instanceof Date
        ? populated.updatedAt.toISOString()
        : String(populated.updatedAt),
  };
}

export async function updateReview(
  userId: string,
  reviewId: string,
  data: ReviewInput
): Promise<SerializedReview> {
  assertValidObjectId(reviewId, "review ID");
  await connectToDatabase();

  const session = await mongoose.startSession();
  let productId = "";

  try {
    await session.withTransaction(async () => {
      const review = await Review.findById(reviewId).session(session);
      if (!review) {
        throw new NotFoundError("Review not found");
      }

      if (review.user.toString() !== userId) {
        throw new AuthError("You can only edit your own reviews.", 403);
      }

      review.rating = data.rating;
      review.comment = data.comment;
      await review.save({ session });

      productId = review.product.toString();
      await recalculateProductRating(productId, session);
    });
  } finally {
    await session.endSession();
  }

  const updated = await Review.findById(reviewId)
    .populate("user", "name")
    .lean();

  if (!updated) {
    throw new NotFoundError("Review not found");
  }

  const populatedUser = updated.user as unknown as {
    _id: Types.ObjectId;
    name?: string;
  };

  return {
    _id: updated._id.toString(),
    product: updated.product.toString(),
    user: {
      _id: populatedUser._id.toString(),
      name: populatedUser.name ?? "Customer",
    },
    rating: updated.rating,
    comment: updated.comment,
    verifiedPurchase: true,
    createdAt:
      updated.createdAt instanceof Date
        ? updated.createdAt.toISOString()
        : String(updated.createdAt),
    updatedAt:
      updated.updatedAt instanceof Date
        ? updated.updatedAt.toISOString()
        : String(updated.updatedAt),
  };
}

export async function deleteReview(
  actor: { id: string; role: UserRole },
  reviewId: string
): Promise<{ deleted: true; productId: string }> {
  assertValidObjectId(reviewId, "review ID");
  await connectToDatabase();

  const session = await mongoose.startSession();
  let productId = "";

  try {
    await session.withTransaction(async () => {
      const review = await Review.findById(reviewId).session(session);
      if (!review) {
        throw new NotFoundError("Review not found");
      }

      if (actor.role !== "ADMIN" && review.user.toString() !== actor.id) {
        throw new AuthError("You can only delete your own reviews.", 403);
      }

      productId = review.product.toString();
      await Review.deleteOne({ _id: review._id }).session(session);
      await recalculateProductRating(productId, session);
    });
  } finally {
    await session.endSession();
  }

  return { deleted: true, productId };
}

export interface AdminReviewListItem {
  _id: string;
  rating: number;
  comment: string;
  product: {
    _id: string;
    name: string;
  };
  user: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export async function listAdminReviews(
  options: { page?: number; limit?: number; productId?: string } = {}
): Promise<{
  items: AdminReviewListItem[];
  total: number;
  page: number;
  totalPages: number;
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 20)));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (options.productId) {
    assertValidObjectId(options.productId, "product ID");
    filter.product = options.productId;
  }

  const [docs, total] = await Promise.all([
    Review.find(filter)
      .populate("user", "name email")
      .populate("product", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  const items: AdminReviewListItem[] = docs.map((doc) => {
    const populatedUser = doc.user as unknown as {
      _id?: Types.ObjectId;
      name?: string;
      email?: string;
    } | null;
    const populatedProduct = doc.product as unknown as {
      _id?: Types.ObjectId;
      name?: string;
    } | null;

    return {
      _id: doc._id.toString(),
      rating: doc.rating,
      comment: doc.comment,
      product: {
        _id: populatedProduct?._id?.toString() ?? "",
        name: populatedProduct?.name ?? "Deleted Product",
      },
      user: {
        _id: populatedUser?._id?.toString() ?? "",
        name: populatedUser?.name ?? "Customer",
        email: populatedUser?.email ?? "",
      },
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : String(doc.createdAt),
    };
  });

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
