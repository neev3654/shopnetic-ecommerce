import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-helpers";
import { getAllDashboardStats } from "@/lib/services/stats.service";

export async function GET() {
  try {
    await requireAdmin();
    const stats = await getAllDashboardStats();
    return NextResponse.json(stats, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
