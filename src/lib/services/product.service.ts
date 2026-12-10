import { Types } from "mongoose";
import { AppError, NotFoundError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/mongodb";
import type { ProductInput, ProductPatchInput } from "@/lib/validations/product";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import type { IProduct, IProductVariant } from "@/types";

export type ProductSortOption = "price-asc" | "price-desc" | "newest" | "rating";

export interface ListProductsParams {
  search?: string;
  page?: number;
  limit?: number;
  sort?: ProductSortOption;
  category?: string;
  subCategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  includeInactive?: boolean;
}

export interface SerializedProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  subCategory: string;
  brand: string;
  images: string[];
  variants: IProductVariant[];
  rating: number;
  numReviews: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedProductsResult {
  items: SerializedProduct[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CategoryTreeNode {
  category: string;
  totalCount: number;
  subCategories: Array<{
    name: string;
    count: number;
  }>;
}

export interface BrandCount {
  brand: string;
  count: number;
}

export interface DeleteProductResult {
  deleted: boolean;
  softDeleted: boolean;
  id: string;
  category: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid product ID", 400, "INVALID_ID");
  }
}

export function serializeProduct(
  doc: Omit<IProduct, "_id"> & { _id: Types.ObjectId | string }
): SerializedProduct {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    price: doc.price,
    stock: doc.stock,
    category: doc.category,
    subCategory: doc.subCategory,
    brand: doc.brand,
    images: doc.images ?? [],
    variants: (doc.variants ?? []).map((variant) => ({
      name: variant.name,
      options: (variant.options ?? []).map((opt) => ({
        value: opt.value,
        ...(opt.price !== undefined ? { price: opt.price } : {}),
        ...(opt.stock !== undefined ? { stock: opt.stock } : {}),
      })),
    })),
    rating: doc.rating ?? 0,
    numReviews: doc.numReviews ?? 0,
    isActive: doc.isActive ?? true,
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

export async function listProducts(
  params: ListProductsParams = {}
): Promise<PaginatedProductsResult> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit ?? 12)));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (!params.includeInactive) {
    filter.isActive = true;
  }

  if (params.category?.trim()) {
    filter.category = params.category.trim();
  }

  if (params.subCategory?.trim()) {
    filter.subCategory = params.subCategory.trim();
  }

  if (params.brand?.trim()) {
    filter.brand = params.brand.trim();
  }

  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (params.minPrice !== undefined && !Number.isNaN(params.minPrice)) {
      priceFilter.$gte = params.minPrice;
    }
    if (params.maxPrice !== undefined && !Number.isNaN(params.maxPrice)) {
      priceFilter.$lte = params.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      filter.price = priceFilter;
    }
  }

  if (params.search?.trim()) {
    const safeRegex = new RegExp(escapeRegex(params.search.trim()), "i");
    filter.$or = [
      { name: safeRegex },
      { description: safeRegex },
      { brand: safeRegex },
      { category: safeRegex },
      { subCategory: safeRegex },
    ];
  }

  let sortStage: Record<string, 1 | -1> = { createdAt: -1 };
  switch (params.sort) {
    case "price-asc":
      sortStage = { price: 1, createdAt: -1 };
      break;
    case "price-desc":
      sortStage = { price: -1, createdAt: -1 };
      break;
    case "rating":
      sortStage = { rating: -1, numReviews: -1, createdAt: -1 };
      break;
    case "newest":
    default:
      sortStage = { createdAt: -1 };
      break;
  }

  const [docs, total] = await Promise.all([
    Product.find(filter).sort(sortStage).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeProduct),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductById(
  id: string,
  options: { includeInactive?: boolean } = {}
): Promise<SerializedProduct> {
  assertValidObjectId(id);
  await connectToDatabase();

  const filter: Record<string, unknown> = { _id: id };
  if (!options.includeInactive) {
    filter.isActive = true;
  }

  const doc = await Product.findOne(filter).lean();
  if (!doc) {
    throw new NotFoundError("Product not found");
  }

  return serializeProduct(doc);
}

export async function getRelatedProducts(
  productId: string,
  limit = 4
): Promise<SerializedProduct[]> {
  assertValidObjectId(productId);
  await connectToDatabase();

  const current = await Product.findOne({ _id: productId, isActive: true })
    .select("category subCategory")
    .lean();

  if (!current) {
    return [];
  }

  const docs = await Product.find({
    _id: { $ne: productId },
    isActive: true,
    category: current.category,
  })
    .sort({ rating: -1, createdAt: -1 })
    .limit(Math.max(1, Math.min(20, limit)))
    .lean();

  return docs.map(serializeProduct);
}

export async function getFeatured(limit = 8): Promise<SerializedProduct[]> {
  await connectToDatabase();

  const docs = await Product.find({ isActive: true, stock: { $gt: 0 } })
    .sort({ rating: -1, numReviews: -1, createdAt: -1 })
    .limit(Math.max(1, Math.min(24, limit)))
    .lean();

  return docs.map(serializeProduct);
}

export async function getNewArrivals(limit = 8): Promise<SerializedProduct[]> {
  await connectToDatabase();

  const docs = await Product.find({ isActive: true })
    .sort({ createdAt: -1 })
    .limit(Math.max(1, Math.min(24, limit)))
    .lean();

  return docs.map(serializeProduct);
}

export async function getCategoriesTree(
  includeInactive = false
): Promise<CategoryTreeNode[]> {
  await connectToDatabase();

  const matchStage = includeInactive ? {} : { isActive: true };

  const rows = await Product.aggregate<{
    category: string;
    totalCount: number;
    subCategories: Array<{ name: string; count: number }>;
  }>([
    { $match: matchStage },
    {
      $group: {
        _id: { category: "$category", subCategory: "$subCategory" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.subCategory": 1 } },
    {
      $group: {
        _id: "$_id.category",
        totalCount: { $sum: "$count" },
        subCategories: {
          $push: {
            name: "$_id.subCategory",
            count: "$count",
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        totalCount: 1,
        subCategories: 1,
      },
    },
    { $sort: { category: 1 } },
  ]);

  return rows;
}

export async function getBrands(
  includeInactive = false
): Promise<BrandCount[]> {
  await connectToDatabase();

  const matchStage = includeInactive ? {} : { isActive: true };

  return Product.aggregate<BrandCount>([
    { $match: matchStage },
    {
      $group: {
        _id: "$brand",
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        brand: "$_id",
        count: 1,
      },
    },
    { $sort: { brand: 1 } },
  ]);
}

export async function createProduct(
  input: ProductInput
): Promise<SerializedProduct> {
  await connectToDatabase();
  const created = await Product.create(input);
  return serializeProduct(created.toObject());
}

export async function updateProduct(
  id: string,
  input: ProductPatchInput
): Promise<SerializedProduct> {
  assertValidObjectId(id);
  await connectToDatabase();

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    throw new NotFoundError("Product not found");
  }

  return serializeProduct(updated);
}

export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  assertValidObjectId(id);
  await connectToDatabase();

  const existing = await Product.findById(id).select("_id category").lean();
  if (!existing) {
    throw new NotFoundError("Product not found");
  }

  const referencedInOrder = await Order.exists({ "items.product": id });
  if (referencedInOrder) {
    await Product.findByIdAndUpdate(id, { $set: { isActive: false } });
    return {
      deleted: true,
      softDeleted: true,
      id,
      category: existing.category,
    };
  }

  await Product.findByIdAndDelete(id);
  return {
    deleted: true,
    softDeleted: false,
    id,
    category: existing.category,
  };
}
