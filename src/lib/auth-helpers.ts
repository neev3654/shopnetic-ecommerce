import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { USER_ROLES, type UserRole } from "@/types";

export type AuthErrorCode = "UNAUTHORIZED" | "FORBIDDEN";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: UserRole;
}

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
 * Allows only safe relative app paths for post-auth redirects (blocks open redirects).
 */
export function sanitizeCallbackUrl(
  rawUrl?: string | null,
  fallback = "/"
): string {
  if (!rawUrl || typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return fallback;
    }
    const normalizedPath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (
      parsed.pathname === "/login" ||
      parsed.pathname === "/register"
    ) {
      return fallback;
    }
    return normalizedPath;
  } catch {
    return fallback;
  }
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

/**
 * Redirects already-authenticated users away from guest-only pages (/login, /register).
 */
export async function requireGuest(redirectTo = "/"): Promise<void> {
  const user = await getOptionalUser();
  if (user) {
    redirect(sanitizeCallbackUrl(redirectTo, "/"));
  }
}
