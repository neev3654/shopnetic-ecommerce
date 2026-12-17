import { redirect } from "next/navigation";
import { AuthError, requireAdmin, type SessionUser } from "@/lib/auth-helpers";

/**
 * Enforces admin authorization inside server-rendered admin page sections
 * using requireAdmin(), converting 401 into a login redirect and 403 into
 * an authorized=false signal so parallel layout/page Suspense boundaries
 * never log unhandled AuthError stack traces.
 */
export async function guardAdminSection(
  callbackUrl = "/admin"
): Promise<{ ok: true; user: SessionUser } | { ok: false }> {
  try {
    const user = await requireAdmin();
    return { ok: true, user };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.statusCode === 401) {
        redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      }
      return { ok: false };
    }
    throw error;
  }
}
