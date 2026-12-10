import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/mongodb";
import { productSchema } from "../src/lib/validations/product";
import { Product } from "../src/models/Product";
import { User } from "../src/models/User";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function confirmReset(): Promise<boolean> {
  if (process.argv.includes("--confirm")) {
    return true;
  }

  const rl = readline.createInterface({ input, output });
  try {
    const answer = await rl.question(
      'This will delete all products from MongoDB. Type "RESET" to confirm: '
    );
    return answer.trim() === "RESET";
  } finally {
    rl.close();
  }
}

async function seedProducts(): Promise<{ createdOrUpdated: number }> {
  const productsPath = path.resolve(process.cwd(), "src/data/products.json");
  const rawJson = fs.readFileSync(productsPath, "utf8");
  const rawProducts: unknown = JSON.parse(rawJson);

  if (!Array.isArray(rawProducts)) {
    throw new Error("src/data/products.json must contain a JSON array");
  }

  let count = 0;
  for (const rawItem of rawProducts) {
    const parsed = productSchema.parse(rawItem);
    await Product.findOneAndUpdate(
      { name: parsed.name },
      {
        $set: {
          description: parsed.description,
          price: parsed.price,
          stock: parsed.stock,
          category: parsed.category,
          subCategory: parsed.subCategory,
          brand: parsed.brand,
          images: parsed.images,
          variants: parsed.variants,
          isActive: parsed.isActive,
        },
        $setOnInsert: {
          rating: 0,
          numReviews: 0,
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    count += 1;
  }

  return { createdOrUpdated: count };
}

async function seedAdminUser(): Promise<{ email: string; created: boolean }> {
  const name = process.env.SEED_ADMIN_NAME?.trim();
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in environment."
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ email }).select("_id").lean();

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name,
          role: "ADMIN",
          password: hashedPassword,
        },
      }
    );
    return { email, created: false };
  }

  await User.create({
    name,
    email,
    password: hashedPassword,
    role: "ADMIN",
  });

  return { email, created: true };
}

async function main(): Promise<void> {
  const isReset = process.argv.includes("--reset");

  await connectToDatabase();

  if (isReset) {
    const confirmed = await confirmReset();
    if (!confirmed) {
      console.log("Product reset cancelled.");
      return;
    }

    const deleted = await Product.deleteMany({});
    console.log(`Cleared ${deleted.deletedCount} products.`);
  }

  const { createdOrUpdated } = await seedProducts();
  const adminResult = await seedAdminUser();

  console.log(`Upserted ${createdOrUpdated} products.`);
  console.log(
    `${adminResult.created ? "Created" : "Updated"} ADMIN user: ${adminResult.email}`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
