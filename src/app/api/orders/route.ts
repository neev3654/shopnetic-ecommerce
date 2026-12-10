import { handleApiError, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-helpers";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import {
  getOrdersForAdmin,
  getOrdersForUser,
  type UserOrderStatusFilter,
} from "@/lib/services/order.service";

const USER_FILTERS = new Set<UserOrderStatusFilter>([
  "all",
  "active",
  "delivered",
  "cancelled",
  "returns",
]);

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const page = parseOptionalNumber(searchParams.get("page"));
    const limit = parseOptionalNumber(searchParams.get("limit"));

    if (user.role === "ADMIN") {
      const rawStatus = searchParams.get("status");
      const status =
        rawStatus && (ORDER_STATUSES as readonly string[]).includes(rawStatus)
          ? (rawStatus as OrderStatus)
          : undefined;

      const result = await getOrdersForAdmin({
        status,
        search: searchParams.get("search") ?? undefined,
        page,
        limit,
      });

      return ok(result);
    }

    const rawFilter = searchParams.get("statusFilter");
    const statusFilter =
      rawFilter && USER_FILTERS.has(rawFilter as UserOrderStatusFilter)
        ? (rawFilter as UserOrderStatusFilter)
        : "all";

    const result = await getOrdersForUser(user.id, {
      statusFilter,
      page,
      limit,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
