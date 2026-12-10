import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/mongodb";
import { Cart } from "../src/models/Cart";
import { Order } from "../src/models/Order";
import { Product } from "../src/models/Product";
import { RevenueEntry } from "../src/models/RevenueEntry";
import { Review } from "../src/models/Review";
import { User } from "../src/models/User";

interface ExpectedIndex {
  name: string;
  keys: Record<string, 1 | -1 | "text">;
  unique?: boolean;
}

function hasIndex(
  existing: Array<{ key: Record<string, unknown>; unique?: boolean }>,
  expected: ExpectedIndex
): boolean {
  return existing.some((idx) => {
    if (expected.unique && !idx.unique) {
      return false;
    }

    if (Object.values(expected.keys).includes("text")) {
      return idx.key._fts === "text";
    }

    const expectedEntries = Object.entries(expected.keys);
    const actualEntries = Object.entries(idx.key);
    if (expectedEntries.length !== actualEntries.length) {
      return false;
    }

    return expectedEntries.every(
      ([field, dir]) => idx.key[field] === dir
    );
  });
}

async function main(): Promise<void> {
  await connectToDatabase();

  const dbName = mongoose.connection.name;
  console.log(`Connected to database: ${dbName}`);

  const models = [
    {
      label: "User",
      model: User,
      expectedIndexes: [
        { name: "email_unique", keys: { email: 1 }, unique: true },
      ] as ExpectedIndex[],
    },
    {
      label: "Product",
      model: Product,
      expectedIndexes: [
        { name: "category", keys: { category: 1 } },
        { name: "subCategory", keys: { subCategory: 1 } },
        { name: "brand", keys: { brand: 1 } },
        { name: "isActive", keys: { isActive: 1 } },
        {
          name: "search_text",
          keys: { name: "text", description: "text", brand: "text" },
        },
      ] as ExpectedIndex[],
    },
    {
      label: "Cart",
      model: Cart,
      expectedIndexes: [
        { name: "user_unique", keys: { user: 1 }, unique: true },
      ] as ExpectedIndex[],
    },
    {
      label: "Order",
      model: Order,
      expectedIndexes: [
        { name: "orderNumber_unique", keys: { orderNumber: 1 }, unique: true },
        { name: "user", keys: { user: 1 } },
        { name: "status", keys: { status: 1 } },
        { name: "createdAt", keys: { createdAt: -1 } },
      ] as ExpectedIndex[],
    },
    {
      label: "Review",
      model: Review,
      expectedIndexes: [
        {
          name: "product_user_unique",
          keys: { product: 1, user: 1 },
          unique: true,
        },
      ] as ExpectedIndex[],
    },
    {
      label: "RevenueEntry",
      model: RevenueEntry,
      expectedIndexes: [
        { name: "createdAt", keys: { createdAt: -1 } },
        {
          name: "order_type_unique",
          keys: { order: 1, type: 1 },
          unique: true,
        },
      ] as ExpectedIndex[],
    },
  ];

  // Ensure schema indexes are materialized even on empty collections
  await Promise.all(models.map(({ model }) => model.init()));

  console.log("\nCollection document counts:");
  let missingIndexCount = 0;

  for (const { label, model, expectedIndexes } of models) {
    const count = await model.countDocuments();
    const rawIndexes = (await model.collection.indexes()) as Array<{
      key: Record<string, unknown>;
      unique?: boolean;
    }>;

    const indexStatus = expectedIndexes.map((expected) => {
      const ok = hasIndex(rawIndexes, expected);
      if (!ok) missingIndexCount += 1;
      return `${expected.name}:${ok ? "OK" : "MISSING"}`;
    });

    console.log(
      `- ${label} (${model.collection.collectionName}): ${count} docs | indexes [${indexStatus.join(", ")}]`
    );
  }

  const adminCount = await User.countDocuments({ role: "ADMIN" });
  const seedEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedAdminExists = seedEmail
    ? Boolean(await User.exists({ email: seedEmail, role: "ADMIN" }))
    : false;

  console.log("\nAdmin user check:");
  console.log(`- ADMIN account count: ${adminCount}`);
  if (seedEmail) {
    console.log(`- Seeded ADMIN exists: ${seedAdminExists}`);
  }

  if (missingIndexCount > 0) {
    console.error(`\nFailed: ${missingIndexCount} required index(es) missing.`);
    process.exitCode = 1;
  } else {
    console.log("\nAll database checks passed.");
  }
}

main()
  .catch((error) => {
    console.error(
      "Database check failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
