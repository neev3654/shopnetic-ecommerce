import {
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { getOptionalUser, requireAdmin } from "@/lib/auth-helpers";
import {
  createProduct,
  listProducts,
  type ProductSortOption,
} from "@/lib/services/product.service";
import { productSchema } from "@/lib/validations/product";

const ALLOWED_SORTS = new Set<ProductSortOption>([
  "price-asc",
  "price-desc",
  "newest",
  "rating",
]);

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawSort = searchParams.get("sort");
    const sort =
      rawSort && ALLOWED_SORTS.has(rawSort as ProductSortOption)
        ? (rawSort as ProductSortOption)
        : "newest";

    const wantsInactive = searchParams.get("includeInactive") === "true";
    const user = wantsInactive ? await getOptionalUser() : null;
    const includeInactive = wantsInactive && user?.role === "ADMIN";

    const result = await listProducts({
      search: searchParams.get("search") ?? undefined,
      page: parseOptionalNumber(searchParams.get("page")),
      limit: parseOptionalNumber(searchParams.get("limit")),
      sort,
      category: searchParams.get("category") ?? undefined,
      subCategory: searchParams.get("subCategory") ?? undefined,
      brand: searchParams.get("brand") ?? undefined,
      minPrice: parseOptionalNumber(searchParams.get("minPrice")),
      maxPrice: parseOptionalNumber(searchParams.get("maxPrice")),
      includeInactive,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const input = await parseJsonBody(request, productSchema);
    const product = await createProduct(input);
    return created(product);
  } catch (error) {
    return handleApiError(error);
  }
}
