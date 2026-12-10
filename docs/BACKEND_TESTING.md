# Shopnetic Backend Testing Guide

A complete, step-by-step guide to verifying the Shopnetic backend (`shopnetic-ecommerce`) locally and against MongoDB Atlas.

---

## 1. Prerequisites

- **Node.js**: `v20+` (verified on `v22.20.0`) and `npm`
- **MongoDB Atlas**: Free `M0` cluster or higher (Atlas clusters run as replica sets, which are required for MongoDB multi-document transactions).
- **Atlas Network Access**: In MongoDB Atlas -> **Security -> Network Access**, allow your current IP address (or `0.0.0.0/0` during local development).
- **Environment variables (`.env.local`)**: Copy `.env.example` to `.env.local` and configure values locally (never commit `.env.local`):

| Variable | Where to get it |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas -> **Connect -> Drivers** SRV string pointing to your database (e.g. `shopnetic`) |
| `AUTH_SECRET` | Run `npx auth secret` or `openssl rand -base64 32` |
| `AUTH_URL` | `http://localhost:3000` locally (or your production domain later) |
| `AUTH_TRUST_HOST` | Leave empty locally; set `true` behind reverse proxies (Vercel / Render) |
| `AUTH_GOOGLE_ID` | Optional: Google Cloud Console -> OAuth 2.0 Web Client ID |
| `AUTH_GOOGLE_SECRET` | Optional: Google Cloud Console -> OAuth 2.0 Web Client Secret |
| `SEED_ADMIN_NAME` | Test admin display name (e.g. `Shopnetic Admin`) |
| `SEED_ADMIN_EMAIL` | Test admin email for `npm run seed` (not a personal email) |
| `SEED_ADMIN_PASSWORD` | Test admin password for `npm run seed` |
| `SHIPPING_FEE` | Flat shipping fee when subtotal is below threshold (e.g. `49`) |
| `FREE_SHIPPING_THRESHOLD` | Minimum subtotal for free shipping (e.g. `499`) |
| `APP_TIMEZONE` | IANA timezone for stats/order dates (default `Asia/Kolkata`) |

### Start the App

```bash
cd shopnetic-ecommerce
npm run dev
```

Or run the production build locally:

```bash
npm run build
npm run start
```

---

## 2. Quick Health Check

Run these commands from `shopnetic-ecommerce`:

| Step | Command | Expected Output |
| --- | --- | --- |
| 1. Install deps | `npm install` | Completes with 0 errors |
| 2. Seed DB | `npm run seed` | `Upserted 12 products.` and `Created/Updated ADMIN user: <SEED_ADMIN_EMAIL>` |
| 3. Check DB & indexes | `npm run check:db` | `Connected to database: shopnetic`, counts for all 6 collections, all indexes `OK`, `Seeded ADMIN exists: true`, `All database checks passed.` |
| 4. Start server | `npm run dev` | Next.js ready on `http://localhost:3000` |
| 5. Run smoke suite | `npm run smoke` | Table showing `PASS` on all 9 checks and `All 9 smoke checks passed.` |

You can also run the automated backend unit & E2E verification scripts:

```bash
npx tsx scripts/verify-foundations.ts
npx tsx scripts/verify-cart.ts
npx tsx scripts/verify-stats.ts
npx tsx scripts/verify-hardening.ts
```

---

## 3. Database Connection Tests & Common Errors

Run `npm run check:db` (which calls `tsx --env-file=.env.local scripts/check-db.ts`) to test MongoDB connectivity, collection counts, admin existence, and indexes without printing your URI or secrets.

| Error Message | Cause | Fix |
| --- | --- | --- |
| `Missing MONGODB_URI environment variable` | `.env.local` is missing or `MONGODB_URI=` is empty | Add `MONGODB_URI=...` to `.env.local` (no spaces around `=`, no trailing `;`) |
| `querySrv ECONNREFUSED` or `MongooseServerSelectionError` | Current IP is blocked in Atlas Network Access, or DNS/network is offline | Add your current IP (or `0.0.0.0/0` in dev) in Atlas -> **Network Access**, or verify internet connectivity |
| `bad auth : authentication failed` (`AtlasError 8000`) | Wrong DB username/password or unencoded special characters | Reset the password in Atlas -> **Database Access**, and URL-encode special characters (`@` -> `%40`, `#` -> `%23`, etc.) |
| `Transaction numbers are only allowed on a replica set member` | Connected to a standalone local `mongod` instead of a replica set | Use MongoDB Atlas (`M0`+) or start local `mongod` with `--replSet rs0` and run `rs.initiate()` |

---

## 4. Route-by-Route API Reference

Base URL: `http://localhost:3000` (on Windows PowerShell, use `curl.exe` instead of `curl` because `curl` is aliased to `Invoke-WebRequest`).

| Method | Path | Access | Query / Body | Expected Status |
| --- | --- | --- | --- | --- |
| `GET` | `/api/auth/csrf` | Public | — | `200` |
| `GET` | `/api/auth/session` | Public | — | `200` (`null` if guest) |
| `POST` | `/api/auth/callback/credentials` | Public | Form: `csrfToken`, `email`, `password` | `200`/`302` |
| `GET` | `/api/products` | Public (`includeInactive=true` Admin only) | `search`, `page`, `limit`, `sort`, `category`, `subCategory`, `brand`, `minPrice`, `maxPrice` | `200` |
| `POST` | `/api/products` | **ADMIN** | JSON matching `productSchema` | `201`, `400`, `401`, `403` |
| `GET` | `/api/products/[id]` | Public (`includeInactive=true` Admin only) | — | `200`, `400`, `404` |
| `PUT` | `/api/products/[id]` | **ADMIN** | Full JSON (`productSchema`) | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/products/[id]` | **ADMIN** | Partial JSON (`productPatchSchema`) | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/products/[id]` | **ADMIN** | — | `204` (hard delete), `200` (soft delete), `400`, `401`, `403`, `404` |
| `GET` | `/api/products/[id]/reviews` | Public | `page`, `limit` | `200`, `400`, `404` |
| `GET` | `/api/cart` | **USER / ADMIN** | — | `200`, `401` |
| `PUT` | `/api/cart` | **USER / ADMIN** | `?mode=merge` (optional), `{ items: [{ productId, variant?, quantity }] }` | `200`, `400`, `401` |
| `GET` | `/api/orders` | **USER / ADMIN** | User: `statusFilter`, `page`, `limit` · Admin: `status`, `search`, `page`, `limit` | `200`, `401` |
| `GET` | `/api/orders/[id]` | Owner or **ADMIN** | — | `200`, `400`, `401`, `404` |
| `GET` | `/api/admin/stats` | **ADMIN** | — (`Cache-Control: no-store`) | `200`, `401`, `403` |
| `GET` | `/api/admin/users` | **ADMIN** | `page`, `limit`, `search` | `200`, `401`, `403` |
| `GET` | `/api/admin/reviews` | **ADMIN** | `page`, `limit`, `productId` | `200`, `401`, `403` |

### Sample Requests & Responses

**List products (public):**
```bash
curl.exe -s "http://localhost:3000/api/products?category=Electronics&sort=price-asc&page=1&limit=4"
```
Sample `200` response:
```json
{
  "items": [
    {
      "_id": "<PRODUCT_ID>",
      "name": "NovaBook Pro USB-C Hub 8-in-1",
      "price": 2299,
      "stock": 50,
      "category": "Electronics",
      "subCategory": "Accessories",
      "brand": "VoltEdge",
      "images": ["https://..."],
      "variants": [],
      "rating": 0,
      "numReviews": 0,
      "isActive": true
    }
  ],
  "total": 4,
  "page": 1,
  "totalPages": 1
}
```

**Guest cart check (`401`):**
```bash
curl.exe -i "http://localhost:3000/api/cart"
```
Sample `401` response:
```json
{ "error": "Authentication required", "code": "UNAUTHORIZED" }
```

**Admin stats (authenticated admin):**
```bash
curl.exe -s -H "Cookie: authjs.session-token=<ADMIN_SESSION_TOKEN>" "http://localhost:3000/api/admin/stats"
```
Sample `200` response:
```json
{
  "orders": {
    "total": 3,
    "pending": 1,
    "inProgress": 1,
    "delivered": 1,
    "cancelledOrRejected": 0,
    "returnRequested": 0
  },
  "revenue": {
    "today": 1499,
    "yesterday": 0,
    "thisWeek": 1499,
    "lastWeek": 0,
    "thisMonth": 1499,
    "allTime": 1499,
    "dailyLast7Days": [{ "date": "2026-12-10", "revenue": 1499, "sales": 1499, "refunds": 0 }]
  },
  "recentOrders": [],
  "lowStock": [],
  "counts": { "activeProducts": 12, "totalProducts": 12, "totalCustomers": 1 },
  "topSellingProducts": []
}
```

---

## 5. How to Test Authenticated Routes

Auth.js v5 (`next-auth@5.0.0-beta.32`) uses encrypted JWT cookies:
- **Local HTTP (`http://localhost:3000`)**: `authjs.session-token`
- **Production HTTPS**: `__Secure-authjs.session-token`

### Option A: Grab Cookie From Browser DevTools (or Postman)
1. Sign in through the app UI (or POST to `/api/auth/callback/credentials` in Postman after fetching `/api/auth/csrf`).
2. Open Chrome/Edge **DevTools -> Application -> Cookies -> `http://localhost:3000`**.
3. Copy the value of `authjs.session-token`.
4. In **curl**:
   ```bash
   curl.exe -s -H "Cookie: authjs.session-token=<PASTE_TOKEN>" "http://localhost:3000/api/orders"
   ```
5. In **Postman**: Add header `Cookie` = `authjs.session-token=<PASTE_TOKEN>` (or enable Postman Cookie Interceptor / Cookie Jar).

### Option B: Separate USER vs ADMIN Sessions via `curl`

1. **Create/Use a USER session** (e.g., `buyer1@shopnetic.test` registered via `registerAction`, or create a second user `buyer2@shopnetic.test` for cross-user tests):
   ```bash
   curl.exe -c user-cookies.txt -s "http://localhost:3000/api/auth/csrf"
   # Copy csrfToken from JSON output, then sign in:
   curl.exe -b user-cookies.txt -c user-cookies.txt -X POST "http://localhost:3000/api/auth/callback/credentials" ^
     -H "Content-Type: application/x-www-form-urlencoded" ^
     -d "csrfToken=<CSRF_TOKEN>&email=buyer1@shopnetic.test&password=<USER_PASSWORD>"
   # Now call protected user routes:
   curl.exe -b user-cookies.txt "http://localhost:3000/api/cart"
   ```
2. **Create an ADMIN session** using `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `.env.local`:
   ```bash
   curl.exe -c admin-cookies.txt -s "http://localhost:3000/api/auth/csrf"
   curl.exe -b admin-cookies.txt -c admin-cookies.txt -X POST "http://localhost:3000/api/auth/callback/credentials" ^
     -H "Content-Type: application/x-www-form-urlencoded" ^
     -d "csrfToken=<CSRF_TOKEN>&email=<SEED_ADMIN_EMAIL>&password=<SEED_ADMIN_PASSWORD>"
   # Now call admin routes:
   curl.exe -b admin-cookies.txt "http://localhost:3000/api/admin/stats"
   ```

---

## 6. Server Action Testing

Server Actions (`src/actions/*.actions.ts`) do not expose static REST URLs — Next.js generates internal POST endpoints bound to client forms/buttons. Once the UI pages are connected, test each action as listed below (or run `npx tsx scripts/verify-hardening.ts` to exercise the underlying service/validation logic before the UI is built):

| Action (`src/actions/`) | UI Page / Trigger | Inputs | Expected Success | Expected Failure |
| --- | --- | --- | --- | --- |
| `registerAction` | `/register` form | `name`, `email`, `password` (8+ chars, upper/lower/digit), `confirmPassword` | `{ success: true, message }` + `USER` created in DB | Duplicate email -> `fieldErrors.email`; mismatch -> `fieldErrors.confirmPassword` |
| `loginAction` | `/login` form | `email`, `password`, optional `callbackUrl` | Sets `authjs.session-token` and redirects to sanitized `callbackUrl` | `{ success: false, message: "Invalid email or password." }` |
| `logoutAction` | Header logout button | — | Clears Zustand cart, clears session cookie, redirects to `/login` | Safe fallback error message |
| `syncCartAction` | Post-login cart sync hook | `{ items: [{ productId, variant?, quantity }] }` | Merges guest + DB cart, returns normalized `CartItemDTO[]` | `401` / validation error |
| `saveCartAction` | Cart add/qty/remove | `{ items: [...] }` | Replaces DB cart, returns DB-priced items | Validation error on qty `< 1` or bad ID |
| `clearCartAction` | Cart Clear button | — | Sets DB `Cart.items` to `[]` | Unauthenticated failure |
| `placeOrderAction` | `/checkout` submit | `shippingAddress` (`fullName`, 10-digit Indian `phone`, `addressLine`, `city`, `state`, 6-digit `pincode`) | Decrements stock, creates `PENDING` order, clears DB cart, redirects to `/orders/[id]/success` | `fieldErrors` on invalid address; stock conflict message if out of stock |
| `cancelOrderAction` | `/orders/[id]` Cancel button | `orderId`, `{ reason }` (5+ chars) | Status -> `CANCELLED`, stock restored | Blocked on `SHIPPED` / `DELIVERED` or short reason |
| `requestReturnAction` | `/orders/[id]` Return button | `orderId`, `{ reason }` (10+ chars) | Status -> `RETURN_REQUESTED` (within 7 days) | Blocked after 7 days or before `DELIVERED` |
| `adminUpdateOrderStatusAction` | `/admin/orders/[id]` | `orderId`, `{ status, reason? }` | Transitions status, updates `deliveredAt` / stock / `RevenueEntry` | `403` for non-admin; conflict on invalid transition; `reason` required for `REJECTED` / `RETURNED` / `RETURN_REJECTED` |
| `createProductAction` | `/admin/products/new` | `productSchema` fields | Creates product, revalidates `/`, `/products`, `/admin/products` | `403` non-admin; `fieldErrors` on invalid fields |
| `updateProductAction` | `/admin/products/[id]` | Bound `id` + partial fields | Updates product, revalidates product & listing | `403` non-admin; `404` missing |
| `deleteProductAction` | `/admin/products` Delete | `id` | Soft-deletes if in any `Order`; hard-deletes otherwise | `403` non-admin |
| `addReviewAction` | `/products/[id]` Review form | `productId`, `{ rating, comment }` | Creates review, updates `Product.rating` & `numReviews` | `403` if no `DELIVERED` order; `409` duplicate |
| `updateReviewAction` | `/products/[id]` Edit review | `reviewId`, `{ rating, comment }` | Updates review & recalculates rating | `403` if not owner |
| `deleteReviewAction` | `/products/[id]` Delete review | `reviewId` | Deletes review & recalculates rating | `403` if not owner |
| `adminDeleteReviewAction` | `/admin/reviews` Delete | `reviewId` | Removes any review & recalculates rating | `403` non-admin |

---

## 7. Step-by-Step 12 End-to-End Flows

1. **Guest cart persistence**: Add item as guest -> reload page -> confirm `localStorage` retains item; `GET /api/cart` returns `401`.
2. **Login during checkout**: As guest with items in cart, click Checkout -> redirected to `/login?callbackUrl=/checkout` -> sign in -> `syncCartAction` merges items -> verify `carts` document in Atlas has items with DB prices.
3. **Login before shopping + restore**: Sign in first -> `syncCartAction({ items: [] })` returns saved `carts` items from MongoDB -> verify cart badge restores items.
4. **Cart merge without duplicates**: Put Product A (`qty: 2`, stock `4`) in DB cart, add Product A (`qty: 3`) as guest -> login -> `syncCartAction` merges into single line with `qty: 4` (capped at stock); inactive/tampered variants are dropped.
5. **Place order (COD)**: Submit valid `shippingAddress` at `/checkout` -> verify redirect to `/orders/[id]/success`, local & DB cart are empty, `orders` doc has `status: "PENDING"`, `orderNumber: "SHP-YYYYMMDD-XXXX"`, `subtotal`, `shippingFee` (`49` if `< 499`, `0` if `>= 499`), `total`, and `products.stock` (and variant `options[].stock` if defined) decreased by `qty`.
6. **User cancel (`PENDING` / `CONFIRMED`)**: On `/orders/[id]`, submit `cancelOrderAction` with `reason` -> verify `status: "CANCELLED"`, `statusHistory` has new entry (`role: "USER"`), and `products.stock` is restored.
7. **Admin confirm -> ship -> deliver**: Sign in as `ADMIN` -> advance `PENDING -> CONFIRMED -> SHIPPED -> DELIVERED` -> verify `deliveredAt` is populated and `revenueentries` has exactly **one** `{ order, type: "SALE", amount: +total }` document.
8. **Return request & approval**: Within 7 days of `deliveredAt`, customer submits `requestReturnAction` (`reason` >= 10 chars) -> `RETURN_REQUESTED`; Admin approves (`RETURNED`, `reason` >= 5 chars) -> verify `products.stock` restored and `revenueentries` has `{ order, type: "REFUND", amount: -total }` (net revenue = `0`).
9. **Invalid transitions & return expiry**: Try cancelling a `SHIPPED` order, rejecting a `DELIVERED` order, skipping `PENDING -> DELIVERED`, or returning > 7 days after `deliveredAt` -> all rejected with `409 Conflict` / failure result; DB unchanged.
10. **Reviews**: Try `addReviewAction` before delivery -> `403`; after `DELIVERED` -> `201`/success (`verifiedPurchase: true`); submit again -> `409`; another user tries edit/delete -> `403`; verify `Product.rating` and `Product.numReviews` match `Review` average after create/update/delete.
11. **Admin product CRUD & soft delete**: Create product (`POST /api/products` -> `201`), update (`PATCH` -> `200`), delete unreferenced product (`DELETE` -> `204`), delete product referenced by an order (`DELETE` -> `200`, `isActive: false` in `products` and hidden from `GET /api/products`).
12. **Access control**: Guest hits `/api/cart`, `/api/orders`, `/api/admin/stats` -> `401`; signed-in `USER` hits `/api/admin/stats` or `POST /api/products` -> `403`; `buyer2` calls `GET /api/orders/<buyer1OrderId>` -> `404`.

---

## 8. Negative & Security Tests

- **Forged order status**: User sends `adminUpdateOrderStatusAction` or invalid transition (`PENDING -> DELIVERED`) -> `403` (for role) or `409` (`canTransition` blocks).
- **401 vs 403**: Unauthenticated request to `/api/admin/stats` -> `401`; signed-in `USER` to `/api/admin/stats` -> `403`.
- **Cross-user order**: `buyer2` queries `GET /api/orders/<buyer1OrderId>` or calls `cancelOrderAction` -> `404 Order not found`.
- **Mass assignment ignored**: Sending `{ role: "ADMIN" }` to `registerAction`, `{ rating: 5 }` to `POST /api/products`, or `{ price: 1, total: 1 }` to cart/checkout -> stripped by Zod / ignored by server DB pricing.
- **Duplicate / unverified review**: Duplicate review -> `409`; non-`DELIVERED` review -> `403`.
- **Out-of-stock / double-click Place Order**: Two concurrent `placeOrder` calls when stock is `1` -> first succeeds and clears `Cart`; second aborts cleanly (`409` or `400 EMPTY_CART`), no overselling, no duplicate orders.
- **Open-redirect protection**: `loginAction` with `callbackUrl: "https://evil.com"` or `"//evil.com"` -> `sanitizeCallbackUrl` forces redirect to `"/"`.
- **Malformed JSON vs validation error**: Invalid JSON body `"{bad"` -> `400` with `code: "MALFORMED_JSON"`; valid JSON missing required fields -> `400` with `code: "VALIDATION_ERROR"` and `fieldErrors`.
- **Invalid ObjectId**: `/api/products/not-a-valid-id` or `/api/orders/123` -> `400` with `code: "INVALID_ID"` (never `500` crash).

---

## 9. Stock & Revenue Verification (`mongosh` / Atlas)

Connect with `mongosh "<YOUR_MONGODB_URI>"` or open **MongoDB Atlas -> Browse Collections -> `shopnetic`**:

```javascript
// 1. Check product & variant stock before and after order/cancel/return
db.products.find(
  { name: /AeroPulse/i },
  { name: 1, stock: 1, "variants.options": 1, rating: 1, numReviews: 1, isActive: 1 }
)

// 2. Inspect order totals, status, deliveredAt, and full statusHistory
db.orders.find(
  { orderNumber: "SHP-20261210-XXXX" },
  { orderNumber: 1, status: 1, subtotal: 1, shippingFee: 1, total: 1, deliveredAt: 1, statusHistory: 1 }
)

// 3. Check RevenueEntry ledger for an order (at most 1 SALE and 1 REFUND)
db.revenueentries.find({ order: ObjectId("<ORDER_ID>") })

// 4. Sum net revenue all-time to verify GET /api/admin/stats -> revenue.allTime
db.revenueentries.aggregate([
  { $group: { _id: null, netRevenue: { $sum: "$amount" }, entries: { $sum: 1 } } }
])

// 5. Sum today's revenue in Asia/Kolkata
db.revenueentries.aggregate([
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
      netRevenue: { $sum: "$amount" }
    }
  },
  { $sort: { _id: -1 } }
])
```

---

## 10. Final Pass / Fail Checklist

- [ ] `npx tsc --noEmit` passes with 0 errors
- [ ] `npm run lint` passes with 0 errors
- [ ] `npm run build` completes cleanly
- [ ] `npm run check:db` confirms all 6 collections, all indexes `OK`, and `ADMIN` user exists
- [ ] `npm run seed` run twice produces identical counts (`12` products, `1` admin)
- [ ] `npm run smoke` passes all 9 endpoint checks
- [ ] `npx tsx scripts/verify-hardening.ts` passes all static and 12 live E2E checks
- [ ] Guest receives `401` on `/api/cart`, `/api/orders`, `/api/admin/*`
- [ ] `USER` receives `403` on `/api/admin/*` and admin product mutations
- [ ] `buyer2` receives `404` on `buyer1`'s order
- [ ] `placeOrder` computes DB prices & shipping, decrements stock atomically, and clears DB cart
- [ ] `CANCELLED`, `REJECTED`, and `RETURNED` restore stock once; `DELIVERED` records `SALE`; `RETURNED` records `REFUND`
- [ ] Invalid transitions and expired returns (> 7 days) return `409`
- [ ] Reviews restricted to `DELIVERED` buyers, `409` on duplicate, rating & `numReviews` recalculated
- [ ] `.env.local` is ignored by Git (`git check-ignore .env.local`) and no secrets appear in client code or responses

---

## 11. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `MissingSecret` error from Auth.js | `AUTH_SECRET` missing or empty in `.env.local` (or Vercel) | Run `npx auth secret` or `openssl rand -base64 32` and set `AUTH_SECRET=` |
| `redirect_uri_mismatch` on Google login | Google Console Authorized Redirect URI doesn't match deployment URL | Add `http://localhost:3000/api/auth/callback/google` (and `https://<domain>/api/auth/callback/google` for prod) |
| `MongooseServerSelectionError` | Atlas IP whitelist missing, bad DNS, or paused Atlas cluster | Whitelist IP in Atlas **Network Access** and confirm cluster is active |
| `Transaction numbers are only allowed on a replica set member` | Running local standalone `mongod` without replica set | Use MongoDB Atlas or configure a single-node replica set locally |
| Hydration mismatch on cart badge | Client Zustand `localStorage` cart differs from SSR initial HTML | Gate cart badge count with a `mounted` `useEffect` flag in the client header component |
| Stale product/order data after mutation | Reading un-revalidated cached data or missing cache tags | Ensure frontend `unstable_cache` / `fetch` uses `"products"` and `` `product-${id}` `` tags, and keep admin queries dynamic (`no-store`) |
