import type { UserRole } from "@/types/user";

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
  "RETURN_REQUESTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DEFAULT_RETURN_WINDOW_DAYS = 7;

export const TERMINAL_ORDER_STATUSES: readonly OrderStatus[] = [
  "CANCELLED",
  "REJECTED",
  "RETURNED",
  "RETURN_REJECTED",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
  RETURN_REQUESTED: "Return Requested",
  RETURNED: "Returned",
  RETURN_REJECTED: "Return Rejected",
};

type TransitionRule = {
  to: OrderStatus;
  roles: readonly UserRole[];
};

export const TRANSITIONS: Record<OrderStatus, readonly TransitionRule[]> = {
  PENDING: [
    { to: "CONFIRMED", roles: ["ADMIN"] },
    { to: "REJECTED", roles: ["ADMIN"] },
    { to: "CANCELLED", roles: ["USER", "ADMIN"] },
  ],
  CONFIRMED: [
    { to: "SHIPPED", roles: ["ADMIN"] },
    { to: "REJECTED", roles: ["ADMIN"] },
    { to: "CANCELLED", roles: ["USER", "ADMIN"] },
  ],
  SHIPPED: [{ to: "DELIVERED", roles: ["ADMIN"] }],
  DELIVERED: [{ to: "RETURN_REQUESTED", roles: ["USER"] }],
  CANCELLED: [],
  REJECTED: [],
  RETURN_REQUESTED: [
    { to: "RETURNED", roles: ["ADMIN"] },
    { to: "RETURN_REJECTED", roles: ["ADMIN"] },
  ],
  RETURNED: [],
  RETURN_REJECTED: [],
};

const REASON_REQUIRED_STATUSES = new Set<OrderStatus>([
  "CANCELLED",
  "REJECTED",
  "RETURN_REQUESTED",
  "RETURNED",
  "RETURN_REJECTED",
]);

const STOCK_RESTORING_STATUSES = new Set<OrderStatus>([
  "CANCELLED",
  "REJECTED",
  "RETURNED",
]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status];
}

export function isTerminalStatus(status: OrderStatus): boolean {
  return TERMINAL_ORDER_STATUSES.includes(status);
}

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  role: UserRole
): boolean {
  const rules = TRANSITIONS[from];
  return rules.some((rule) => rule.to === to && rule.roles.includes(role));
}

export function isWithinReturnWindow(
  deliveredAt?: Date | string | null,
  days = DEFAULT_RETURN_WINDOW_DAYS,
  now = new Date()
): boolean {
  if (!deliveredAt || days <= 0) {
    return false;
  }

  const deliveredDate =
    deliveredAt instanceof Date ? deliveredAt : new Date(deliveredAt);
  if (Number.isNaN(deliveredDate.getTime())) {
    return false;
  }

  const elapsedMs = now.getTime() - deliveredDate.getTime();
  return elapsedMs >= 0 && elapsedMs <= days * MS_PER_DAY;
}

export function getAllowedTransitions(
  order: { status: OrderStatus; deliveredAt?: Date | string | null },
  role: UserRole,
  now = new Date()
): OrderStatus[] {
  const rules = TRANSITIONS[order.status];
  return rules
    .filter((rule) => {
      if (!rule.roles.includes(role)) {
        return false;
      }
      if (rule.to === "RETURN_REQUESTED") {
        return isWithinReturnWindow(
          order.deliveredAt,
          DEFAULT_RETURN_WINDOW_DAYS,
          now
        );
      }
      return true;
    })
    .map((rule) => rule.to);
}

export function requiresReason(to: OrderStatus): boolean {
  return REASON_REQUIRED_STATUSES.has(to);
}

export function restoresStock(to: OrderStatus): boolean {
  return STOCK_RESTORING_STATUSES.has(to);
}
