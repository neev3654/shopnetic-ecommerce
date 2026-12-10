import assert from "node:assert/strict";
import dotenv from "dotenv";
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "../src/lib/mongodb";
import {
  getAllDashboardStats,
  getAdminUsers,
} from "../src/lib/services/stats.service";
import { Order } from "../src/models/Order";
import { Product } from "../src/models/Product";
import { RevenueEntry } from "../src/models/RevenueEntry";
import { User } from "../src/models/User";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  await connectToDatabase();

  const tag = `verify-${Date.now()}`;
  const createdUserIds: Types.ObjectId[] = [];
  const createdProductIds: Types.ObjectId[] = [];
  const createdOrderIds: Types.ObjectId[] = [];

  try {
    const before = await getAllDashboardStats();

    const user = await User.create({
      name: `Stats Test User ${tag}`,
      email: `${tag}@example.test`,
      role: "USER",
    });
    createdUserIds.push(user._id);

    const lowStockProduct = await Product.create({
      name: `Low Stock Item ${tag}`,
      description: "Temporary test product for stats verification",
      price: 500,
      stock: 3,
      category: "Electronics",
      subCategory: "Audio",
      brand: "TestBrand",
      images: ["https://example.com/item.jpg"],
      variants: [],
      isActive: true,
    });
    createdProductIds.push(lowStockProduct._id);

    const baseAddress = {
      fullName: "Test Buyer",
      phone: "9876543210",
      addressLine: "100 Test Street",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
    };

    const deliveredOrder = await Order.create({
      orderNumber: `SHP-TEST-${tag}-1`,
      user: user._id,
      items: [
        {
          product: lowStockProduct._id,
          name: lowStockProduct.name,
          image: "https://example.com/item.jpg",
          price: 500,
          quantity: 2,
        },
      ],
      shippingAddress: baseAddress,
      subtotal: 1000,
      shippingFee: 0,
      total: 1000,
      paymentMethod: "COD",
      status: "DELIVERED",
      deliveredAt: new Date(),
      statusHistory: [
        {
          status: "PENDING",
          changedBy: user._id,
          role: "USER",
          changedAt: new Date(),
        },
        {
          status: "DELIVERED",
          changedBy: user._id,
          role: "ADMIN",
          changedAt: new Date(),
        },
      ],
    });
    createdOrderIds.push(deliveredOrder._id);

    const returnedOrder = await Order.create({
      orderNumber: `SHP-TEST-${tag}-2`,
      user: user._id,
      items: [
        {
          product: lowStockProduct._id,
          name: lowStockProduct.name,
          image: "https://example.com/item.jpg",
          price: 500,
          quantity: 1,
        },
      ],
      shippingAddress: baseAddress,
      subtotal: 500,
      shippingFee: 0,
      total: 500,
      paymentMethod: "COD",
      status: "RETURNED",
      deliveredAt: new Date(),
      statusHistory: [
        {
          status: "PENDING",
          changedBy: user._id,
          role: "USER",
          changedAt: new Date(),
        },
      ],
    });
    createdOrderIds.push(returnedOrder._id);

    const pendingOrder = await Order.create({
      orderNumber: `SHP-TEST-${tag}-3`,
      user: user._id,
      items: [
        {
          product: lowStockProduct._id,
          name: lowStockProduct.name,
          image: "https://example.com/item.jpg",
          price: 500,
          quantity: 1,
        },
      ],
      shippingAddress: baseAddress,
      subtotal: 500,
      shippingFee: 0,
      total: 500,
      paymentMethod: "COD",
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          changedBy: user._id,
          role: "USER",
          changedAt: new Date(),
        },
      ],
    });
    createdOrderIds.push(pendingOrder._id);

    // Ledger: +1000 SALE, +500 SALE, -500 REFUND -> net +1000 today
    await RevenueEntry.insertMany([
      { order: deliveredOrder._id, type: "SALE", amount: 1000 },
      { order: returnedOrder._id, type: "SALE", amount: 500 },
      { order: returnedOrder._id, type: "REFUND", amount: -500 },
    ]);

    const after = await getAllDashboardStats();

    assert.equal(after.orders.total - before.orders.total, 3);
    assert.equal(after.orders.pending - before.orders.pending, 1);
    assert.equal(after.orders.delivered - before.orders.delivered, 1);

    assert.equal(after.revenue.today - before.revenue.today, 1000);
    assert.equal(after.revenue.thisWeek - before.revenue.thisWeek, 1000);
    assert.equal(after.revenue.allTime - before.revenue.allTime, 1000);
    assert.equal(after.revenue.dailyLast7Days.length, 7);

    assert.equal(
      after.counts.activeProducts - before.counts.activeProducts,
      1
    );
    assert.equal(
      after.counts.totalCustomers - before.counts.totalCustomers,
      1
    );
    assert.ok(
      after.lowStock.some(
        (p) => p._id === lowStockProduct._id.toString() && p.stock === 3
      )
    );
    assert.ok(
      after.recentOrders.some(
        (o) => o.orderNumber === `SHP-TEST-${tag}-3`
      )
    );

    const adminUsers = await getAdminUsers({ search: tag });
    assert.equal(adminUsers.items.length, 1);
    assert.equal(adminUsers.items[0].orderCount, 3);
    assert.equal(adminUsers.items[0].totalSpent, 1000);

    console.log("All live stats aggregation checks passed.");
  } finally {
    if (createdOrderIds.length > 0) {
      await RevenueEntry.deleteMany({ order: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdProductIds.length > 0) {
      await Product.deleteMany({ _id: { $in: createdProductIds } });
    }
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
