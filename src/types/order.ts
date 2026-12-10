import type { Types } from "mongoose";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import type { UserRole } from "./user";

export const PAYMENT_METHODS = ["COD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export { ORDER_STATUSES, type OrderStatus };

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  image: string;
  price: number;
  variant?: string;
  quantity: number;
}

export interface IShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IOrderStatusHistoryEntry {
  status: OrderStatus;
  changedBy: Types.ObjectId;
  role: UserRole;
  note?: string;
  changedAt: Date;
}

export interface IOrder {
  _id: Types.ObjectId;
  orderNumber: string;
  user: Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  statusHistory: IOrderStatusHistoryEntry[];
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
