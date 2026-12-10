import type { Types } from "mongoose";

export const REVENUE_ENTRY_TYPES = ["SALE", "REFUND"] as const;
export type RevenueEntryType = (typeof REVENUE_ENTRY_TYPES)[number];

export interface IRevenueEntry {
  _id: Types.ObjectId;
  order: Types.ObjectId;
  type: RevenueEntryType;
  amount: number;
  createdAt: Date;
  updatedAt: Date;
}
