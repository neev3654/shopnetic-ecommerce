import mongoose, { Schema, type Model } from "mongoose";
import type { IReview } from "@/types";

const ReviewSchema = new Schema<IReview>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

ReviewSchema.index({ product: 1, user: 1 }, { unique: true });

export const Review: Model<IReview> =
  (mongoose.models.Review as Model<IReview> | undefined) ||
  mongoose.model<IReview>("Review", ReviewSchema);
