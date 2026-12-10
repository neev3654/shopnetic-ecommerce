import type { Types } from "mongoose";

export interface ICartItem {
  product: Types.ObjectId;
  variant?: string;
  quantity: number;
}

export interface ICart {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  items: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}
