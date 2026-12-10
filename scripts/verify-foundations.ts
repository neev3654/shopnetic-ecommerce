import assert from "node:assert/strict";
import {
  canTransition,
  getAllowedTransitions,
  getStatusLabel,
  isTerminalStatus,
  isWithinReturnWindow,
  ORDER_STATUSES,
  requiresReason,
  restoresStock,
} from "../src/lib/order-status";
import {
  getLast7DaysRange,
  getLastWeekRange,
  getThisMonthRange,
  getThisWeekRange,
  getTodayRange,
  getYesterdayRange,
} from "../src/lib/date-ranges";
import {
  cancelOrderSchema,
  cartItemSchema,
  loginSchema,
  productPatchSchema,
  productSchema,
  registerSchema,
  returnRequestSchema,
  reviewSchema,
  shippingAddressSchema,
  syncCartSchema,
  updateStatusSchema,
} from "../src/lib/validations";

// 1. Order status transitions
assert.equal(canTransition("PENDING", "CONFIRMED", "ADMIN"), true);
assert.equal(canTransition("PENDING", "CONFIRMED", "USER"), false);
assert.equal(canTransition("PENDING", "REJECTED", "ADMIN"), true);
assert.equal(canTransition("PENDING", "REJECTED", "USER"), false);
assert.equal(canTransition("PENDING", "CANCELLED", "USER"), true);
assert.equal(canTransition("PENDING", "CANCELLED", "ADMIN"), true);

assert.equal(canTransition("CONFIRMED", "SHIPPED", "ADMIN"), true);
assert.equal(canTransition("CONFIRMED", "SHIPPED", "USER"), false);
assert.equal(canTransition("CONFIRMED", "REJECTED", "ADMIN"), true);
assert.equal(canTransition("CONFIRMED", "CANCELLED", "USER"), true);
assert.equal(canTransition("CONFIRMED", "CANCELLED", "ADMIN"), true);

assert.equal(canTransition("SHIPPED", "DELIVERED", "ADMIN"), true);
assert.equal(canTransition("SHIPPED", "CANCELLED", "USER"), false);
assert.equal(canTransition("SHIPPED", "CANCELLED", "ADMIN"), false);

assert.equal(canTransition("DELIVERED", "RETURN_REQUESTED", "USER"), true);
assert.equal(canTransition("DELIVERED", "RETURN_REQUESTED", "ADMIN"), false);

assert.equal(canTransition("RETURN_REQUESTED", "RETURNED", "ADMIN"), true);
assert.equal(canTransition("RETURN_REQUESTED", "RETURN_REJECTED", "ADMIN"), true);
assert.equal(canTransition("RETURN_REQUESTED", "RETURNED", "USER"), false);

for (const terminal of [
  "CANCELLED",
  "REJECTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const) {
  assert.equal(isTerminalStatus(terminal), true);
  for (const target of ORDER_STATUSES) {
    assert.equal(canTransition(terminal, target, "ADMIN"), false);
    assert.equal(canTransition(terminal, target, "USER"), false);
  }
}

// Return window checks
const deliveredAt = new Date("2026-12-01T10:00:00.000Z");
assert.equal(
  isWithinReturnWindow(deliveredAt, 7, new Date("2026-12-08T10:00:00.000Z")),
  true
);
assert.equal(
  isWithinReturnWindow(deliveredAt, 7, new Date("2026-12-08T10:00:01.000Z")),
  false
);
assert.equal(
  isWithinReturnWindow(null, 7, new Date("2026-12-02T10:00:00.000Z")),
  false
);

assert.deepEqual(
  getAllowedTransitions(
    { status: "DELIVERED", deliveredAt },
    "USER",
    new Date("2026-12-05T10:00:00.000Z")
  ),
  ["RETURN_REQUESTED"]
);
assert.deepEqual(
  getAllowedTransitions(
    { status: "DELIVERED", deliveredAt },
    "USER",
    new Date("2026-12-10T10:00:00.000Z")
  ),
  []
);

assert.equal(requiresReason("CANCELLED"), true);
assert.equal(requiresReason("REJECTED"), true);
assert.equal(requiresReason("RETURN_REQUESTED"), true);
assert.equal(requiresReason("RETURN_REJECTED"), true);
assert.equal(requiresReason("CONFIRMED"), false);
assert.equal(requiresReason("RETURNED"), false);

assert.equal(restoresStock("CANCELLED"), true);
assert.equal(restoresStock("REJECTED"), true);
assert.equal(restoresStock("RETURNED"), true);
assert.equal(restoresStock("RETURN_REJECTED"), false);
assert.equal(restoresStock("DELIVERED"), false);
assert.equal(getStatusLabel("RETURN_REQUESTED"), "Return Requested");

// 2. Date ranges in Asia/Kolkata (+05:30)
// 2026-12-10T19:00:00.000Z === 2026-12-11 00:30:00 IST (Friday)
const nowIst = new Date("2026-12-10T19:00:00.000Z");

const today = getTodayRange(nowIst, "Asia/Kolkata");
assert.equal(today.start.toISOString(), "2026-12-10T18:30:00.000Z");
assert.equal(today.end.toISOString(), "2026-12-10T19:00:00.000Z");

const yesterday = getYesterdayRange(nowIst, "Asia/Kolkata");
assert.equal(yesterday.start.toISOString(), "2026-12-09T18:30:00.000Z");
assert.equal(yesterday.end.toISOString(), "2026-12-10T18:29:59.999Z");

// Friday Dec 11 IST -> Monday of this week is Dec 7 00:00 IST = Dec 6 18:30 UTC
const thisWeek = getThisWeekRange(nowIst, "Asia/Kolkata");
assert.equal(thisWeek.start.toISOString(), "2026-12-06T18:30:00.000Z");
assert.equal(thisWeek.end.toISOString(), nowIst.toISOString());

// Last week: Mon Nov 30 00:00 IST (Nov 29 18:30Z) -> Sun Dec 6 23:59:59.999 IST (Dec 6 18:29:59.999Z)
const lastWeek = getLastWeekRange(nowIst, "Asia/Kolkata");
assert.equal(lastWeek.start.toISOString(), "2026-11-29T18:30:00.000Z");
assert.equal(lastWeek.end.toISOString(), "2026-12-06T18:29:59.999Z");

// This month: Dec 1 00:00 IST = Nov 30 18:30 UTC
const thisMonth = getThisMonthRange(nowIst, "Asia/Kolkata");
assert.equal(thisMonth.start.toISOString(), "2026-11-30T18:30:00.000Z");
assert.equal(thisMonth.end.toISOString(), nowIst.toISOString());

// Last 7 days: Dec 5 00:00 IST (Dec 4 18:30 UTC) -> now
const last7Days = getLast7DaysRange(nowIst, "Asia/Kolkata");
assert.equal(last7Days.start.toISOString(), "2026-12-04T18:30:00.000Z");
assert.equal(last7Days.end.toISOString(), nowIst.toISOString());

// 3. Validation schemas
assert.equal(
  registerSchema.safeParse({
    name: "Neev Patel",
    email: "Neev@Example.com",
    password: "Password1",
    confirmPassword: "Password2",
  }).success,
  false
);
assert.equal(
  registerSchema.safeParse({
    name: "Neev Patel",
    email: "  Neev@Example.com ",
    password: "Password1",
    confirmPassword: "Password1",
  }).success,
  true
);
assert.equal(
  loginSchema.safeParse({ email: "neev@example.com", password: "secret" })
    .success,
  true
);
assert.equal(
  productSchema.safeParse({
    name: "Test Headphones",
    description: "Wireless active noise cancelling headphones",
    price: 1999,
    stock: 10,
    category: "Electronics",
    subCategory: "Audio",
    brand: "SoundWave",
    images: ["https://example.com/headphones.jpg"],
    variants: [],
    isActive: true,
  }).success,
  true
);
assert.equal(productPatchSchema.safeParse({}).success, false);
assert.equal(productPatchSchema.safeParse({ price: 999 }).success, true);

assert.equal(
  shippingAddressSchema.safeParse({
    fullName: "Neev Patel",
    phone: "9876543210",
    addressLine: "12 MG Road, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
  }).success,
  true
);
assert.equal(
  shippingAddressSchema.safeParse({
    fullName: "Neev Patel",
    phone: "12345",
    addressLine: "12 MG Road",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "56003",
  }).success,
  false
);

assert.equal(updateStatusSchema.safeParse({ status: "REJECTED" }).success, false);
assert.equal(
  updateStatusSchema.safeParse({
    status: "REJECTED",
    reason: "Out of stock in warehouse",
  }).success,
  true
);
assert.equal(
  cancelOrderSchema.safeParse({ reason: "Changed my mind" }).success,
  true
);
assert.equal(
  returnRequestSchema.safeParse({ reason: "Item arrived with broken hinge" })
    .success,
  true
);
assert.equal(
  reviewSchema.safeParse({ rating: 5, comment: "Great sound quality!" }).success,
  true
);
assert.equal(
  cartItemSchema.safeParse({
    productId: "507f1f77bcf86cd799439011",
    variant: "Matte Black",
    quantity: 2,
  }).success,
  true
);
assert.equal(syncCartSchema.safeParse({ items: [] }).success, true);

console.log("All shared foundation checks passed.");
