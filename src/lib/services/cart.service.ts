import { Types, type ClientSession } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import type {
  CartItemInput,
  UpdateCartItemInput,
} from "@/lib/validations/cart";
import { Cart } from "@/models/Cart";
import { Product } from "@/models/Product";
import type { IProduct } from "@/types";

export interface CartItemDTO {
  productId: string;
  name: string;
  price: number;
  image: string;
  variant?: string;
  quantity: number;
  stock: number;
}

type ProductLookupRecord = Pick<
  IProduct,
  "_id" | "name" | "price" | "stock" | "images" | "variants" | "isActive"
>;

interface RawCartLine {
  productId: string;
  variant?: string;
  quantity: number;
}

function normalizeVariant(variant?: string | null): string | undefined {
  const trimmed = variant?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function makeCartKey(productId: string, variant?: string): string {
  return `${productId}::${variant ?? ""}`;
}

function resolveProductPricingAndStock(
  product: ProductLookupRecord,
  variant?: string
): { price: number; stock: number; variant?: string } | null {
  if (!product.variants?.length) {
    return { price: product.price, stock: product.stock, variant: undefined };
  }

  if (!variant) {
    return { price: product.price, stock: product.stock, variant: undefined };
  }

  for (const group of product.variants) {
    const matched = group.options.find((opt) => opt.value === variant);
    if (matched) {
      return {
        price: matched.price ?? product.price,
        stock: matched.stock ?? product.stock,
        variant: matched.value,
      };
    }
  }

  // Tampered or discontinued variant option
  return null;
}

/**
 * Pure merge helper for guest + saved DB cart items.
 * - Same product + same variant: quantities are added and capped at available stock.
 * - New items are appended.
 * - Missing, inactive, or out-of-stock products are dropped.
 * - Prices and stock always come from the DB product map.
 */
export function mergeCartItems(
  existingItems: RawCartLine[],
  incomingItems: RawCartLine[],
  productMap: Map<string, ProductLookupRecord>,
  mode: "merge" | "replace" = "merge"
): { items: CartItemDTO[]; changed: boolean } {
  const merged = new Map<string, CartItemDTO>();
  let changed = false;

  const applyLine = (line: RawCartLine) => {
    const product = productMap.get(line.productId);
    if (!product || !product.isActive) {
      changed = true;
      return;
    }

    const rawVariant = normalizeVariant(line.variant);
    const resolved = resolveProductPricingAndStock(product, rawVariant);
    if (!resolved || resolved.stock <= 0) {
      changed = true;
      return;
    }

    const { price, stock, variant } = resolved;
    if (variant !== rawVariant) {
      changed = true;
    }

    const safeIncomingQty = Math.max(1, Math.floor(line.quantity));
    const key = makeCartKey(line.productId, variant);
    const current = merged.get(key);

    if (current) {
      const nextQty = Math.min(stock, current.quantity + safeIncomingQty);
      if (nextQty !== current.quantity + safeIncomingQty) {
        changed = true;
      }
      current.quantity = nextQty;
      return;
    }

    const clampedQty = Math.min(stock, safeIncomingQty);
    if (clampedQty !== safeIncomingQty) {
      changed = true;
    }

    merged.set(key, {
      productId: line.productId,
      name: product.name,
      price,
      image: product.images?.[0] ?? "",
      ...(variant ? { variant } : {}),
      quantity: clampedQty,
      stock,
    });
  };

  if (mode === "merge") {
    for (const line of existingItems) {
      applyLine(line);
    }
  }

  for (const line of incomingItems) {
    applyLine(line);
  }

  return {
    items: Array.from(merged.values()),
    changed,
  };
}

async function loadProductMap(
  productIds: string[]
): Promise<Map<string, ProductLookupRecord>> {
  const uniqueIds = Array.from(
    new Set(productIds.filter((id) => Types.ObjectId.isValid(id)))
  );
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const products = await Product.find({ _id: { $in: uniqueIds } })
    .select("name price stock images variants isActive")
    .lean();

  const map = new Map<string, ProductLookupRecord>();
  for (const product of products) {
    map.set(product._id.toString(), product);
  }
  return map;
}

function toDbCartItems(items: CartItemDTO[]) {
  return items.map((item) => ({
    product: new Types.ObjectId(item.productId),
    ...(item.variant ? { variant: item.variant } : {}),
    quantity: item.quantity,
  }));
}

export async function getCart(userId: string): Promise<CartItemDTO[]> {
  await connectToDatabase();

  const cart = await Cart.findOne({ user: userId }).lean();
  if (!cart || cart.items.length === 0) {
    return [];
  }

  const existingLines: RawCartLine[] = cart.items.map((item) => ({
    productId: item.product.toString(),
    variant: item.variant,
    quantity: item.quantity,
  }));

  const productMap = await loadProductMap(
    existingLines.map((line) => line.productId)
  );

  const { items, changed } = mergeCartItems(existingLines, [], productMap, "merge");

  if (changed) {
    await Cart.updateOne(
      { user: userId },
      { $set: { items: toDbCartItems(items) } }
    );
  }

  return items;
}

export async function mergeCart(
  userId: string,
  guestItems: CartItemInput[]
): Promise<CartItemDTO[]> {
  await connectToDatabase();

  const existingCart = await Cart.findOne({ user: userId }).lean();
  const existingLines: RawCartLine[] = (existingCart?.items ?? []).map(
    (item) => ({
      productId: item.product.toString(),
      variant: item.variant,
      quantity: item.quantity,
    })
  );

  const incomingLines: RawCartLine[] = guestItems.map((item) => ({
    productId: item.productId,
    variant: item.variant,
    quantity: item.quantity,
  }));

  const productMap = await loadProductMap([
    ...existingLines.map((line) => line.productId),
    ...incomingLines.map((line) => line.productId),
  ]);

  const { items } = mergeCartItems(
    existingLines,
    incomingLines,
    productMap,
    "merge"
  );

  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: toDbCartItems(items) } },
    { upsert: true, returnDocument: "after" }
  );

  return items;
}

export async function setCart(
  userId: string,
  items: CartItemInput[]
): Promise<CartItemDTO[]> {
  await connectToDatabase();

  const incomingLines: RawCartLine[] = items.map((item) => ({
    productId: item.productId,
    variant: item.variant,
    quantity: item.quantity,
  }));

  const productMap = await loadProductMap(
    incomingLines.map((line) => line.productId)
  );

  const { items: sanitized } = mergeCartItems(
    [],
    incomingLines,
    productMap,
    "replace"
  );

  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: toDbCartItems(sanitized) } },
    { upsert: true, returnDocument: "after" }
  );

  return sanitized;
}

export const replaceCart = setCart;

export async function addItem(
  userId: string,
  item: CartItemInput
): Promise<CartItemDTO[]> {
  return mergeCart(userId, [item]);
}

export async function updateQuantity(
  userId: string,
  input: UpdateCartItemInput
): Promise<CartItemDTO[]> {
  if (input.quantity <= 0) {
    return removeItem(userId, input.productId, input.variant);
  }

  const current = await getCart(userId);
  const targetVariant = normalizeVariant(input.variant);
  const targetKey = makeCartKey(input.productId, targetVariant);

  let found = false;
  const nextLines: CartItemInput[] = current.map((item) => {
    if (makeCartKey(item.productId, item.variant) === targetKey) {
      found = true;
      return {
        productId: item.productId,
        variant: item.variant,
        quantity: input.quantity,
      };
    }
    return {
      productId: item.productId,
      variant: item.variant,
      quantity: item.quantity,
    };
  });

  if (!found) {
    nextLines.push({
      productId: input.productId,
      variant: targetVariant,
      quantity: input.quantity,
    });
  }

  return setCart(userId, nextLines);
}

export async function removeItem(
  userId: string,
  productId: string,
  variant?: string
): Promise<CartItemDTO[]> {
  const current = await getCart(userId);
  const targetKey = makeCartKey(productId, normalizeVariant(variant));

  const remaining: CartItemInput[] = current
    .filter((item) => makeCartKey(item.productId, item.variant) !== targetKey)
    .map((item) => ({
      productId: item.productId,
      variant: item.variant,
      quantity: item.quantity,
    }));

  return setCart(userId, remaining);
}

export async function clearCart(
  userId: string,
  session?: ClientSession
): Promise<void> {
  await connectToDatabase();
  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { items: [] } },
    { upsert: true, ...(session ? { session } : {}) }
  );
}
