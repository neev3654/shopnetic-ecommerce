import { handleApiError, ok } from "@/lib/api-response";
import { listReviews } from "@/lib/services/review.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const result = await listReviews(id, {
      page: parseOptionalNumber(searchParams.get("page")),
      limit: parseOptionalNumber(searchParams.get("limit")),
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
