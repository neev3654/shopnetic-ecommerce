import { cacheLife, cacheTag } from "next/cache";
import { AppError, NotFoundError } from "@/lib/api-response";
import {
  getBrands,
  getCategoriesTree,
  getFeatured,
  getNewArrivals,
  getProductById,
  getRelatedProducts,
  listProducts,
  type BrandCount,
  type CategoryTreeNode,
  type PaginatedProductsResult,
  type ProductSortOption,
  type SerializedProduct,
} from "@/lib/services/product.service";
import {
  listReviews,
  type PaginatedReviewsResult,
} from "@/lib/services/review.service";
import { firstQueryParam, slugifyCategory } from "@/lib/utils";

const VALID_SORTS = new Set<ProductSortOption>([
  "newest",
  "price-asc",
  "price-desc",
  "rating",
]);

export interface NormalizedCatalogQuery {
  search?: string;
  page: number;
  limit: number;
  sort: ProductSortOption;
  category?: string;
  subCategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.floor(num);
}

function parseNonNegativeNumber(raw: string | undefined): number | undefined {
  if (!raw || !raw.trim()) return undefined;
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

export function normalizeCatalogSearchParams(
  raw: Record<string, string | string[] | undefined>,
  defaults: { limit?: number } = {}
): NormalizedCatalogQuery {
  const searchRaw = firstQueryParam(raw.search)?.trim();
  const categoryRaw = firstQueryParam(raw.category)?.trim();
  const subCategoryRaw = firstQueryParam(raw.subCategory)?.trim();
  const brandRaw = firstQueryParam(raw.brand)?.trim();
  const sortRaw = firstQueryParam(raw.sort)?.trim() as
    | ProductSortOption
    | undefined;

  const page = parsePositiveInt(firstQueryParam(raw.page), 1);
  const limit = Math.min(24, parsePositiveInt(firstQueryParam(raw.limit), defaults.limit ?? 12));
  const sort: ProductSortOption =
    sortRaw && VALID_SORTS.has(sortRaw) ? sortRaw : "newest";

  const minPrice = parseNonNegativeNumber(firstQueryParam(raw.minPrice));
  const maxPrice = parseNonNegativeNumber(firstQueryParam(raw.maxPrice));

  return {
    ...(searchRaw ? { search: searchRaw } : {}),
    page,
    limit,
    sort,
    ...(categoryRaw ? { category: categoryRaw } : {}),
    ...(subCategoryRaw ? { subCategory: subCategoryRaw } : {}),
    ...(brandRaw ? { brand: brandRaw } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
  };
}

export async function getCachedProductsList(
  query: NormalizedCatalogQuery
): Promise<PaginatedProductsResult> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products");

  return listProducts({
    search: query.search,
    page: query.page,
    limit: query.limit,
    sort: query.sort,
    category: query.category,
    subCategory: query.subCategory,
    brand: query.brand,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    includeInactive: false,
  });
}

export async function getCachedFeaturedProducts(
  limit = 8
): Promise<SerializedProduct[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");

  return getFeatured(limit);
}

export async function getCachedNewArrivals(
  limit = 8
): Promise<SerializedProduct[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");

  return getNewArrivals(limit);
}

export async function getCachedCategoriesTree(): Promise<CategoryTreeNode[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products");

  return getCategoriesTree(false);
}

export async function getCachedBrands(): Promise<BrandCount[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products");

  return getBrands(false);
}

export async function getCachedProductById(
  id: string
): Promise<SerializedProduct | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products", `product-${id}`);

  try {
    return await getProductById(id, { includeInactive: false });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }
    if (
      error instanceof AppError &&
      (error.code === "INVALID_ID" || error.statusCode === 404)
    ) {
      return null;
    }
    throw error;
  }
}

export async function getCachedRelatedProducts(
  productId: string,
  limit = 4
): Promise<SerializedProduct[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products", `product-${productId}`);

  try {
    return await getRelatedProducts(productId, limit);
  } catch (error) {
    if (
      error instanceof AppError &&
      (error.code === "INVALID_ID" || error.statusCode === 404)
    ) {
      return [];
    }
    throw error;
  }
}

export async function getCachedProductReviews(
  productId: string,
  page = 1,
  limit = 10
): Promise<PaginatedReviewsResult> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 3600 });
  cacheTag("products", `product-${productId}`, `reviews-${productId}`);

  try {
    return await listReviews(productId, { page, limit });
  } catch (error) {
    if (
      error instanceof NotFoundError ||
      (error instanceof AppError &&
        (error.code === "INVALID_ID" || error.statusCode === 404))
    ) {
      return { items: [], total: 0, page: 1, totalPages: 1 };
    }
    throw error;
  }
}

export async function getStaticProductIds(limit = 20): Promise<string[]> {
  try {
    const [featured, newest] = await Promise.all([
      getFeatured(limit),
      getNewArrivals(limit),
    ]);
    const uniqueIds = new Set<string>();
    for (const item of [...featured, ...newest]) {
      uniqueIds.add(item._id);
      if (uniqueIds.size >= limit) break;
    }
    return Array.from(uniqueIds);
  } catch {
    return [];
  }
}

export function resolveCategorySlug(
  rawSegments: string[],
  tree: CategoryTreeNode[]
): { category: string; subCategory?: string; categoryNode: CategoryTreeNode } | null {
  if (rawSegments.length === 0 || rawSegments.length > 2) {
    return null;
  }

  let decodedCat = rawSegments[0];
  try {
    decodedCat = decodeURIComponent(rawSegments[0]).trim();
  } catch {
    decodedCat = rawSegments[0].trim();
  }

  const catSlug = slugifyCategory(decodedCat);
  const categoryNode = tree.find(
    (node) =>
      node.category.toLowerCase() === decodedCat.toLowerCase() ||
      slugifyCategory(node.category) === catSlug
  );

  if (!categoryNode) {
    return null;
  }

  if (rawSegments.length === 1) {
    return { category: categoryNode.category, categoryNode };
  }

  let decodedSub = rawSegments[1];
  try {
    decodedSub = decodeURIComponent(rawSegments[1]).trim();
  } catch {
    decodedSub = rawSegments[1].trim();
  }

  const subSlug = slugifyCategory(decodedSub);
  const subNode = categoryNode.subCategories.find(
    (sub) =>
      sub.name.toLowerCase() === decodedSub.toLowerCase() ||
      slugifyCategory(sub.name) === subSlug
  );

  if (!subNode) {
    return null;
  }

  return {
    category: categoryNode.category,
    subCategory: subNode.name,
    categoryNode,
  };
}

export function buildCatalogPageHref(
  basePath: string,
  params: {
    search?: string;
    sort?: ProductSortOption;
    category?: string;
    subCategory?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
  },
  targetPage: number
): string {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort);
  if (params.category) qs.set("category", params.category);
  if (params.subCategory) qs.set("subCategory", params.subCategory);
  if (params.brand) qs.set("brand", params.brand);
  if (params.minPrice !== undefined) qs.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) qs.set("maxPrice", String(params.maxPrice));
  if (targetPage > 1) qs.set("page", String(targetPage));

  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}
