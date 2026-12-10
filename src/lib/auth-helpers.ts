import { auth, type SessionUser } from "@/auth";
import { USER_ROLES, type UserRole } from "@/types";

export type AuthErrorCode = "UNAUTHORIZED" | "FORBIDDEN";

export class AuthError extends Error {
  readonly statusCode: 401 | 403;
  readonly code: AuthErrorCode;

  constructor(message: string, statusCode: 401 | 403) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = statusCode === 401 ? "UNAUTHORIZED" : "FORBIDDEN";
  }
}

function isValidRole(role: unknown): role is UserRole {
  return typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);
}

/**
 * Returns the authenticated session user if present, or null when signed out.
 */
export async function getOptionalUser(): Promise<SessionUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user || typeof user.id !== "string" || user.id.length === 0) {
    return null;
  }

  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
    role: isValidRole(user.role) ? user.role : "USER",
  };
}

/**
 * Requires an authenticated session user; throws AuthError(401) otherwise.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getOptionalUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

/**
 * Requires an authenticated ADMIN session user; throws AuthError(401/403) otherwise.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new AuthError("Admin access required", 403);
  }
  return user;
}
