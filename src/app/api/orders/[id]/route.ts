import { handleApiError, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-helpers";
import {
  getOrderForAdmin,
  getOrderForUser,
} from "@/lib/services/order.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const order =
      user.role === "ADMIN"
        ? await getOrderForAdmin(id)
        : await getOrderForUser(user.id, id);

    return ok(order);
  } catch (error) {
    return handleApiError(error);
  }
}
