# The Little Closet (TLC01) — API Endpoint Documentation

| | |
|---|---|
| Version | 1.0 — 2026-12-21 |
| Verified against | `Backend/src` (routes, controllers, services, models, middlewares), `Backend/database/tlc01_schema.sql`, `Frontend/src/services/shopApi.js` |
| Rulebook | `docs/business-logic.md` (wins over code when they disagree) |
| Related | `TLC_API_Audit_Report.md` (gaps, risks, proposals) · `docs/roles-permissions.md` · `docs/bakong-api-notes.md` |

> **Scope.** This document lists only endpoints that **exist in the code today** (status **IMPLEMENTED**). Nothing here is invented. Ideas for new or changed endpoints are in `TLC_API_Audit_Report.md` §5 and are marked **PROPOSED**. No business rule is changed by this document.

---

## 0. Conventions

### 0.1 Base URL and format
- Local: `http://localhost:5000/api` (Vite proxies `/api` → `http://localhost:5000`). In production the same Express server also serves `Frontend/dist`.
- Request and response bodies are JSON (`Content-Type: application/json`), except the two upload endpoints (`multipart/form-data`) and the CSV export (`text/csv`).
- JSON body limit: **10 MB**.
- Field names are `snake_case`, except some catalog/reel fields that keep an older short shape (`en`, `km`, `cat`, `desc`, `pid`, `dur`…). This is documented per endpoint.

### 0.2 Architecture (how the code is organised)
This is a Node + Express 5 project, so there are no Java-style Repositories/DTOs/Entities. The equivalents are:

| Concept | TLC file(s) |
|---|---|
| Routes | `src/routes/*Routes.js` |
| Controllers (input checks = "DTO" validation) | `src/controllers/*Controller.js` (e.g. `readProduct`, `readReel`, `readDeliverer`, `readContent`) |
| Services (business rules) | `src/services/orderService.js`, `paymentService.js`, `bakongClient.js`, `orderTelegram.js`, `telegramLinkService.js` |
| Repositories (SQL) | `src/models/*Model.js` |
| Entities | `database/tlc01_schema.sql` (+ `config/schemaUpdates.js`) |
| Security | `middlewares/auth.js`, `middlewares/rateLimit.js`, `helmet` + `cors` in `app.js`, `middlewares/errorHandler.js` |

### 0.3 Authentication and roles
- Login returns a **JWT** (`expiresIn: 7d`, payload `{ id, role }`). Send it as `Authorization: Bearer <token>`.
- `readUser` (global) reads the token if present; a bad token is ignored (request continues as a guest).
- `requireAuth` → **401** `Please sign in first` when there is no valid token.
- `requireAdmin` → **401** when not signed in, **403** `Admins only` when `role ≠ ADMIN`.
- Guests use the cart with the header `X-Guest-Token: <32–64 hex chars>` (made by the browser).

| Label used below | Meaning |
|---|---|
| **Public** | No token needed |
| **Public / Guest token** | Signed-in user **or** `X-Guest-Token` header |
| **Customer** | Any signed-in user (`requireAuth`); data is always filtered to `req.user.id` |
| **Verified customer** | Signed in **and** `is_verified = true` (checked inside the service) |
| **Admin** | `requireAdmin` |

### 0.4 Rate limits (`middlewares/rateLimit.js`)
| Limiter | Applies to | Limit |
|---|---|---|
| `apiLimiter` | every `/api/*` request (except `GET /api/uploads/*`) | 600 requests / 5 min / IP |
| `authLimiter` | register, login, verify-email, resend-verification, forgot-password, check-reset-code, reset-password, `PUT /profile/password` | 20 requests / 15 min / IP |

Over the limit → **429** `{ "message": "Too many attempts. Please wait a few minutes and try again." }`.

### 0.5 Error format and common status codes
Every error is `{ "message": "..." }` (`errorHandler.js`). Database details are never sent.

| Code | When |
|---|---|
| 400 | Missing/invalid field, invalid JSON body, PostgreSQL `23502/23514/22P02/22003` ("Some data is missing or not valid") |
| 401 | No/invalid token on a protected route; wrong login |
| 403 | Not an admin; unverified user placing an order |
| 404 | Record not found; unknown route (`Route not found`) |
| 409 | Unique conflict (`23505`), still linked (`23503`), business rule conflict (wrong status, stock, "changed by someone else") |
| 413 | Body > 10 MB, photo > 5 MB, video > 50 MB |
| 429 | Rate limit |
| 500 | `Server error` (details only in the server terminal) |
| 503 | Telegram bot not configured (link endpoints) |

These common codes (401/403/429/500, and 400 for bad JSON) apply to every endpoint and are not repeated in each table.

### 0.6 Shared validation helpers (`utils/validate.js`)
- `requireFields` → 400 `"<field> is required"`.
- `toId` → whole number > 0, else 400 `"<name> must be a positive whole number"`.
- `isEmail` → simple email pattern, ≤ 255 chars.
- `isPhone` → Cambodian number `0xx…` or `+855…` (8–9 digits after prefix; spaces, dashes, dots ignored).
- `limit(value, max)` → trims and cuts text to the column size (never an error).

### 0.7 Shared response shapes
**User** (`userModel.SELECT_USER`):
```json
{ "id": 1, "name": "Dara", "email": "dara@example.com", "role": "CUSTOMER",
  "is_verified": true, "language": "en", "telegram_chat_id": null, "created_at": "2026-12-15T…" }
```
**Order** (`orderModel.SELECT_ORDER`, used by customer and admin endpoints):
```json
{ "id": 17, "order_no": "TLC000017", "user_id": 3, "customer_name": "Dara", "customer_email": "dara@example.com",
  "status": "PLACED", "payment_method": "COD", "payment_status": "PENDING", "payment_expires_at": null,
  "subtotal": 24.5, "shipping_fee": 1.5, "total": 26, "khr_rate": 4100,
  "recipient_name": "Dara", "phone": "012345678", "phone2": null,
  "district_id": 3, "district_name_en": "Chamkar Mon", "district_name_km": "ចំការមន",
  "sangkat": "Tonle Bassac", "street_detail": "St 310, #12", "address_note": null,
  "latitude": 11.55, "longitude": 104.92, "map_url": "https://www.google.com/maps?q=11.55,104.92",
  "deliverer_id": null, "deliverer_name": null, "deliverer_phone": null,
  "delivery_attempts": 0, "proof_photo_url": null, "created_at": "…",
  "items": [ { "id": 1, "variant_id": 9, "product_name": "Linen Top", "size": "M", "color": "Blush",
               "unit_price": 12.25, "quantity": 2, "product_id": 4, "sku": "LT-M-BLU" } ] }
```
Detail endpoints add `"logs": [ { "log_type": "ORDER|PAYMENT|DELIVERY", "from_value", "to_value", "note", "created_at", "changed_by_name" } ]`.

**Product** (`productModel.SELECT_PRODUCT`):
```json
{ "id": 4, "code": "linen-top", "name": "Linen Top", "name_km": "…", "cat": "tops", "price": 12.25,
  "desc": "…", "desc_km": "…", "images": ["/api/uploads/products/ab12….jpg"], "active": true,
  "variants": [ { "id": 9, "sku": "LT-M-BLU", "size": "M", "color": "Blush", "price": 14, "sale_price": 12.25, "stock": 5 } ] }
```
`price` = lowest `COALESCE(sale_price, price)` of the variants.

**Category**: `{ "id": "tops", "en": "Tops", "km": "អាវ", "order": 1, "active": true, "img": null }` (`id` is the **slug**).

**Cart view**: `{ "items": [ { "id", "quantity", "variant_id", "sku", "size", "color", "stock", "price", "original_price", "product_id", "name_en", "name_km", "image", "available" } ], "subtotal": 24.5 }` — `subtotal` counts only available, in-stock lines, capped at stock.

**Address**: `{ "id", "recipient_name", "phone", "phone2", "district_id", "district_name_en", "district_name_km", "sangkat", "street_detail", "note", "latitude", "longitude", "is_default" }`.

**Reel**: `{ "id", "pid", "product_code", "name", "name_km", "caption_en", "caption_km", "video", "cover", "dur", "order", "visible" }`.

**KHQR payment view** (`paymentService.paymentView`): `{ "order_no", "order_status", "payment_method", "payment_status", "amount", "currency": "USD", "expires_at", "seconds_left", "qr", "qr_image" (PNG data URL), "can_check", "check_again_in", "can_new_qr", "paid_at", "message", "mode": "mock|sit|live", "can_simulate" }`.

---

## 1. Endpoint index (all IMPLEMENTED — 86 API routes + static uploads)

Count by module: System 1 · Auth 8 · Profile 5 · Categories 5 · Products 5 · Reels 1 · Store 3 · Wishlist 3 · Addresses 5 · Cart 6 · Orders 5 · KHQR 4 · Admin 35 (= 86).

| # | Method | URL | Access | Module |
|---|---|---|---|---|
| H1 | GET | `/api/health` | Public | System |
| H2 | GET | `/api/uploads/*` | Public (static files) | System |
| A1 | POST | `/api/auth/register` | Public · authLimiter | Auth |
| A2 | POST | `/api/auth/login` | Public · authLimiter | Auth |
| A3 | POST | `/api/auth/verify-email` | Public · authLimiter | Auth |
| A4 | POST | `/api/auth/resend-verification` | Public · authLimiter | Auth |
| A5 | POST | `/api/auth/forgot-password` | Public · authLimiter | Auth |
| A6 | POST | `/api/auth/check-reset-code` | Public · authLimiter | Auth |
| A7 | POST | `/api/auth/reset-password` | Public · authLimiter | Auth |
| A8 | GET | `/api/auth/me` | Customer | Auth |
| P1 | GET | `/api/profile` | Customer | Profile |
| P2 | PUT | `/api/profile` | Customer | Profile |
| P3 | PUT | `/api/profile/password` | Customer · authLimiter | Profile |
| P4 | POST | `/api/profile/telegram` | Customer | Profile |
| P5 | DELETE | `/api/profile/telegram` | Customer | Profile |
| C1 | GET | `/api/categories` | Public (`?all=1` admin) | Catalog |
| C2 | GET | `/api/categories/:id` | Public | Catalog |
| C3 | POST | `/api/categories` | Admin | Catalog |
| C4 | PUT | `/api/categories/:id` | Admin | Catalog |
| C5 | DELETE | `/api/categories/:id` | Admin | Catalog |
| PR1 | GET | `/api/products` | Public (`?all=1` admin) | Catalog |
| PR2 | GET | `/api/products/:id` | Public (admin sees hidden) | Catalog |
| PR3 | POST | `/api/products` | Admin | Catalog |
| PR4 | PUT | `/api/products/:id` | Admin | Catalog |
| PR5 | DELETE | `/api/products/:id` | Admin | Catalog |
| R1 | GET | `/api/reels` | Public | Reels |
| S1 | GET | `/api/store/settings` | Public | Store info |
| S2 | GET | `/api/store/districts` | Public | Store info |
| S3 | GET | `/api/store/contents` | Public | Store info |
| W1 | GET | `/api/wishlist` | Customer | Wishlist |
| W2 | POST | `/api/wishlist/:productId` | Customer | Wishlist |
| W3 | DELETE | `/api/wishlist/:productId` | Customer | Wishlist |
| AD1 | GET | `/api/addresses` | Customer | Addresses |
| AD2 | POST | `/api/addresses` | Customer | Addresses |
| AD3 | PUT | `/api/addresses/:id` | Customer | Addresses |
| AD4 | PUT | `/api/addresses/:id/default` | Customer | Addresses |
| AD5 | DELETE | `/api/addresses/:id` | Customer | Addresses |
| CT1 | GET | `/api/cart` | Public / Guest token | Cart |
| CT2 | POST | `/api/cart` | Public / Guest token | Cart |
| CT3 | PUT | `/api/cart/:itemId` | Public / Guest token | Cart |
| CT4 | DELETE | `/api/cart/:itemId` | Public / Guest token | Cart |
| CT5 | DELETE | `/api/cart` | Public / Guest token | Cart |
| CT6 | POST | `/api/cart/merge` | Customer | Cart |
| O1 | POST | `/api/orders` | Verified customer | Orders |
| O2 | GET | `/api/orders` | Customer | Orders |
| O3 | GET | `/api/orders/:orderNo` | Customer (own) | Orders |
| O4 | POST | `/api/orders/:orderNo/cancel` | Customer (own) | Orders |
| O5 | PUT | `/api/orders/:orderNo/address` | Customer (own) | Orders |
| K1 | GET | `/api/orders/:orderNo/payment` | Customer (own) | KHQR payment |
| K2 | POST | `/api/orders/:orderNo/payment/check` | Customer (own) | KHQR payment |
| K3 | POST | `/api/orders/:orderNo/payment/new-qr` | Customer (own) | KHQR payment |
| K4 | POST | `/api/orders/:orderNo/payment/simulate` | Customer (own) · dev only | KHQR payment |
| X1 | POST | `/api/admin/uploads` | Admin | Admin · uploads |
| X2 | POST | `/api/admin/uploads/video` | Admin | Admin · uploads |
| X3 | GET | `/api/admin/dashboard` | Admin | Admin · reports |
| X4 | GET | `/api/admin/reports` | Admin | Admin · reports |
| X5 | GET | `/api/admin/reports/orders.csv` | Admin | Admin · reports |
| X6 | GET | `/api/admin/orders` | Admin | Admin · orders |
| X7 | GET | `/api/admin/orders/:orderNo` | Admin | Admin · orders |
| X8 | PUT | `/api/admin/orders/:orderNo/status` | Admin | Admin · orders |
| X9 | PUT | `/api/admin/orders/:orderNo/deliverer` | Admin | Admin · orders |
| X10 | POST | `/api/admin/orders/:orderNo/delivery-failed` | Admin | Admin · orders |
| X11 | PUT | `/api/admin/orders/:orderNo/proof` | Admin | Admin · orders |
| X12 | POST | `/api/admin/orders/:orderNo/payment/confirm` | Admin | Admin · payments |
| X13 | POST | `/api/admin/orders/:orderNo/payment/refund` | Admin | Admin · payments |
| X14 | GET | `/api/admin/payments/bakong` | Admin | Admin · payments |
| X15 | GET | `/api/admin/deliverers` | Admin | Admin · deliverers |
| X16 | POST | `/api/admin/deliverers` | Admin | Admin · deliverers |
| X17 | PUT | `/api/admin/deliverers/:id` | Admin | Admin · deliverers |
| X18 | DELETE | `/api/admin/deliverers/:id` | Admin | Admin · deliverers |
| X19 | POST | `/api/admin/deliverers/:id/telegram` | Admin | Admin · deliverers |
| X20 | DELETE | `/api/admin/deliverers/:id/telegram` | Admin | Admin · deliverers |
| X21 | GET | `/api/admin/users` | Admin | Admin · users |
| X22 | PUT | `/api/admin/users/:id/role` | Admin | Admin · users |
| X23 | PUT | `/api/admin/settings` | Admin | Admin · settings |
| X24 | GET | `/api/admin/districts` | Admin | Admin · settings |
| X25 | PUT | `/api/admin/districts/:id` | Admin | Admin · settings |
| X26 | GET | `/api/admin/contents` | Admin | Admin · contents |
| X27 | POST | `/api/admin/contents` | Admin | Admin · contents |
| X28 | PUT | `/api/admin/contents/:id` | Admin | Admin · contents |
| X29 | DELETE | `/api/admin/contents/:id` | Admin | Admin · contents |
| X30 | PUT | `/api/admin/variants/:id/stock` | Admin | Admin · stock |
| X31 | GET | `/api/admin/reels` | Admin | Admin · reels |
| X32 | POST | `/api/admin/reels` | Admin | Admin · reels |
| X33 | PUT | `/api/admin/reels/order` | Admin | Admin · reels |
| X34 | PUT | `/api/admin/reels/:id` | Admin | Admin · reels |
| X35 | DELETE | `/api/admin/reels/:id` | Admin | Admin · reels |

Not HTTP endpoints (no route exists, by design): Telegram bot actions (admin card buttons, deliverer reports, `/start` linking, phone sharing) run over Telegram long polling in `orderTelegram.js` / `telegramLinkService.js`; the KHQR payment worker runs inside the server every 5 s.

---

## 2. System

### H1 · GET `/api/health` — IMPLEMENTED
- **Purpose:** check that the server and database are up.
- **Auth:** Public.
- **Response 200:** `{ "status": "ok", "database": "tlc01", "tables": 17 }`
- **Errors:** 500 when the database is down.

### H2 · GET `/api/uploads/products/<file>` and `/api/uploads/reels/<file>` — IMPLEMENTED (static)
- **Purpose:** serve uploaded product photos and reel videos.
- **Auth:** Public, read only. `Cache-Control` 7 days, `Cross-Origin-Resource-Policy: cross-origin`, dot-files denied, no directory index. Not counted by `apiLimiter`.
- **Errors:** 404 `Route not found` for missing files.

---

## 3. Auth (`authRoutes.js` → `authController.js`)

Password rule for all endpoints: **6–72 characters**. Codes are 6 digits; only a SHA-256 hash is stored and compared with `timingSafeEqual`. Without `MAIL_USER/MAIL_PASS`, codes are printed in the server console (dev).

### A1 · POST `/api/auth/register` — IMPLEMENTED
- **Purpose:** create a CUSTOMER account and email a verification code.
- **Auth:** Public · authLimiter.
- **Body:** `{ "name": "Dara", "email": "dara@example.com", "password": "secret1" }`
- **Validation:** all three required; `name` cut to 120; email lower-cased, valid format; password 6–72.
- **Response 201:** `{ "token": "<jwt>", "user": User, "message": "We sent a 6-digit code to your email" }` (user is **not verified** yet).
- **Errors:** 400 missing/invalid field · 409 `An account with this email already exists`.

### A2 · POST `/api/auth/login` — IMPLEMENTED
- **Body:** `{ "email", "password" }` (both required).
- **Response 200:** `{ "token": "<jwt>", "user": User }`
- **Errors:** 400 missing field · 401 `Email or password is incorrect` (same message for unknown email and wrong password).
- **Note:** unverified users can log in; they are blocked only at order time (O1).

### A3 · POST `/api/auth/verify-email` — IMPLEMENTED
- **Body:** `{ "email", "code" }` (required).
- **Response 200:** `{ "message": "Email verified", "user": User }`, or `{ "message": "Email already verified", "user" }`.
- **Errors:** 400 `The code is not correct`.

### A4 · POST `/api/auth/resend-verification` — IMPLEMENTED
- **Body:** `{ "email" }`
- **Response 200 (always):** `{ "message": "If the account exists and is not verified, a new code was sent" }` (does not reveal whether the email exists).

### A5 · POST `/api/auth/forgot-password` — IMPLEMENTED
- **Body:** `{ "email" }`
- **Behaviour:** if the account exists, saves a reset code valid **10 minutes** and emails it.
- **Response 200 (always):** `{ "message": "If the email has an account, a reset code was sent" }`.

### A6 · POST `/api/auth/check-reset-code` — IMPLEMENTED
- **Body:** `{ "email", "code" }` (required).
- **Response 200:** `{ "message": "Code is correct" }` · **400** `The code is not correct or has expired`.

### A7 · POST `/api/auth/reset-password` — IMPLEMENTED
- **Body:** `{ "email", "code", "password" }` (required; password 6–72).
- **Response 200:** `{ "message": "Password changed. You can sign in now." }` (reset code is cleared).
- **Errors:** 400 wrong/expired code or bad password.

### A8 · GET `/api/auth/me` — IMPLEMENTED
- **Purpose:** restore the session on page reload.
- **Auth:** Customer.
- **Response 200:** User · **404** `User not found` (account deleted while token still valid).

---

## 4. Profile (`profileRoutes.js` — all routes `requireAuth`)

### P1 · GET `/api/profile` — IMPLEMENTED
- **Response 200:** User (same as A8).

### P2 · PUT `/api/profile` — IMPLEMENTED
- **Body (all optional):** `{ "name": "New name", "language": "en" | "km" }`
- **Validation:** `name` not empty (cut to 120); `language` ∈ `en`, `km`. Fields not sent are kept (COALESCE).
- **Response 200:** User · **400** `name cannot be empty` / `language must be en or km`.
- **Not editable here:** email, role, verification (by design).

### P3 · PUT `/api/profile/password` — IMPLEMENTED
- **Auth:** Customer · authLimiter.
- **Body:** `{ "current_password", "new_password" }` (required; new 6–72).
- **Response 200:** `{ "message": "Password changed" }` · **400** `Current password is not correct` or bad new password.

### P4 · POST `/api/profile/telegram` — IMPLEMENTED
- **Purpose:** get a one-time link that connects this account to the shop bot (for order notifications; for admins also the card buttons).
- **Response 200:** `{ "url": "https://t.me/<bot>?start=<code>", "expires_in_minutes": 15 }`
- **Errors:** 503 `Telegram bot is not set up on the server`.

### P5 · DELETE `/api/profile/telegram` — IMPLEMENTED
- **Response 200:** `{ "message": "Telegram disconnected" }` (sets `telegram_chat_id = NULL`).

---

## 5. Catalog

### C1 · GET `/api/categories` — IMPLEMENTED
- **Auth:** Public. Admin + `?all=1` → hidden categories too; everyone else gets only `active = true`.
- **Response 200:** `Category[]` ordered by `sort_order`.

### C2 · GET `/api/categories/:id` — IMPLEMENTED
- `:id` = slug (`tops`). **Response 200:** Category · **404** `Category not found`.
- Note: returns hidden categories too (see audit).

### C3 · POST `/api/categories` — IMPLEMENTED
- **Auth:** Admin.
- **Body:** `{ "id": "dresses", "en": "Dresses", "km": "រ៉ូប", "order": 4, "active": true, "img": "https://…" }`
- **Validation:** `id`, `en`, `km` required; `id` matches `^[a-z0-9-]{1,100}$`; names cut to 80; `order` default 1; `active` default true.
- **Response 201:** Category · **400** missing/bad id · **409** `Category id already exists` or duplicate name (unique).

### C4 · PUT `/api/categories/:id` — IMPLEMENTED
- **Auth:** Admin. **Body (optional):** `en`, `km`, `order`, `active` (boolean), `img` (≤ 2000).
- **Rule:** `active: false` hides the category **and** its products (product queries join `c.is_active`).
- **Response 200:** Category · **404** · **400** `en and km cannot be empty`.

### C5 · DELETE `/api/categories/:id` — IMPLEMENTED
- **Auth:** Admin.
- **Rule:** refused while the category still has products (business rule §4).
- **Response 200:** `{ "message": "Category deleted" }` · **404** · **409** `This category still has products. Delete them first.`

### PR1 · GET `/api/products` — IMPLEMENTED
- **Auth:** Public. Admin + `?all=1` → hidden products and products of hidden categories.
- **Query (all optional):** `cat` (slug) · `size` (only variants with stock > 0) · `color` (case-insensitive) · `min`, `max` (on lowest price) · `q` (name EN/KM, ILIKE).
- **Response 200:** `Product[]` ordered by id. No pagination.

### PR2 · GET `/api/products/:id` — IMPLEMENTED
- `:id` = number (`toId`). Non-admins only see active products in active categories.
- **Response 200:** Product · **400** bad id · **404** `Product not found`.

### PR3 · POST `/api/products` — IMPLEMENTED
- **Auth:** Admin.
- **Body:**
```json
{ "code": "linen-top", "name": "Linen Top", "name_km": "…", "cat": "tops", "price": 14,
  "desc": "…", "desc_km": "…", "images": ["/api/uploads/products/….jpg"],
  "variants": [ { "sku": "LT-M-BLU", "size": "M", "color": "Blush", "price": 14, "sale_price": 12.25, "stock": 5 } ] }
```
- **Validation:** `code`, `name`, `cat`, `price` required · `code` `^[a-z0-9-]{1,220}$` · `0 < price < 100000` · `images` ≤ 12, each `http(s)://…`, `/path` or `data:image/…` · `variants` 1–100 items, each needs `sku`, `size`, `color`; `stock` integer ≥ 0 · `cat` must exist · DB checks: `sale_price < price`, unique SKU, unique (product, size, color).
- A variant without `price` gets the product `price`. `name_km` defaults to `name`.
- **Response 201:** Product · **400** · **409** duplicate slug/SKU (`SKU … is already used by another product`).
- Not supported by the API: `size_guide`, `is_featured`, variant `is_active` (columns exist in the schema — see audit).

### PR4 · PUT `/api/products/:id` — IMPLEMENTED
- **Auth:** Admin. Same fields as PR3, all optional, plus `active` (boolean).
- **Behaviour:** if `variants` is sent, the list **replaces** the variants (matched by SKU; SKUs not in the list are deleted). If only `price` is sent, every variant gets that price.
- **Response 200:** Product · **404** · **400** · **409**.

### PR5 · DELETE `/api/products/:id` — IMPLEMENTED
- **Auth:** Admin. Hard delete (variants, wishlist rows, reels cascade; `order_items.variant_id` becomes NULL, copied name/price stay).
- **Response 200:** `{ "message": "Product deleted" }` · **404**.

---

## 6. Reels

### R1 · GET `/api/reels` — IMPLEMENTED
- **Auth:** Public. Visible reels whose product is active, ordered by `sort_order`.
- **Response 200:** `Reel[]`.

(Admin reel endpoints: X31–X35.)

---

## 7. Store info (`storeRoutes.js`)

### S1 · GET `/api/store/settings` — IMPLEMENTED
- **Auth:** Public.
- **Response 200:**
```json
{ "id": 1, "free_shipping_min_usd": 50, "usd_to_khr_rate": 4100, "low_stock_threshold": 3,
  "telegram_url": "…", "messenger_url": "…", "phone": "…", "instagram_url": "…", "facebook_url": "…",
  "tiktok_url": "…", "youtube_url": "…", "x_url": "…", "pp_fee_usd": 1.5, "pay_timeout_min": 15,
  "pay_methods": "cod,khqr", "khqr_ready": true, "khqr_mode": "mock" }
```
- `pay_methods` is filtered to `cod`/`khqr` only (an old `aba` value is dropped).
- **Errors:** 404 `Settings not found`.

### S2 · GET `/api/store/districts` — IMPLEMENTED
- **Response 200:** active Phnom Penh khans `[ { "id", "name_en", "name_km", "delivery_fee_usd" } ]`.

### S3 · GET `/api/store/contents?type=BANNER|POLICY` — IMPLEMENTED
- **Response 200:** active contents `[ { "id", "type", "title_en", "title_km", "body_en", "body_km", "image_url", "sort_order" } ]` · **400** `type must be BANNER or POLICY`.

---

## 8. Wishlist (`requireAuth`)

### W1 · GET `/api/wishlist` — IMPLEMENTED
- **Response 200:** `[ { "id", "slug", "name_en", "name_km", "image", "price" } ]`.

### W2 · POST `/api/wishlist/:productId` — IMPLEMENTED
- Adding twice is not an error (`ON CONFLICT DO NOTHING`).
- **Response 201:** the wishlist product · **404** `Product not found` · **400** non-numeric id (DB `22P02`).

### W3 · DELETE `/api/wishlist/:productId` — IMPLEMENTED
- **Response 200:** `{ "message": "Product removed from wishlist" }` · **404** `Product not in wishlist`.

---

## 9. Addresses (`requireAuth`; every query filters by `user_id`)

### AD1 · GET `/api/addresses` — IMPLEMENTED
- **Response 200:** `Address[]`, default first.

### AD2 · POST `/api/addresses` — IMPLEMENTED
- **Body:**
```json
{ "recipient_name": "Dara", "phone": "012345678", "phone2": null, "district_id": 3,
  "sangkat": "Tonle Bassac", "street_detail": "St 310, #12", "note": "Near the pagoda",
  "latitude": 11.55, "longitude": 104.92, "is_default": false }
```
- **Validation:** required `recipient_name, phone, district_id, sangkat, street_detail, latitude, longitude` (map pin required) · latitude −90…90, longitude −180…180 · `district_id` must be an active district. The first address becomes default automatically.
- **Response 201:** Address · **400**.
- Note: phone format and the "inside Phnom Penh" pin box are **not** checked here; they are checked at order time (O1/O5). See audit.

### AD3 · PUT `/api/addresses/:id` — IMPLEMENTED
- **Body:** any AD2 field (optional). Same coordinate/district checks.
- **Response 200:** Address · **404** `Address not found` (also for another user's address) · **400**.

### AD4 · PUT `/api/addresses/:id/default` — IMPLEMENTED
- Makes this the only default address. **Response 200:** Address · **404**.

### AD5 · DELETE `/api/addresses/:id` — IMPLEMENTED
- **Response 200:** `{ "message": "Address deleted" }` · **404**.

---

## 10. Cart (`cartRoutes.js`)

Owner = signed-in user, otherwise the guest identified by `X-Guest-Token` (32–64 lowercase hex). Without either → **400** `Sign in, or send an X-Guest-Token header (32-64 hex characters)`.

### CT1 · GET `/api/cart` — IMPLEMENTED
- **Response 200:** Cart view (live price, stock and `available` for each line).

### CT2 · POST `/api/cart` — IMPLEMENTED
- **Body:** `{ "variant_id": 9, "quantity": 2 }` or `{ "sku": "LT-M-BLU", "quantity": 2 }` (`quantity` 1–99, default 1).
- **Rule:** same variant → quantities are added, **never above stock** (business rule §3).
- **Response 201:** Cart view + `"note"` (e.g. `Only 3 left in stock, so the quantity was limited`, else `null`).
- **Errors:** 400 missing variant / bad quantity · 404 `Item not found` / `This item is not for sale` · 409 `This item is out of stock`.

### CT3 · PUT `/api/cart/:itemId` — IMPLEMENTED
- **Body:** `{ "quantity": 3 }` (1–99).
- **Response 200:** Cart view · **404** `Cart item not found` · **409** `Only N left in stock`.

### CT4 · DELETE `/api/cart/:itemId` — IMPLEMENTED
- **Response 200:** Cart view · **404**.

### CT5 · DELETE `/api/cart` — IMPLEMENTED
- Empties the cart. **Response 200:** empty Cart view.

### CT6 · POST `/api/cart/merge` — IMPLEMENTED
- **Auth:** Customer.
- **Purpose:** after login, move the guest cart into the user's cart (business rule §3 step 3); stock is re-checked per line.
- **Body:** `{ "guest_token": "<hex>" }`
- **Response 200:** Cart view + `"notes": ["Linen Top: Only 2 left in stock, …"]`. The guest cart is cleared.
- **Errors:** 400 `guest_token is not valid`.

---

## 11. Orders — customer (`orderRoutes.js`, all `requireAuth`)

### O1 · POST `/api/orders` — IMPLEMENTED
- **Purpose:** checkout (business rule §5).
- **Auth:** Verified customer (403 `Please verify your email before ordering`).
- **Body:**
```json
{ "idempotency_key": "a1b2c3d4e5f6", "payment_method": "COD",
  "address_id": 5,
  "items": [ { "variant_id": 9, "quantity": 2 } ] }
```
  - Address: **either** `address_id` (a saved address of this user) **or** `address: { recipient_name, phone, phone2?, district_id, sangkat, street_detail, note?, latitude, longitude }`.
  - Items: `items` list (`variant_id` or `sku` + `quantity`). If `items` is missing/empty, the user's **server cart** is used.
- **Validation and rules:**
  - `payment_method`: `COD` (default) or `KHQR`. `ABA`/`ABA_PAYWAY` → 400 `ABA PayWay is not available yet`. KHQR only when `settings.pay_methods` has `khqr` **and** Bakong `.env` is ready, else 400.
  - `idempotency_key`: 8–64 chars `[A-Za-z0-9_-]`. Same user + same key → returns the first order with **200** (no duplicate). Key used by another user → 409.
  - Address: all required fields, Cambodian `phone`/`phone2`, pin inside the Phnom Penh box (lat 11.35–11.8, lng 104.7–105.1), active district.
  - Items: 1–50 lines, quantity 1–99, same variant summed; variants locked `FOR UPDATE`; each must be for sale and have enough stock.
  - Totals: price = `COALESCE(sale_price, price)`; shipping = district fee, or 0 when `subtotal ≥ free_shipping_min_usd`; `khr_rate` copied.
  - Stock is **reserved (subtracted)** in the same transaction; cart lines for those variants are removed.
  - COD → `PLACED` + payment `PENDING`; Telegram card to admin group + customer notice.
  - KHQR → `PENDING_PAYMENT` + payment row with QR, expires after `pay_timeout_min` (15). Admin card is posted only after payment.
  - `order_logs` rows are written.
- **Response 201:** Order (new) · **200:** Order (idempotent repeat).
- **Errors:** 400 (fields, address, items, method) · 403 unverified · 404 `Address not found` · 409 `An item in your cart is no longer for sale` / `<name> (<size>, <color>) has only N left` / key used.

### O2 · GET `/api/orders` — IMPLEMENTED
- **Response 200:** `Order[]` of the signed-in user, newest first (no pagination).

### O3 · GET `/api/orders/:orderNo` — IMPLEMENTED
- **Response 200:** Order + `logs` · **404** `Order not found` (also for another user's order).

### O4 · POST `/api/orders/:orderNo/cancel` — IMPLEMENTED
- **Rule:** only while `PLACED` or `CONFIRMED` (before PACKING). Stock returns; Telegram card and customer notified; if the order was paid online, admins get a "please refund" message.
- **Body (optional):** `{ "reason": "Changed my mind" }` (≤ 500).
- **Response 200:** Order · **404** · **409** `This order can no longer be cancelled` / changed meanwhile.

### O5 · PUT `/api/orders/:orderNo/address` — IMPLEMENTED
- **Rule:** only while `PLACED`/`CONFIRMED` **and** `payment_status ≠ PAID` (approved rule 2026-12-21, re-checked on the locked row). Shipping fee follows the new district (free-shipping rule applied again). Logged as `DELIVERY`.
- **Body:** same address input as O1 (`address_id` or `address`).
- **Response 200:** Order · **404** · **400** address errors · **409** `The address can no longer be changed` / `The address of a paid order can no longer be changed. Please contact the shop.`

---

## 12. KHQR payment — customer (only for `payment_method = KHQR`; else 400 `This order is not paid with KHQR`)

### K1 · GET `/api/orders/:orderNo/payment` — IMPLEMENTED
- Reads the database only (no Bakong call), so the pay screen may poll it.
- **Response 200:** KHQR payment view (QR image only while `PENDING_PAYMENT` and payment `PENDING`) · **404**.

### K2 · POST `/api/orders/:orderNo/payment/check` — IMPLEMENTED
- "I have paid" button: asks Bakong now, **at most once per 20 s per order** (counts toward 100 calls/day).
- Bakong SUCCESS is accepted only if receiver = `BAKONG_ACCOUNT_ID`, currency USD and amount matches; then payment `PAID`, order `PLACED`. Otherwise payment `FAILED`.
- **Response 200:** KHQR payment view.

### K3 · POST `/api/orders/:orderNo/payment/new-qr` — IMPLEMENTED
- After a `FAILED` payment, before the time ends (end time does not move).
- **Response 200:** KHQR payment view · **409** `This order is not waiting for payment` / `The payment time has ended`.

### K4 · POST `/api/orders/:orderNo/payment/simulate` — IMPLEMENTED (development only)
- Only when `BAKONG_MODE=mock` **and** `NODE_ENV ≠ production`; otherwise **404** `Route not found`.
- **Body:** `{ "result": "paid" | "wrong_amount" | "expire" }`
- **Response 200:** KHQR payment view · **400** bad result · **409** not waiting for payment.

System (no endpoint): orders still `PENDING_PAYMENT` after `payment_expires_at` → one last Bakong check, then `CANCELLED` + payment `EXPIRED` + stock returned (worker every 5 s).

---

## 13. Admin (`adminRoutes.js` — every route `requireAdmin`)

### 13.1 Uploads
**X1 · POST `/api/admin/uploads`** — IMPLEMENTED
- `multipart/form-data`, field **`images`**, 1–12 files, ≤ 5 MB each, real type checked from file bytes (JPG, PNG, WEBP, GIF). Random file names.
- **Response 201:** `{ "urls": ["/api/uploads/products/<hex>.jpg"] }` · **400** no file / wrong type / wrong field · **413** too large.

**X2 · POST `/api/admin/uploads/video`** — IMPLEMENTED
- Field **`video`**, one file ≤ 50 MB, MP4 or WebM (checked from bytes).
- **Response 201:** `{ "url": "/api/uploads/reels/<hex>.mp4" }` · **400** · **413**.

### 13.2 Dashboard and reports
**X3 · GET `/api/admin/dashboard`** — IMPLEMENTED
- **Response 200:** `{ "orders_by_status": { "PLACED": 3, … }, "orders_today", "revenue_today", "revenue_month", "customers", "low_stock": [ { "variant_id", "sku", "size", "color", "stock", "product_id", "name_en" } ] }`. Revenue = sum of `total` of `DELIVERED` orders, grouped by order `created_at`. Low stock = active variants with `stock ≤ low_stock_threshold`.

**X4 · GET `/api/admin/reports?from=YYYY-MM-DD&to=YYYY-MM-DD`** — IMPLEMENTED
- Default range: last 30 days (bad dates fall back to the default).
- **Response 200:** `{ "from", "to", "revenue_by_day": [ { "day", "orders", "revenue" } ], "revenue_by_month": [ { "month", "orders", "revenue" } ], "best_sellers": [ { "product_name", "quantity", "sales" } ], "low_stock": [ … ] }`

**X5 · GET `/api/admin/reports/orders.csv?from=&to=`** — IMPLEMENTED
- **Response 200:** `text/csv` (UTF-8 BOM, attachment `orders-<from>-to-<to>.csv`), columns `order_no, created, status, payment_method, payment_status, recipient_name, phone, district, subtotal, shipping_fee, total`. Cells starting with `= + - @` are prefixed with `'` (CSV-injection safe).

### 13.3 Orders
**X6 · GET `/api/admin/orders?status=&q=&page=&limit=`** — IMPLEMENTED
- `status` ∈ order statuses (case-insensitive) · `q` searches order no., recipient name, phone · `page` ≥ 1 · `limit` 1–200 (default 50).
- **Response 200:** `Order[]` (no total count) · **400** `Unknown status`.

**X7 · GET `/api/admin/orders/:orderNo`** — IMPLEMENTED
- **Response 200:** Order + `logs` · **404**.

**X8 · PUT `/api/admin/orders/:orderNo/status`** — IMPLEMENTED
- **Body:** `{ "status": "CONFIRMED", "note": "Called the customer" }` (`status` required; note ≤ 500).
- **Allowed steps (code `NEXT`):** `PLACED → CONFIRMED | CANCELLED` · `CONFIRMED → PACKING | CANCELLED` · `PACKING → SHIPPED` (needs a deliverer) · `SHIPPED → DELIVERED`. `SHIPPED → CANCELLED` only through X10. System-only steps (`PENDING_PAYMENT → …`) are never allowed here.
- **Effects:** CANCELLED → stock returned. DELIVERED + COD → `payment_status = PAID`, `cod_collected = total`. Optimistic check (`WHERE status = <old>`) → 409 if someone changed it first. Log + Telegram card update + customer notice; on SHIPPED the deliverer gets the job on Telegram.
- **Response 200:** `{ "order": Order }`; on SHIPPED also `"delivery_message"` and `"telegram_share_url"`.
- **Errors:** 400 missing status · 404 · 409 `Cannot change X to Y. Allowed: …` / `Choose a deliverer before shipping` / changed meanwhile.

**X9 · PUT `/api/admin/orders/:orderNo/deliverer`** — IMPLEMENTED
- **Body:** `{ "deliverer_id": 2 }` (required, active deliverer).
- **Rule:** only while `PLACED`, `CONFIRMED` or `PACKING`. Logged as `DELIVERY`.
- **Response 200:** Order · **400** `Deliverer not found or not active` · **404** · **409**.

**X10 · POST `/api/admin/orders/:orderNo/delivery-failed`** — IMPLEMENTED
- **Body (optional):** `{ "note": "Customer not home" }`
- **Rule (business §8):** only `SHIPPED`. Attempt 1 → stays SHIPPED (customer told "we will try again tomorrow"). Attempt 2 → `CANCELLED` + stock returned. Clears a pending deliverer report.
- **Response 200:** Order · **404** · **409**.

**X11 · PUT `/api/admin/orders/:orderNo/proof`** — IMPLEMENTED
- **Body:** `{ "proof_photo_url": "https://…" }` — must be an `http(s)` link ≤ 2000.
- **Rule:** only `SHIPPED` or `DELIVERED`.
- **Response 200:** Order · **400** · **404** · **409**.

### 13.4 Payments
**X12 · POST `/api/admin/orders/:orderNo/payment/confirm`** — IMPLEMENTED
- **Purpose:** KHQR money seen in the bank app when Bakong could not be asked (e.g. daily limit).
- **Body:** `{ "bank_ref": "abc123…", "note": "…" }` (`bank_ref` ≥ 6 chars, unique).
- **Rule:** KHQR orders only; not already PAID; order `PENDING_PAYMENT` (→ `PLACED`) or `CANCELLED` (stays cancelled, payment PAID = late payment). `confirmed_by` = admin.
- **Response 200:** Order · **400** · **404** · **409** `already paid` / `cannot be confirmed now` / duplicate bank_ref.

**X13 · POST `/api/admin/orders/:orderNo/payment/refund`** — IMPLEMENTED
- **Body (optional):** `{ "note": "Refunded via ABA" }`
- **Rule:** only `CANCELLED` orders with `payment_status = PAID` → payment and order `REFUNDED` (money is sent back by hand; business §6).
- **Response 200:** Order · **404** · **409**.

**X14 · GET `/api/admin/payments/bakong`** — IMPLEMENTED
- **Response 200:** `{ "mode", "ready", "missing": [], "account_id", "calls_today", "daily_limit", "poll_seconds" }`.

### 13.5 Deliverers
**X15 · GET `/api/admin/deliverers`** — list. **X16 · POST** — create: `{ "full_name", "phone", "telegram"?, "is_active"? }` (`full_name`, `phone` required; Cambodian phone; phone unique → 409) → **201**.
**X17 · PUT `/api/admin/deliverers/:id`** — same fields, optional → 200 · 404.
**X18 · DELETE `/api/admin/deliverers/:id`** — deletes, or if the deliverer has orders, sets `is_active = false` → 200 `{ message }` · 404.
**X19 · POST `/api/admin/deliverers/:id/telegram`** — one-time bot link `{ "url", "expires_in_minutes": 15 }` · 404 · 503.
**X20 · DELETE `/api/admin/deliverers/:id/telegram`** — unlinks → 200 deliverer · 404.
All IMPLEMENTED.

### 13.6 Users
**X21 · GET `/api/admin/users?q=&role=`** — IMPLEMENTED. `role` ∈ CUSTOMER/ADMIN (400 otherwise); `q` searches name/email. **200** `User[]` (no pagination).
**X22 · PUT `/api/admin/users/:id/role`** — IMPLEMENTED. Body `{ "role": "ADMIN" | "CUSTOMER" }`. **409** `You cannot remove your own admin role` · **409** `The shop needs at least one admin` · **404** · **400**. **200** User.

### 13.7 Settings, districts, contents, stock
**X23 · PUT `/api/admin/settings`** — IMPLEMENTED. All optional:

| Field | Rule |
|---|---|
| `free_shipping_min_usd` | 0–100000 |
| `usd_to_khr_rate` | 1000–10000 |
| `low_stock_threshold` | 0–1000 |
| `telegram_url`, `messenger_url`, `instagram_url`, `facebook_url`, `tiktok_url`, `youtube_url`, `x_url` | `http(s)` link or `''` |
| `phone` | Cambodian phone or `''` |
| `pp_fee_usd` | 0–100 |
| `pay_timeout_min` | 1–120 |
| `pay_methods` | `"cod,khqr"` subset, at least one; `aba` → 400 `ABA PayWay is not available yet` |

**200** same shape as S1 · **400**.

**X24 · GET `/api/admin/districts`** — all districts incl. inactive. **X25 · PUT `/api/admin/districts/:id`** — `{ "delivery_fee_usd": 0–100, "is_active": boolean }` → 200 district · 404. IMPLEMENTED.

**X26 · GET `/api/admin/contents`** (all, incl. inactive) · **X27 · POST** `{ "type": "BANNER"|"POLICY", "title_en", "title_km", "body_en", "body_km", "image_url" (http(s)), "sort_order", "is_active" }` → 201 · **X28 · PUT `/:id`** (optional fields) → 200 · 404 · **X29 · DELETE `/:id`** → 200 · 404. All IMPLEMENTED.

**X30 · PUT `/api/admin/variants/:id/stock`** — IMPLEMENTED. Body `{ "stock": 0–100000 }` (integer). **200** `{ "id", "sku", "stock" }` · **400** · **404** `Variant not found`.

### 13.8 Reels (admin)
**X31 · GET `/api/admin/reels`** — all reels incl. hidden.
**X32 · POST `/api/admin/reels`** — `{ "pid", "name", "name_km"?, "caption_en"?, "caption_km"?, "video"?, "cover"?, "dur"? (1–599, default 15), "order"? (≥ 0), "visible"? }` · `pid`, `name` required, product must exist · `video`/`cover` = http(s) link or `/api/uploads/...` path → **201**.
**X33 · PUT `/api/admin/reels/order`** — `{ "ids": [3, 1, 2] }` (1–500 ids, no repeats) → 200 `Reel[]`.
**X34 · PUT `/api/admin/reels/:id`** — optional fields; `''` clears video/cover; replaced uploaded files are deleted from disk → 200 · 404.
**X35 · DELETE `/api/admin/reels/:id`** — deletes the reel and its uploaded files (a shared cover is kept) → 200 · 404.
All IMPLEMENTED.

---

## 14. Role × endpoint summary

| Module | Guest | Customer (unverified) | Customer (verified) | Admin |
|---|---|---|---|---|
| Health, uploads, catalog GET, reels GET, store info | ✅ | ✅ | ✅ | ✅ (+ `?all=1`) |
| Auth A1–A7 | ✅ | ✅ | ✅ | ✅ |
| `/auth/me`, profile, wishlist, addresses | ❌ 401 | ✅ own | ✅ own | ✅ own |
| Cart | ✅ guest token | ✅ own | ✅ own | ✅ own |
| `POST /orders` | ❌ 401 | ❌ 403 | ✅ | ✅ (as a customer) |
| Other `/orders/*` | ❌ 401 | ✅ own | ✅ own | ✅ own |
| Catalog writes, `/admin/*` | ❌ 401 | ❌ 403 | ❌ 403 | ✅ |
| Deliverer | No API access (Telegram only) |||| 
