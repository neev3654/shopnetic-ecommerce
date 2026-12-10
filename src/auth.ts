import type { UserRole } from "@/types";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: UserRole;
}

export interface AppSession {
  user: SessionUser;
  expires: string;
}

/**
 * Temporary auth() stub used until full Auth.js v5 configuration is wired up.
 */
export async function auth(): Promise<AppSession | null> {
  return null;
}
