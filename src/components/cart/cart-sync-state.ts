"use client";

import type { CartItem } from "@/lib/stores";

export const CART_OWNER_STORAGE_KEY = "shopnetic-cart-owner";
export const SESSION_SYNCED_USER_KEY = "shopnetic:cart-synced-user";
export const CART_SYNC_LOCK_KEY = "shopnetic:cart-sync-lock";
export const CART_SYNC_CHANNEL = "shopnetic-cart-sync";

const LOCK_TTL_MS = 10_000;

let cachedTabId: string | null = null;
let activeDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let pausedForLogout = false;
let inFlightSyncPromise: Promise<void> | null = null;
let inFlightSyncUserId: string | null = null;

export function getBrowserTabId(): string {
  if (!cachedTabId) {
    cachedTabId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `tab-${Math.random().toString(36).slice(2)}`;
  }
  return cachedTabId;
}

export function isSyncPausedForLogout(): boolean {
  return pausedForLogout;
}

export function clearLogoutSyncPause(): void {
  pausedForLogout = false;
}

export function setPendingDebounceTimer(
  timer: ReturnType<typeof setTimeout> | null
): void {
  if (activeDebounceTimer) {
    clearTimeout(activeDebounceTimer);
  }
  activeDebounceTimer = timer;
}

export function getInFlightSync(): {
  userId: string | null;
  promise: Promise<void> | null;
} {
  return { userId: inFlightSyncUserId, promise: inFlightSyncPromise };
}

export function setInFlightSync(
  userId: string | null,
  promise: Promise<void> | null
): void {
  inFlightSyncUserId = userId;
  inFlightSyncPromise = promise;
}

export function readStoredCartOwner(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CART_OWNER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeStoredCartOwner(userId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.setItem(CART_OWNER_STORAGE_KEY, userId);
    } else {
      window.localStorage.removeItem(CART_OWNER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy errors.
  }
}

export function readSessionSyncedUser(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(SESSION_SYNCED_USER_KEY);
  } catch {
    return null;
  }
}

export function writeSessionSyncedUser(userId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.sessionStorage.setItem(SESSION_SYNCED_USER_KEY, userId);
    } else {
      window.sessionStorage.removeItem(SESSION_SYNCED_USER_KEY);
    }
  } catch {
    // Ignore sessionStorage errors.
  }
}

export function tryAcquireCrossTabLock(tabId: string, userId: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(CART_SYNC_LOCK_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw) as {
        tabId?: string;
        userId?: string;
        expiresAt?: number;
      };
      if (
        parsed.userId === userId &&
        parsed.tabId !== tabId &&
        typeof parsed.expiresAt === "number" &&
        parsed.expiresAt > now
      ) {
        return false;
      }
    }

    window.localStorage.setItem(
      CART_SYNC_LOCK_KEY,
      JSON.stringify({
        tabId,
        userId,
        expiresAt: now + LOCK_TTL_MS,
      })
    );
    return true;
  } catch {
    return true;
  }
}

export function releaseCrossTabLock(tabId: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(CART_SYNC_LOCK_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { tabId?: string };
    if (parsed.tabId === tabId) {
      window.localStorage.removeItem(CART_SYNC_LOCK_KEY);
    }
  } catch {
    // Ignore cleanup failures.
  }
}

export type CartSyncBroadcastMessage =
  | { type: "CART_SYNCED"; userId: string; items: CartItem[] }
  | { type: "CART_LOGOUT" };

/**
 * Cancels any pending debounced DB write and clears session/owner sync markers
 * before signing out so clearLocalCart never sends an empty overwrite to DB.
 */
export function markLoggingOutAndCancelSync(): void {
  pausedForLogout = true;
  setPendingDebounceTimer(null);
  writeSessionSyncedUser(null);
  writeStoredCartOwner(null);
}
