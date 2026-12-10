import assert from "node:assert/strict";
import { Types } from "mongoose";
import { mergeCartItems } from "../src/lib/services/cart.service";

const idA = new Types.ObjectId().toString();
const idB = new Types.ObjectId().toString();
const idC = new Types.ObjectId().toString();
const idInactive = new Types.ObjectId().toString();
const idMissing = new Types.ObjectId().toString();

const productMap = new Map([
  [
    idA,
    {
      _id: new Types.ObjectId(idA),
      name: "Headphones",
      price: 4999,
      stock: 4,
      images: ["https://example.com/a.jpg"],
      variants: [
        {
          name: "Color",
          options: [
            { value: "Black", stock: 4 },
            { value: "Silver", price: 5299, stock: 2 },
          ],
        },
      ],
      isActive: true,
    },
  ],
  [
    idB,
    {
      _id: new Types.ObjectId(idB),
      name: "USB-C Hub",
      price: 2299,
      stock: 10,
      images: ["https://example.com/b.jpg"],
      variants: [],
      isActive: true,
    },
  ],
  [
    idC,
    {
      _id: new Types.ObjectId(idC),
      name: "Mug Set",
      price: 449,
      stock: 5,
      images: ["https://example.com/c.jpg"],
      variants: [],
      isActive: true,
    },
  ],
  [
    idInactive,
    {
      _id: new Types.ObjectId(idInactive),
      name: "Discontinued Item",
      price: 999,
      stock: 5,
      images: [],
      variants: [],
      isActive: false,
    },
  ],
]);

// Flow 2: Login during checkout (DB cart empty, guest has items -> merged with DB prices)
const flow2 = mergeCartItems(
  [],
  [{ productId: idA, variant: "Silver", quantity: 5 }],
  productMap,
  "merge"
);
assert.equal(flow2.items.length, 1);
assert.equal(flow2.items[0].price, 5299);
assert.equal(flow2.items[0].quantity, 2); // capped at Silver variant stock (2)

// Flow 3: Login before shopping + restore (guest empty, DB has saved items)
const flow3 = mergeCartItems(
  [{ productId: idB, quantity: 3 }],
  [],
  productMap,
  "merge"
);
assert.equal(flow3.items.length, 1);
assert.equal(flow3.items[0].productId, idB);
assert.equal(flow3.items[0].quantity, 3);
assert.equal(flow3.items[0].price, 2299);

// Flow 4: Merge with no duplicates + drop inactive/missing
const flow4 = mergeCartItems(
  [
    { productId: idA, variant: "Black", quantity: 3 },
    { productId: idC, quantity: 1 },
  ],
  [
    { productId: idA, variant: "Black", quantity: 2 },
    { productId: idB, quantity: 1 },
    { productId: idInactive, quantity: 1 },
    { productId: idMissing, quantity: 1 },
  ],
  productMap,
  "merge"
);
assert.equal(flow4.items.length, 3);
assert.equal(flow4.items[0].productId, idA);
assert.equal(flow4.items[0].quantity, 4); // 3 + 2 capped at stock 4
assert.equal(flow4.items[1].productId, idC);
assert.equal(flow4.items[2].productId, idB);

console.log("All cart merge checks passed.");
