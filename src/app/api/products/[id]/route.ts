import {
  handleApiError,
  noContent,
  ok,
  parseJsonBody,
} from "@/lib/api-response";
import { getOptionalUser, requireAdmin } from "@/lib/auth-helpers";
import {
  deleteProduct,
  getProductById,
  updateProduct,
} from "@/lib/services/product.service";
import { productPatchSchema, productSchema } from "@/lib/validations/product";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const wantsInactive = searchParams.get("includeInactive") === "true";
    const user = wantsInactive ? await getOptionalUser() : null;

    const product = await getProductById(id, {
      includeInactive: wantsInactive && user?.role === "ADMIN",
    });

    return ok(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const input = await parseJsonBody(request, productSchema);
    const product = await updateProduct(id, input);
    return ok(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const input = await parseJsonBody(request, productPatchSchema);
    const product = await updateProduct(id, input);
    return ok(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const result = await deleteProduct(id);

    if (!result.softDeleted) {
      return noContent();
    }

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
