import mongoose, { Schema, type Model } from "mongoose";
import { REVENUE_ENTRY_TYPES, type IRevenueEntry } from "@/types";

const RevenueEntrySchema = new Schema<IRevenueEntry>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    type: {
      type: String,
      enum: REVENUE_ENTRY_TYPES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator(this: unknown, value: number) {
          const doc = this as Partial<IRevenueEntry> | null;
          if (!doc || !doc.type) return true;
          return doc.type === "SALE" ? value > 0 : value < 0;
        },
        message: "SALE entries must have a positive amount and REFUND entries must be negative",
      },
    },
  },
  {
    timestamps: true,
  }
);

RevenueEntrySchema.index({ createdAt: -1 });
RevenueEntrySchema.index({ order: 1, type: 1 }, { unique: true });

export const RevenueEntry: Model<IRevenueEntry> =
  (mongoose.models.RevenueEntry as Model<IRevenueEntry> | undefined) ||
  mongoose.model<IRevenueEntry>("RevenueEntry", RevenueEntrySchema);
