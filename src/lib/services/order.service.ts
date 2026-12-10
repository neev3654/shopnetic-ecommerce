import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-response";
import { getAppTimeZone, getZonedParts } from "@/lib/date-ranges";
import { connectToDatabase } from "@/lib/mongodb";
import {
  canTransition,
  DEFAULT_RETURN_WINDOW_DAYS,
  isWithinReturnWindow,
  requiresReason,
  restoresStock,
  type OrderStatus,
} from "@/lib/order-status";
import { clearCart } from "@/lib/services/cart.service";
import type { ShippingAddressInput } from "@/lib/validations/checkout";
import { Cart } from "@/models/Cart";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { RevenueEntry } from "@/models/RevenueEntry";
import { User } from "@/models/User";
import type { IOrder, IProduct, UserRole } from "@/types";

export type UserOrderStatusFilter =
  | "all"
  | "active"
  | "delivered"
  | "cancelled"
  | "returns";

export interface SerializedOrder {
  _id: string;
  orderNumber: string;
  user:
    | string
    | {
        _id: string;
        name: string;
        email: string;
      };
  items: Array<{
    product: string;
    name: string;
    image: string;
    price: number;
    variant?: string;
    quantity: number;
  }>;
  shippingAddress: IOrder["shippingAddress"];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: IOrder["paymentMethod"];
  status: OrderStatus;
  statusHistory: Array<{
    status: OrderStatus;
    changedBy: string;
    role: UserRole;
    note?: string;
    changedAt: string;
  }>;
  deliveredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedOrdersResult {
  items: SerializedOrder[];
  total: number;
  page: number;
  totalPages: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id: string, label = "order"): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} ID`, 400, "INVALID_ID");
  }
}

export function calculateShippingFee(subtotal: number): number {
  const rawFee = Number(process.env.SHIPPING_FEE ?? 0);
  const fee = Number.isFinite(rawFee) && rawFee > 0 ? rawFee : 0;

  const rawThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD ?? 0);
  const threshold =
    Number.isFinite(rawThreshold) && rawThreshold > 0 ? rawThreshold : 0;

  if (threshold > 0 && subtotal >= threshold) {
    return 0;
  }

  return fee;
}

function generateOrderNumber(): string {
  const parts = getZonedParts(new Date(), getAppTimeZone());
  const dateStr = [
    String(parts.year),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `SHP-${dateStr}-${suffix}`;
}

function resolveVariantPriceAndStock(
  product: Pick<IProduct, "price" | "stock" | "variants">,
  variant?: string
): {
  price: number;
  stock: number;
  hasVariantStockOverride: boolean;
  valid: boolean;
  resolvedVariant?: string;
} {
  if (!product.variants?.length || !variant) {
    return {
      price: product.price,
      stock: product.stock,
      hasVariantStockOverride: false,
      valid: true,
      resolvedVariant: undefined,
    };
  }

  for (const group of product.variants) {
    const option = group.options.find((opt) => opt.value === variant);
    if (option) {
      return {
        price: option.price ?? product.price,
        stock: option.stock ?? product.stock,
        hasVariantStockOverride: option.stock !== undefined,
        valid: true,
        resolvedVariant: option.value,
      };
    }
  }

  return {
    price: product.price,
    stock: 0,
    hasVariantStockOverride: false,
    valid: false,
    resolvedVariant: undefined,
  };
}

function serializeOrder(
  doc: Omit<IOrder, "_id" | "user"> & {
    _id: Types.ObjectId | string;
    user:
      | Types.ObjectId
      | string
      | { _id: Types.ObjectId | string; name: string; email: string };
  }
): SerializedOrder {
  const serializedUser =
    typeof doc.user === "object" && doc.user !== null && "email" in doc.user
      ? {
          _id: doc.user._id.toString(),
          name: doc.user.name,
          email: doc.user.email,
        }
      : doc.user.toString();

  return {
    _id: doc._id.toString(),
    orderNumber: doc.orderNumber,
    user: serializedUser,
    items: doc.items.map((item) => ({
      product: item.product.toString(),
      name: item.name,
      image: item.image,
      price: item.price,
      ...(item.variant ? { variant: item.variant } : {}),
      quantity: item.quantity,
    })),
    shippingAddress: doc.shippingAddress,
    subtotal: doc.subtotal,
    shippingFee: doc.shippingFee,
    total: doc.total,
    paymentMethod: doc.paymentMethod,
    status: doc.status,
    statusHistory: (doc.statusHistory ?? []).map((entry) => ({
      status: entry.status,
      changedBy: entry.changedBy.toString(),
      role: entry.role,
      ...(entry.note ? { note: entry.note } : {}),
      changedAt:
        entry.changedAt instanceof Date
          ? entry.changedAt.toISOString()
          : String(entry.changedAt),
    })),
    ...(doc.deliveredAt
      ? {
          deliveredAt:
            doc.deliveredAt instanceof Date
              ? doc.deliveredAt.toISOString()
              : String(doc.deliveredAt),
        }
      : {}),
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt),
  };
}

export async function placeOrder(
  userId: string,
  shippingAddress: ShippingAddressInput
): Promise<{ order: SerializedOrder; affectedProductIds: string[] }> {
  await connectToDatabase();

  const session = await mongoose.startSession();
  let createdOrder: SerializedOrder | null = null;
  const affectedProductIds: string[] = [];

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: userId }).session(session);
      if (!cart || cart.items.length === 0) {
        throw new AppError("Your cart is empty.", 400, "EMPTY_CART");
      }

      const productIds = cart.items.map((item) => item.product);
      const products = await Product.find({ _id: { $in: productIds } })
        .session(session)
        .lean();

      const productMap = new Map(
        products.map((product) => [product._id.toString(), product])
      );

      const orderItems: IOrder["items"] = [];
      let subtotal = 0;

      for (const cartItem of cart.items) {
        const productId = cartItem.product.toString();
        const product = productMap.get(productId);

        if (!product || !product.isActive) {
          throw new AppError(
            `Product "${product?.name ?? productId}" is no longer available.`,
            400,
            "PRODUCT_UNAVAILABLE"
          );
        }

        const resolved = resolveVariantPriceAndStock(product, cartItem.variant);
        if (!resolved.valid) {
          throw new AppError(
            `Selected variant "${cartItem.variant}" is no longer available for "${product.name}".`,
            400,
            "INVALID_VARIANT"
          );
        }

        const { price, stock: effectiveStock, hasVariantStockOverride, resolvedVariant } =
          resolved;

        if (effectiveStock < cartItem.quantity) {
          throw new ConflictError(
            `Insufficient stock for "${product.name}". Only ${effectiveStock} available.`
          );
        }

        const decremented = hasVariantStockOverride && resolvedVariant
          ? await Product.findOneAndUpdate(
              {
                _id: product._id,
                isActive: true,
                stock: { $gte: cartItem.quantity },
                variants: {
                  $elemMatch: {
                    options: {
                      $elemMatch: {
                        value: resolvedVariant,
                        stock: { $gte: cartItem.quantity },
                      },
                    },
                  },
                },
              },
              {
                $inc: {
                  stock: -cartItem.quantity,
                  "variants.$[v].options.$[o].stock": -cartItem.quantity,
                },
              },
              {
                session,
                returnDocument: "after",
                arrayFilters: [
                  { "v.options.value": resolvedVariant },
                  {
                    "o.value": resolvedVariant,
                    "o.stock": { $gte: cartItem.quantity },
                  },
                ],
              }
            )
          : await Product.findOneAndUpdate(
              {
                _id: product._id,
                isActive: true,
                stock: { $gte: cartItem.quantity },
              },
              { $inc: { stock: -cartItem.quantity } },
              { session, returnDocument: "after" }
            );

        if (!decremented) {
          throw new ConflictError(
            `Insufficient stock for "${product.name}". Please review your cart.`
          );
        }

        affectedProductIds.push(productId);
        subtotal += price * cartItem.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.images?.[0] ?? "",
          price,
          ...(resolvedVariant ? { variant: resolvedVariant } : {}),
          quantity: cartItem.quantity,
        });
      }

      const shippingFee = calculateShippingFee(subtotal);
      const total = subtotal + shippingFee;
      const now = new Date();

      const [orderDoc] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: new Types.ObjectId(userId),
            items: orderItems,
            shippingAddress,
            subtotal,
            shippingFee,
            total,
            paymentMethod: "COD",
            status: "PENDING",
            statusHistory: [
              {
                status: "PENDING",
                changedBy: new Types.ObjectId(userId),
                role: "USER",
                note: "Order placed",
                changedAt: now,
              },
            ],
          },
        ],
        { session }
      );

      await clearCart(userId, session);
      createdOrder = serializeOrder(orderDoc.toObject());
    });
  } finally {
    await session.endSession();
  }

  if (!createdOrder) {
    throw new AppError("Failed to place order.", 500, "ORDER_CREATE_FAILED");
  }

  return { order: createdOrder, affectedProductIds };
}

export async function getOrdersForUser(
  userId: string,
  options: {
    statusFilter?: UserOrderStatusFilter;
    page?: number;
    limit?: number;
  } = {}
): Promise<PaginatedOrdersResult> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 10)));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { user: userId };
  switch (options.statusFilter) {
    case "active":
      filter.status = { $in: ["PENDING", "CONFIRMED", "SHIPPED"] };
      break;
    case "delivered":
      filter.status = "DELIVERED";
      break;
    case "cancelled":
      filter.status = { $in: ["CANCELLED", "REJECTED"] };
      break;
    case "returns":
      filter.status = {
        $in: ["RETURN_REQUESTED", "RETURNED", "RETURN_REJECTED"],
      };
      break;
    case "all":
    default:
      break;
  }

  const [docs, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeOrder),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getOrderForUser(
  userId: string,
  orderId: string
): Promise<SerializedOrder> {
  assertValidObjectId(orderId);
  await connectToDatabase();

  const doc = await Order.findOne({ _id: orderId, user: userId }).lean();
  if (!doc) {
    throw new NotFoundError("Order not found");
  }

  return serializeOrder(doc);
}

export async function getOrdersForAdmin(
  options: {
    status?: OrderStatus;
    search?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<PaginatedOrdersResult> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 20)));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (options.status) {
    filter.status = options.status;
  }

  if (options.search?.trim()) {
    const safeRegex = new RegExp(escapeRegex(options.search.trim()), "i");
    const matchingUsers = await User.find({ email: safeRegex })
      .select("_id")
      .lean();
    const userIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { orderNumber: safeRegex },
      ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const [docs, total] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => serializeOrder(doc as never)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getOrderForAdmin(
  orderId: string
): Promise<SerializedOrder> {
  assertValidObjectId(orderId);
  await connectToDatabase();

  const doc = await Order.findById(orderId)
    .populate("user", "name email")
    .lean();
  if (!doc) {
    throw new NotFoundError("Order not found");
  }

  return serializeOrder(doc as never);
}

export async function changeStatus(params: {
  orderId: string;
  to: OrderStatus;
  actor: { id: string; role: UserRole };
  reason?: string;
}): Promise<{ order: SerializedOrder; affectedProductIds: string[] }> {
  const { orderId, to, actor, reason } = params;
  assertValidObjectId(orderId);
  await connectToDatabase();

  const session = await mongoose.startSession();
  let updatedOrder: SerializedOrder | null = null;
  const affectedProductIds: string[] = [];

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new NotFoundError("Order not found");
      }

      if (actor.role === "USER" && order.user.toString() !== actor.id) {
        throw new NotFoundError("Order not found");
      }

      if (!canTransition(order.status, to, actor.role)) {
        throw new ConflictError(
          `Cannot transition order from ${order.status} to ${to}.`
        );
      }

      const trimmedReason = reason?.trim();
      if (requiresReason(to) && (!trimmedReason || trimmedReason.length < 5)) {
        throw new ValidationError(
          "A reason of at least 5 characters is required for this status change.",
          { reason: ["A reason of at least 5 characters is required."] }
        );
      }

      const now = new Date();
      if (
        to === "RETURN_REQUESTED" &&
        !isWithinReturnWindow(order.deliveredAt, DEFAULT_RETURN_WINDOW_DAYS, now)
      ) {
        throw new ConflictError(
          "Return window of 7 days from delivery has expired."
        );
      }

      const updateFields: Record<string, unknown> = { status: to };
      if (to === "DELIVERED") {
        updateFields.deliveredAt = now;
      }

      const updated = await Order.findOneAndUpdate(
        { _id: order._id, status: order.status },
        {
          $set: updateFields,
          $push: {
            statusHistory: {
              status: to,
              changedBy: new Types.ObjectId(actor.id),
              role: actor.role,
              ...(trimmedReason ? { note: trimmedReason } : {}),
              changedAt: now,
            },
          },
        },
        { session, returnDocument: "after" }
      );

      if (!updated) {
        throw new ConflictError(
          "Order status was modified concurrently. Please refresh and try again."
        );
      }

      if (restoresStock(to)) {
        for (const item of order.items) {
          if (item.variant) {
            await Product.updateOne(
              { _id: item.product },
              {
                $inc: {
                  stock: item.quantity,
                  "variants.$[].options.$[o].stock": item.quantity,
                },
              },
              {
                session,
                arrayFilters: [
                  { "o.value": item.variant, "o.stock": { $type: "number" } },
                ],
              }
            );
          } else {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { session }
            );
          }
          affectedProductIds.push(item.product.toString());
        }
      }

      if (to === "DELIVERED") {
        await RevenueEntry.updateOne(
          { order: order._id, type: "SALE" },
          {
            $setOnInsert: {
              order: order._id,
              type: "SALE",
              amount: order.total,
            },
          },
          { upsert: true, session }
        );
      } else if (to === "RETURNED") {
        await RevenueEntry.updateOne(
          { order: order._id, type: "REFUND" },
          {
            $setOnInsert: {
              order: order._id,
              type: "REFUND",
              amount: -order.total,
            },
          },
          { upsert: true, session }
        );
      }

      updatedOrder = serializeOrder(updated.toObject());
    });
  } finally {
    await session.endSession();
  }

  if (!updatedOrder) {
    throw new AppError("Failed to update order status.", 500, "ORDER_UPDATE_FAILED");
  }

  return { order: updatedOrder, affectedProductIds };
}
