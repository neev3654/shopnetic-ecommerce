import assert from "node:assert/strict";
import dotenv from "dotenv";
import mongoose, { Types } from "mongoose";
import { AuthError, sanitizeCallbackUrl } from "../src/lib/auth-helpers";
import { ConflictError, AppError } from "../src/lib/api-response";
import { connectToDatabase } from "../src/lib/mongodb";
import { checkRateLimit } from "../src/lib/rate-limit";
import {
  getCart,
  mergeCart,
  mergeCartItems,
} from "../src/lib/services/cart.service";
import {
  changeStatus,
  getOrderForUser,
  placeOrder,
} from "../src/lib/services/order.service";
import {
  deleteProduct,
  getProductById,
  listProducts,
} from "../src/lib/services/product.service";
import {
  canUserReview,
  createReview,
  deleteReview,
  listReviews,
  updateReview,
} from "../src/lib/services/review.service";
import { getAllDashboardStats } from "../src/lib/services/stats.service";
import {
  productSchema,
  registerSchema,
  shippingAddressSchema,
} from "../src/lib/validations";
import { Cart } from "../src/models/Cart";
import { Order } from "../src/models/Order";
import { Product } from "../src/models/Product";
import { RevenueEntry } from "../src/models/RevenueEntry";
import { Review } from "../src/models/Review";
import { User } from "../src/models/User";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function runStaticHardeningChecks(): Promise<void> {
  // 1. Mass-assignment stripping
  const reg = registerSchema.parse({
    name: "Alice",
    email: "alice@example.com",
    password: "Password1",
    confirmPassword: "Password1",
    role: "ADMIN",
    _id: "forged",
  });
  assert.equal("role" in reg, false);
  assert.equal("_id" in reg, false);

  const prod = productSchema.parse({
    name: "Hardened Widget",
    description: "A tested e-commerce widget description",
    price: 299,
    stock: 10,
    category: "Electronics",
    subCategory: "Accessories",
    brand: "Shopnetic",
    images: ["https://example.com/w.jpg"],
    rating: 5,
    numReviews: 999,
  });
  assert.equal("rating" in prod, false);
  assert.equal("numReviews" in prod, false);

  const addr = shippingAddressSchema.parse({
    fullName: "Alice",
    phone: "9876543210",
    addressLine: "42 MG Road",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
    subtotal: 1,
    total: 1,
    status: "DELIVERED",
  });
  assert.equal("subtotal" in addr, false);
  assert.equal("total" in addr, false);
  assert.equal("status" in addr, false);

  // 2. Open-redirect protection
  assert.equal(sanitizeCallbackUrl("/checkout"), "/checkout");
  assert.equal(sanitizeCallbackUrl("/orders?tab=active"), "/orders?tab=active");
  assert.equal(sanitizeCallbackUrl("https://evil.com"), "/");
  assert.equal(sanitizeCallbackUrl("//evil.com"), "/");
  assert.equal(sanitizeCallbackUrl("/\\evil.com"), "/");
  assert.equal(sanitizeCallbackUrl("javascript:alert(1)"), "/");
  assert.equal(sanitizeCallbackUrl("/login?next=/admin"), "/");
  assert.equal(sanitizeCallbackUrl("/register"), "/");

  // 3. Rate limiter sliding window
  const key = `test-rl-${Date.now()}`;
  const t0 = 1_000_000;
  assert.equal(checkRateLimit(key, 2, 60_000, t0).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000, t0 + 1000).allowed, true);
  const blocked = checkRateLimit(key, 2, 60_000, t0 + 2000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 58);
  assert.equal(checkRateLimit(key, 2, 60_000, t0 + 61_000).allowed, true);

  // 4. Tampered variant dropped by mergeCartItems
  const fakePid = new Types.ObjectId().toString();
  const map = new Map([
    [
      fakePid,
      {
        _id: new Types.ObjectId(fakePid),
        name: "Tee",
        price: 500,
        stock: 5,
        images: ["https://example.com/t.jpg"],
        variants: [{ name: "Size", options: [{ value: "M", stock: 5 }] }],
        isActive: true,
      },
    ],
  ]);
  const merged = mergeCartItems(
    [],
    [
      { productId: fakePid, variant: "FORGED_VARIANT", quantity: 1 },
      { productId: fakePid, variant: "M", quantity: 2 },
    ],
    map,
    "merge"
  );
  assert.equal(merged.items.length, 1);
  assert.equal(merged.items[0].variant, "M");
  assert.equal(merged.items[0].quantity, 2);

  console.log("Static hardening checks passed.");
}

async function runLiveFlowChecks(): Promise<void> {
  await connectToDatabase();

  const tag = `e2e-${Date.now()}`;
  const createdUserIds: Types.ObjectId[] = [];
  const createdProductIds: Types.ObjectId[] = [];
  const createdOrderIds: Types.ObjectId[] = [];

  try {
    const beforeStats = await getAllDashboardStats();

    const [buyer, otherUser, admin] = await User.create([
      { name: "Buyer One", email: `${tag}-buyer@example.test`, role: "USER" },
      { name: "Buyer Two", email: `${tag}-other@example.test`, role: "USER" },
      { name: "Admin User", email: `${tag}-admin@example.test`, role: "ADMIN" },
    ]);
    createdUserIds.push(buyer._id, otherUser._id, admin._id);

    // Ensure User default select excludes password
    const fetchedUser = await User.findById(buyer._id).lean();
    assert.equal(fetchedUser && "password" in fetchedUser, false);

    const [variantProduct, inactiveProduct, unreferencedProduct] =
      await Product.create([
        {
          name: `Hardening Phone ${tag}`,
          description: "Flagship smartphone for backend E2E verification",
          price: 1000,
          stock: 10,
          category: "Electronics",
          subCategory: "Phones",
          brand: `Brand-${tag}`,
          images: ["https://example.com/phone.jpg"],
          variants: [
            {
              name: "Storage",
              options: [
                { value: "128GB", price: 1000, stock: 5 },
                { value: "256GB", price: 1500, stock: 3 },
              ],
            },
          ],
          isActive: true,
        },
        {
          name: `Inactive Gadget ${tag}`,
          description: "Hidden inactive gadget for E2E verification",
          price: 200,
          stock: 5,
          category: "Electronics",
          subCategory: "Audio",
          brand: `Brand-${tag}`,
          images: ["https://example.com/inactive.jpg"],
          variants: [],
          isActive: false,
        },
        {
          name: `Unreferenced Item ${tag}`,
          description: "Unreferenced item to test hard delete vs soft delete",
          price: 300,
          stock: 4,
          category: "Accessories",
          subCategory: "Cables",
          brand: `Brand-${tag}`,
          images: ["https://example.com/cable.jpg"],
          variants: [],
          isActive: true,
        },
      ]);
    createdProductIds.push(
      variantProduct._id,
      inactiveProduct._id,
      unreferencedProduct._id
    );

    // Flow 1: Public listing hides inactive
    const publicList = await listProducts({ brand: `Brand-${tag}` });
    assert.equal(publicList.total, 2);
    await assert.rejects(
      () => getProductById(inactiveProduct._id.toString()),
      (err) => err instanceof AppError && err.statusCode === 404
    );

    // Flow 2-4: Merge cart + variant price & stock clamping
    await mergeCart(buyer._id.toString(), [
      {
        productId: variantProduct._id.toString(),
        variant: "256GB",
        quantity: 2,
      },
      {
        productId: inactiveProduct._id.toString(),
        quantity: 1,
      },
    ]);
    const cartAfterMerge = await getCart(buyer._id.toString());
    assert.equal(cartAfterMerge.length, 1);
    assert.equal(cartAfterMerge[0].price, 1500);
    assert.equal(cartAfterMerge[0].quantity, 2);

    const address = {
      fullName: "Buyer One",
      phone: "9876543210",
      addressLine: "12 Residency Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560025",
    };

    // Flow 6: Insufficient variant stock aborts transaction cleanly
    await mergeCart(buyer._id.toString(), [
      {
        productId: variantProduct._id.toString(),
        variant: "256GB",
        quantity: 5, // capped to 3 by mergeCart, let's test direct DB cart qty > 3
      },
    ]);
    await Cart.updateOne(
      { user: buyer._id },
      { $set: { "items.0.quantity": 4 } }
    );
    await assert.rejects(
      () => placeOrder(buyer._id.toString(), address),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );
    const unchangedProduct = await Product.findById(variantProduct._id).lean();
    assert.equal(unchangedProduct?.stock, 10);

    // Flow 5: Place valid order (qty 2 of 256GB @ 1500 = 3000 -> shipping 0)
    await Cart.updateOne(
      { user: buyer._id },
      { $set: { "items.0.quantity": 2 } }
    );
    const { order: order1 } = await placeOrder(buyer._id.toString(), address);
    createdOrderIds.push(new Types.ObjectId(order1._id));
    assert.equal(order1.status, "PENDING");
    assert.equal(order1.subtotal, 3000);
    assert.equal(order1.shippingFee, 0);
    assert.equal(order1.total, 3000);
    assert.equal((await getCart(buyer._id.toString())).length, 0);

    const afterOrder1Prod = await Product.findById(variantProduct._id).lean();
    assert.equal(afterOrder1Prod?.stock, 8);
    assert.equal(afterOrder1Prod?.variants[0].options[1].stock, 1);

    // Cross-user access blocked with 404
    await assert.rejects(
      () => getOrderForUser(otherUser._id.toString(), order1._id),
      (err) => err instanceof AppError && err.statusCode === 404
    );

    // Flow 7: User cancels PENDING order -> stock & variant stock restored
    const cancelled = await changeStatus({
      orderId: order1._id,
      to: "CANCELLED",
      actor: { id: buyer._id.toString(), role: "USER" },
      reason: "Changed my mind before dispatch",
    });
    assert.equal(cancelled.order.status, "CANCELLED");
    const afterCancelProd = await Product.findById(variantProduct._id).lean();
    assert.equal(afterCancelProd?.stock, 10);
    assert.equal(afterCancelProd?.variants[0].options[1].stock, 3);

    // Flow 8 & 10: Second order -> admin confirm -> ship -> deliver -> forged transitions blocked
    await mergeCart(buyer._id.toString(), [
      {
        productId: variantProduct._id.toString(),
        variant: "256GB",
        quantity: 1,
      },
    ]);
    const { order: order2 } = await placeOrder(buyer._id.toString(), address);
    createdOrderIds.push(new Types.ObjectId(order2._id));

    // Invalid: PENDING -> DELIVERED
    await assert.rejects(
      () =>
        changeStatus({
          orderId: order2._id,
          to: "DELIVERED",
          actor: { id: admin._id.toString(), role: "ADMIN" },
        }),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );
    // Invalid: USER cannot confirm
    await assert.rejects(
      () =>
        changeStatus({
          orderId: order2._id,
          to: "CONFIRMED",
          actor: { id: buyer._id.toString(), role: "USER" },
        }),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );

    await changeStatus({
      orderId: order2._id,
      to: "CONFIRMED",
      actor: { id: admin._id.toString(), role: "ADMIN" },
    });
    await changeStatus({
      orderId: order2._id,
      to: "SHIPPED",
      actor: { id: admin._id.toString(), role: "ADMIN" },
    });

    // Invalid: cancel SHIPPED order
    await assert.rejects(
      () =>
        changeStatus({
          orderId: order2._id,
          to: "CANCELLED",
          actor: { id: buyer._id.toString(), role: "USER" },
          reason: "Too late to cancel",
        }),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );

    // Flow 11 (non-buyer / pre-delivery blocked)
    await assert.rejects(
      () =>
        createReview(buyer._id.toString(), variantProduct._id.toString(), {
          rating: 5,
          comment: "Trying before delivery",
        }),
      (err) => err instanceof AuthError && err.statusCode === 403
    );

    // Deliver order2 -> SALE revenue recorded
    const delivered = await changeStatus({
      orderId: order2._id,
      to: "DELIVERED",
      actor: { id: admin._id.toString(), role: "ADMIN" },
    });
    assert.equal(delivered.order.status, "DELIVERED");
    assert.ok(delivered.order.deliveredAt);

    // Invalid: reject DELIVERED order
    await assert.rejects(
      () =>
        changeStatus({
          orderId: order2._id,
          to: "REJECTED",
          actor: { id: admin._id.toString(), role: "ADMIN" },
          reason: "Invalid reject attempt",
        }),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );

    // Flow 11: Buyer reviews product, duplicate blocked, non-owner blocked, rating recalculated
    const eligibility = await canUserReview(
      buyer._id.toString(),
      variantProduct._id.toString()
    );
    assert.equal(eligibility.canReview, true);

    const review = await createReview(
      buyer._id.toString(),
      variantProduct._id.toString(),
      { rating: 5, comment: "Excellent phone build and battery!" }
    );
    assert.equal(review.verifiedPurchase, true);

    await assert.rejects(
      () =>
        createReview(buyer._id.toString(), variantProduct._id.toString(), {
          rating: 4,
          comment: "Duplicate review attempt",
        }),
      (err) => err instanceof ConflictError && err.statusCode === 409
    );

    await assert.rejects(
      () =>
        updateReview(otherUser._id.toString(), review._id, {
          rating: 1,
          comment: "Trying to hijack review",
        }),
      (err) => err instanceof AuthError && err.statusCode === 403
    );

    await updateReview(buyer._id.toString(), review._id, {
      rating: 4,
      comment: "Updated rating to 4 stars",
    });
    let ratedProduct = await Product.findById(variantProduct._id).lean();
    assert.equal(ratedProduct?.rating, 4);
    assert.equal(ratedProduct?.numReviews, 1);

    const reviewsPage = await listReviews(variantProduct._id.toString());
    assert.equal(reviewsPage.total, 1);
    assert.equal(reviewsPage.items[0].verifiedPurchase, true);

    await deleteReview(
      { id: admin._id.toString(), role: "ADMIN" },
      review._id
    );
    ratedProduct = await Product.findById(variantProduct._id).lean();
    assert.equal(ratedProduct?.rating, 0);
    assert.equal(ratedProduct?.numReviews, 0);

    // Flow 9: Return request -> approve RETURNED -> stock restored + REFUND entry
    await changeStatus({
      orderId: order2._id,
      to: "RETURN_REQUESTED",
      actor: { id: buyer._id.toString(), role: "USER" },
      reason: "Screen arrived with minor dead pixel",
    });
    await changeStatus({
      orderId: order2._id,
      to: "RETURNED",
      actor: { id: admin._id.toString(), role: "ADMIN" },
      reason: "Pickup completed and verified",
    });

    const afterReturnProd = await Product.findById(variantProduct._id).lean();
    assert.equal(afterReturnProd?.stock, 10);
    assert.equal(afterReturnProd?.variants[0].options[1].stock, 3);

    // Flow 12: Stats net revenue (+1500 - 1500 = 0 delta), soft vs hard delete
    const afterStats = await getAllDashboardStats();
    assert.equal(afterStats.revenue.allTime - beforeStats.revenue.allTime, 0);

    const softDel = await deleteProduct(variantProduct._id.toString());
    assert.equal(softDel.softDeleted, true);
    const hardDel = await deleteProduct(unreferencedProduct._id.toString());
    assert.equal(hardDel.softDeleted, false);

    console.log("All 12 live backend E2E flow checks passed.");
  } finally {
    if (createdOrderIds.length > 0) {
      await RevenueEntry.deleteMany({ order: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdProductIds.length > 0) {
      await Review.deleteMany({ product: { $in: createdProductIds } });
      await Product.deleteMany({ _id: { $in: createdProductIds } });
    }
    if (createdUserIds.length > 0) {
      await Cart.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await mongoose.disconnect();
  }
}

async function main(): Promise<void> {
  await runStaticHardeningChecks();
  await runLiveFlowChecks();
}

main().catch((error) => {
  console.error("Hardening verification failed:", error);
  process.exit(1);
});
