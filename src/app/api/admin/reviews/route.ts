import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-helpers";
import { listAdminReviews } from "@/lib/services/review.service";

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const result = await listAdminReviews({
      page: parseOptionalNumber(searchParams.get("page")),
      limit: parseOptionalNumber(searchParams.get("limit")),
      productId: searchParams.get("productId") ?? undefined,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
