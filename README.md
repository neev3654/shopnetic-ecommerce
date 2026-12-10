# Shopnetic — Full-Stack Next.js E-Commerce

Shopnetic is a full-stack e-commerce storefront and admin platform built on the Next.js App Router, MongoDB/Mongoose, Auth.js v5, and Zod.

---

## Features

### Customer / Storefront
- Browse, search, filter (category, sub-category, brand, price range), and sort (`price-asc`, `price-desc`, `newest`, `rating`) active products with server-side pagination.
- Product detail views with variant selection (price/stock overrides), related products, and verified-buyer reviews.
- Guest cart cached in `localStorage` with automatic server-side merge on sign-in and persistent DB cart while authenticated.
- Transactional Cash on Delivery (`COD`) checkout with server-computed shipping (`SHIPPING_FEE` / `FREE_SHIPPING_THRESHOLD`) and atomic product + variant stock reservation.
- Order history tracking, self-service cancellation (`PENDING` / `CONFIRMED`), and 7-day post-delivery return requests (`RETURN_REQUESTED`).
- Verified buyer reviews (`DELIVERED` orders only, one review per user per product) with automatic rating recalculation.

### Admin Panel
- Role-protected admin APIs and Server Actions (`ADMIN` role enforced server-side via `requireAdmin()`).
- Product CRUD with soft-delete protection (`isActive: false`) whenever a product appears in historical orders.
- Order lifecycle management (`PENDING -> CONFIRMED -> SHIPPED -> DELIVERED`, rejections, and return approvals/rejections) with immutable `statusHistory`.
- Real-time aggregation-based dashboard analytics (`no-store`): order counts by stage, net revenue ledger (`today`, `yesterday`, `thisWeek`, `lastWeek`, `thisMonth`, `allTime`, 7-day chart), low-stock alerts, top-selling products, customer directory with spend/order counts, and review moderation.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript, Server Actions, Route Handlers)
- **Styling**: Tailwind CSS v4
- **Database**: MongoDB Atlas + Mongoose (`mongoose`) with multi-document transactions
- **Authentication**: Auth.js v5 (`next-auth@beta`) — Credentials (`bcryptjs`) + optional Google OAuth, JWT sessions
- **Validation**: Zod v4 (shared client/server schemas in `src/lib/validations/`)
- **Client State**: Zustand *(frontend cart/wishlist — see State Management below)*

---

## Screenshots

> _TODO: Add storefront and admin dashboard screenshots here._

---

## State Management

> _TODO: Document the Zustand storefront cart and wishlist stores, hydration, and post-login sync hook integration here._

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm
- A **MongoDB Atlas** cluster (or a local MongoDB replica set — multi-document transactions are required for order placement, status transitions, and review rating updates)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string (including database name, e.g. `shopnetic`) |
| `AUTH_SECRET` | Yes | Random Auth.js v5 secret (`npx auth secret` or `openssl rand -base64 32`) |
| `AUTH_URL` | Yes | Base app URL (`http://localhost:3000` locally, production URL on Vercel) |
| `AUTH_TRUST_HOST` | Prod | Set to `true` when deployed behind Vercel / reverse proxies |
| `AUTH_GOOGLE_ID` | No | Google OAuth Client ID (Google provider auto-enables when set with secret) |
| `AUTH_GOOGLE_SECRET` | No | Google OAuth Client Secret |
| `SEED_ADMIN_NAME` | Seed | Display name for the seeded `ADMIN` account |
| `SEED_ADMIN_EMAIL` | Seed | Email for the seeded `ADMIN` account |
| `SEED_ADMIN_PASSWORD` | Seed | Password for the seeded `ADMIN` account |
| `SHIPPING_FEE` | No | Flat shipping fee when below threshold (defaults to `0` if unset) |
| `FREE_SHIPPING_THRESHOLD` | No | Subtotal threshold for free shipping (optional) |
| `APP_TIMEZONE` | No | IANA timezone for revenue date ranges and order numbers (default: `Asia/Kolkata`) |

### 3. Seed the Database

Populate the sample catalog from `src/data/products.json` and create/update the initial `ADMIN` user from `SEED_ADMIN_*`:

```bash
npm run seed
```

To clear all products before re-seeding (prompts for `"RESET"` confirmation, or pass `--confirm`):

```bash
npm run seed:reset
```

### 4. Run Locally & Verify

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run typecheck, linter, production build, and backend verification scripts:

```bash
npx tsc --noEmit
npm run lint
npm run build
npx tsx scripts/verify-foundations.ts
npx tsx scripts/verify-cart.ts
npx tsx scripts/verify-stats.ts
npx tsx scripts/verify-hardening.ts
```

---

## Admin Test Login

The initial admin user is provisioned idempotently by `npm run seed` using `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` from `.env.local` (never hardcoded or committed in source).

> _TODO: If deploying a public demo, add non-sensitive demo admin credentials here._

---

## Order Status Transitions

The single source of truth for order transitions lives in `src/lib/order-status.ts`:

| From | To | Allowed Role(s) | Reason Required | Stock Restored | Notes |
| --- | --- | --- | --- | --- | --- |
| `PENDING` | `CONFIRMED` | `ADMIN` | No | No | Order accepted for fulfillment |
| `PENDING` | `REJECTED` | `ADMIN` | Yes | Yes | Restores product & variant stock |
| `PENDING` | `CANCELLED` | `USER`, `ADMIN` | Yes | Yes | Restores product & variant stock |
| `CONFIRMED` | `SHIPPED` | `ADMIN` | No | No | Order dispatched |
| `CONFIRMED` | `REJECTED` | `ADMIN` | Yes | Yes | Restores product & variant stock |
| `CONFIRMED` | `CANCELLED` | `USER`, `ADMIN` | Yes | Yes | Restores product & variant stock |
| `SHIPPED` | `DELIVERED` | `ADMIN` | No | No | Sets `deliveredAt`; records `SALE` entry |
| `DELIVERED` | `RETURN_REQUESTED` | `USER` | Yes | No | Allowed only within 7 days of `deliveredAt` |
| `RETURN_REQUESTED` | `RETURNED` | `ADMIN` | Yes | Yes | Restores stock; records `REFUND` entry |
| `RETURN_REQUESTED` | `RETURN_REJECTED` | `ADMIN` | Yes | No | Customer keeps item; no refund entry |

**Terminal statuses** (no further transitions): `CANCELLED`, `REJECTED`, `RETURNED`, `RETURN_REJECTED`.

---

## Revenue Rules & Timezone

- **Ledger entries (`RevenueEntry`)**:
  - `SALE` (`+order.total`): created idempotently inside the transaction when an order transitions to `DELIVERED`.
  - `REFUND` (`-order.total`): created idempotently inside the transaction when an order transitions to `RETURNED`.
  - A unique compound index on `(order, type)` prevents duplicate ledger entries.
- **Net revenue**: Calculated via MongoDB `$sum` over `RevenueEntry.amount` within the target `createdAt` window (`SALES - REFUNDS`).
- **Date ranges (`src/lib/date-ranges.ts`)**: All presets use `APP_TIMEZONE` (default `Asia/Kolkata`):
  - `today`: Today `00:00:00.000` -> `now`
  - `yesterday`: Yesterday `00:00:00.000` -> `23:59:59.999`
  - `thisWeek`: Current week Monday `00:00:00.000` -> `now`
  - `lastWeek`: Previous Monday `00:00:00.000` -> Sunday `23:59:59.999`
  - `thisMonth`: 1st of current month `00:00:00.000` -> `now`
  - `last7Days`: `(today - 6 days) 00:00:00.000` -> `now`

---

## Cart Sync Architecture

- **Guest users**: Cart items live in browser `localStorage` via the Zustand store.
- **Authenticated users**: MongoDB (`Cart` collection) is the single source of truth; every add/update/remove persists via `saveCartAction` / `PUT /api/cart`.
- **Merge on login (`syncCartAction` / `PUT /api/cart?mode=merge`)**:
  - Runs once per authenticated session regardless of entry point (navbar login, checkout redirect, or OAuth callback).
  - Matching `(productId, variant)` quantities from guest and DB carts are summed and clamped to current DB stock.
  - New items are appended; missing, inactive, out-of-stock, or unrecognized-variant items are dropped.
  - Item prices are always resolved from current MongoDB `Product` documents (including variant price overrides), never trusted from client payloads.
- **Logout**: The client clears the local Zustand cart (`clearCart()`) before calling `logoutAction()`, while the user's saved `Cart` document remains in MongoDB for their next sign-in.

---

## API Endpoints Overview

- `GET/POST /api/auth/[...nextauth]` — Auth.js v5 handlers
- `GET/POST /api/products` — Public catalog listing / Admin product creation (`201`)
- `GET/PUT/PATCH/DELETE /api/products/[id]` — Public product detail / Admin update & delete (`204` hard delete, `200` soft delete)
- `GET /api/products/[id]/reviews` — Public paginated product reviews
- `GET/PUT /api/cart` — Authenticated user cart (`?mode=merge` supported on `PUT`)
- `GET /api/orders` & `GET /api/orders/[id]` — Authenticated order list/detail (user sees own; admin sees all)
- `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/reviews` — Admin-only `no-store` analytics & moderation endpoints

---

## Deployment Checklist (Vercel + MongoDB Atlas)

1. **MongoDB Atlas**:
   - Verify **Database Access** user has `readWrite` permissions on the `shopnetic` database.
   - Configure **Network Access** (for standard Vercel Serverless Functions with dynamic outbound IPs, allow `0.0.0.0/0` or configure Atlas VPC Peering / Private Endpoint on Enterprise plans).
2. **Vercel Project Settings -> Environment Variables**:
   - Set `MONGODB_URI`, `AUTH_SECRET` (generate a dedicated production secret), `AUTH_URL=https://<your-production-domain>`, `AUTH_TRUST_HOST=true`, `SHIPPING_FEE`, `FREE_SHIPPING_THRESHOLD`, and `APP_TIMEZONE=Asia/Kolkata`.
   - If using Google OAuth, also set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
3. **Google Cloud Console (when enabling Google OAuth)**:
   - Add `https://<your-production-domain>` to **Authorized JavaScript origins**.
   - Add `https://<your-production-domain>/api/auth/callback/google` to **Authorized redirect URIs**.
4. **Seed Production Database Safely**:
   - Never run `seed:reset` against production without verifying first.
   - Run `npm run seed` once against the production `MONGODB_URI` (or with `SEED_ADMIN_*` set to strong production credentials), then remove/rotate temporary seed credentials if desired.
