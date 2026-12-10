import { handleApiError, ok, parseJsonBody } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-helpers";
import { getCart, mergeCart, setCart } from "@/lib/services/cart.service";
import { syncCartSchema } from "@/lib/validations/cart";

export async function GET() {
  try {
    const user = await requireUser();
    const items = await getCart(user.id);
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "merge" ? "merge" : "replace";

    const body = await parseJsonBody(request, syncCartSchema);
    const items =
      mode === "merge"
        ? await mergeCart(user.id, body.items)
        : await setCart(user.id, body.items);

    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}
