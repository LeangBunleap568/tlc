# The Little Closet (TLC01) — API Audit Report

| | |
|---|---|
| Date | 2026-12-21 |
| Scope | Every route in `Backend/src/routes`, the controllers, services and models behind them, `middlewares/`, `app.js`, `database/tlc01_schema.sql`, and the API calls in `Frontend/src/services/shopApi.js` + `context/` |
| Rulebook | `docs/business-logic.md` (approved rules of 2026-12-21 included) |
| Companion | `TLC_API_Documentation.md` (full endpoint reference) |
| Changes made | **None.** Read-only review. No code, schema or business rule was changed. |

Labels used: **IMPLEMENTED** = exists in code today · **PROPOSED** = idea only, needs the owner's approval before any work · Severity: 🔴 High · 🟠 Medium · 🟡 Low · ⚪ Info.

---

## 1. Summary

- **86 API routes are implemented** (System 1, Auth 8, Profile 5, Categories 5, Products 5, Reels 1, Store 3, Wishlist 3, Addresses 5, Cart 6, Orders 5, KHQR 4, Admin 35), plus static `/api/uploads/*`.
- The backend follows the rulebook closely: order status steps, stock reservation and return, idempotent checkout, Phnom Penh-only pins, KHQR-only online payment, the 15-minute expiry, the 2-attempt delivery rule and the "no address change after PAID" rule are all enforced server-side and protected against double clicks (`WHERE status = <old>` checks).
- Security basics are in place (helmet + CSP, CORS allowlist, rate limits, bcrypt, hashed codes, no DB details in errors, upload type checked from file bytes, CSV-injection guard, mock payments blocked in production).
- Main problems:
  1. 🔴 **Admin rights live in the JWT for 7 days** — a demoted or deleted admin keeps admin access until the token expires (§4 S1).
  2. 🟠 **COD payment status changes are not written as a payment record / PAYMENT log**, and the timing differs from the rulebook wording (§3 B1).
  3. 🟠 **The frontend uses 49 of the 86 routes.** Cart, addresses, profile, Telegram link, order detail, change address, dashboard/reports, payment confirm/refund, contents and user roles are not wired; the checkout sends a wrong `sangkat`/`street_detail` (§6).
  4. 🟡 A few business-rule fields have no API: size guide, featured products, variant on/off, standalone admin order notes (§3, §5).

---

## 2. Endpoint inventory by module (all IMPLEMENTED)

| Module | Endpoints | Frontend uses it? |
|---|---|---|
| System | `GET /health`, static `/uploads/*` | uploads ✅ (images/videos) |
| Auth | register, login, verify-email, resend-verification, forgot-password, check-reset-code, reset-password, me | ✅ all 8 |
| Profile | `GET/PUT /profile`, `PUT /profile/password`, `POST/DELETE /profile/telegram` | ❌ none |
| Categories | `GET /`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | ✅ list, create, update, delete · ❌ `GET /:id` |
| Products | `GET /`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | ✅ list, create, update, delete · ❌ `GET /:id` |
| Reels | `GET /reels` + admin X31–X35 | ✅ all |
| Store | settings, districts, contents | ✅ settings, districts · ❌ contents |
| Wishlist | `GET`, `POST /:productId`, `DELETE /:productId` | ✅ all |
| Addresses | `GET`, `POST`, `PUT /:id`, `PUT /:id/default`, `DELETE /:id` | ❌ none (demo data) |
| Cart | `GET`, `POST`, `PUT /:itemId`, `DELETE /:itemId`, `DELETE /`, `POST /merge` | ❌ none (cart is kept in the browser) |
| Orders | `POST`, `GET`, `GET /:orderNo`, `POST /:orderNo/cancel`, `PUT /:orderNo/address` | ✅ create, list, cancel · ❌ detail, change address |
| KHQR | `GET /payment`, `POST /payment/check`, `/new-qr`, `/simulate` | ✅ all |
| Admin · uploads | `POST /uploads`, `/uploads/video` | ✅ both |
| Admin · reports | dashboard, reports, orders.csv | ❌ none |
| Admin · orders | list, detail, status, deliverer, delivery-failed, proof | ✅ list, status, deliverer, delivery-failed · ❌ detail, proof |
| Admin · payments | confirm, refund, bakong status | ❌ none |
| Admin · deliverers | list, create, update, delete, telegram link/unlink | ✅ all |
| Admin · users | list, set role | ✅ list · ❌ set role |
| Admin · settings | `PUT /settings`, `GET/PUT /districts` | ✅ settings, `PUT /districts/:id` · ❌ `GET /admin/districts` |
| Admin · contents | list, create, update, delete | ❌ none (banners/policies kept in localStorage) |
| Admin · stock | `PUT /variants/:id/stock` | ❌ (stock is saved through `PUT /products/:id`) |

Totals: **49 of 86** routes are called by the frontend.

---

## 3. Business-logic compliance

Checked each rule in `business-logic.md` against the code. ✅ = matches. Items B1–B9 are differences; **none were changed**.

| Rule (business-logic.md) | Code | Result |
|---|---|---|
| §3 Unverified users cannot order | `orderService.createOrder` → 403 | ✅ |
| §3 Same variant adds up, never above stock | `cartController.addToOwner` | ✅ |
| §3 Guest cart merges on login, re-checks stock | `POST /cart/merge` | ✅ backend · ❌ not called by frontend (B8) |
| §3 Customer sees/edits only own orders and addresses | every query filters `user_id` | ✅ |
| §4 Category with products cannot be deleted; hiding hides products | C5 409; product queries join `c.is_active` | ✅ (reels and `GET /categories/:id` ignore hiding — S5) |
| §4 Size guide, Featured (§9) | columns `size_guide`, `is_featured` exist, **no API field** | ⚠️ B6 |
| §5 Total = items (sale price) + district fee; free above minimum; USD + KHR rate copied | `createOrder` | ✅ |
| §5 Order reserves stock; not enough → no order; no duplicates; prices frozen | transaction, `FOR UPDATE`, idempotency key, copied rows | ✅ |
| §5 Address: required fields + confirmed map pin | backend ✅ · frontend sends placeholder values | ⚠️ B5 |
| §6 Checkout offers only KHQR and COD; ABA refused | O1, X23, S1 | ✅ |
| §6 Mock payments dev-only | `canSimulate()` | ✅ |
| §6 Paid only when bank confirms; amount must match | `mismatch()` checks receiver, currency, amount | ✅ |
| §6 15 min → CANCELLED + stock back | worker `expireDue` | ✅ |
| §6 Late payment does not reopen order; admin told | `applySuccess` "late" | ✅ |
| §6 Refund by hand, recorded REFUNDED | X13 | ✅ |
| §6 **Every payment status change logged (who, when)** | KHQR ✅ · **COD → PAID is not logged** | ⚠️ B1 |
| §6 COD becomes PAID "when admin receives money from deliverer" | set automatically on DELIVERED (`plan.md` decision) | ⚠️ B1 |
| §7 Only Admin changes status (system exceptions) | `NEXT` table; customer only cancel/address | ✅ |
| §7 Every change logged + customer told on Telegram | `addLog` + `notifyCustomer` | ✅ |
| §7 Before PACKING: customer may cancel / change address | O4, O5 | ✅ |
| §7 KHQR PAID → no address change (approved 2026-12-21) | O5, re-checked on locked row | ✅ |
| §7 CANCELLED → stock back; if paid → admin refunds | stock ✅ · admin reminder only when **customer** cancels | ⚠️ B2 |
| §8 Deliverer gets only needed info | `deliveryMessage` | ✅ |
| §8 SHIPPED → DELIVERED after deliverer report | X8 allows DELIVERED without a report | ⚠️ B3 (known gap) |
| §8 1st failure stays SHIPPED, 2nd → CANCELLED; attempts counted | X10 | ✅ |
| §7 COD no answer 2 days → CANCELLED | manual admin action only (no timer) | ⚪ B4 |
| §9 Admin can "add notes" to orders | notes only together with a status change or failed delivery | ⚠️ B7 |
| §9 Settings never hard-coded | X23, X25 | ✅ |
| §9 Reports: revenue day/month, best sellers, low stock, CSV | X3–X5 | ✅ backend · ❌ no admin page |

**B1 · COD payment (🟠).** On `SHIPPED → DELIVERED` for COD, `orders.payment_status` becomes `PAID` and `cod_collected = total`, but no `payments` row is created and no `PAYMENT` log row is written (who/when). The rulebook says COD is PAID when the admin receives the cash from the deliverer and that every payment status change is logged. `docs/plan.md` records the decision "COD at DELIVERED → PAID", so the timing may be intended; the missing log is still a rule gap. → Question Q1.

**B2 · Refund reminder (🟡).** When the customer cancels a paid order, admins get a "please refund" Telegram message. When an **admin** cancels a paid KHQR order (X8 from PLACED/CONFIRMED) or the **2nd delivery failure** cancels it (X10), no reminder is sent. X13 still works, so the money can be refunded; it is only easy to forget. → Q2.

**B3 · DELIVERED without report (🟡).** Already listed in project docs as optional.

**B4 · COD 2-day rule (⚪).** Done by the admin through X8 (`CANCELLED` with a note). No automatic timer — consistent with "Admin ទូរស័ព្ទបញ្ជាក់".

**B5 · Checkout address (🟠).** `placeOrderRequest` sends `sangkat = <district name>` and `street_detail = note || "See map pin"`. The backend's required-field check passes, but the real sangkat and village/street/house number are never collected. Already listed as a known UI gap.

**B6 · Size guide / Featured (🟡).** Business §4 and §9 require them; the frontend uses demo `SIZE_GUIDE` data. The schema has the columns but PR3/PR4 do not read or return them. Variant `is_active` also has no API (variants can only be deleted).

**B7 · Admin notes (🟡).** No way to add a note to an order without changing its status.

**B8 · Cart merge (🟡).** Backend implements the rule; the frontend keeps the cart in the browser and sends items at checkout, so the "re-check at login" step only happens at checkout.

**B9 · Docs (⚪).** `business-logic.md` still lists "verify by email, phone or Telegram?" as open, while `plan.md` records email as decided. Not a code problem.

---

## 4. Security review

### 4.1 What is already good ✅
- `helmet` with a strict CSP (`frameAncestors 'none'`, `objectSrc 'none'`); CORS limited to `CLIENT_URL`.
- Rate limits: 600 / 5 min on all API, 20 / 15 min on auth and password change.
- bcrypt (10 rounds); password 6–72 chars (bcrypt's 72-byte limit respected).
- Verification/reset codes: random 6 digits, stored as SHA-256, compared with `timingSafeEqual`; reset code expires in 10 min; forgot/resend answers do not reveal whether an email exists; login gives one message for both failures.
- `JWT_SECRET ≥ 32` and a real `ADMIN_PASSWORD` are enforced when `NODE_ENV=production`.
- All SQL is parameterised; errors never leak table/column names.
- Ownership is enforced in SQL (`user_id = $x`), so another user's order/address returns 404.
- Uploads: type detected from magic bytes, random names, size limits, admin only; served read-only without directory listing.
- Stock race conditions handled with `FOR UPDATE` and conditional updates; idempotency key prevents double orders.
- KHQR: receiver/currency/amount verified; one bank hash pays one QR (`bank_ref` unique); simulate disabled in production; Bakong daily limit protected.
- Last-admin and self-demotion protection on X22.
- CSV export guards against formula injection.

### 4.2 Findings

| ID | Sev. | Finding | Where | Suggested direction (not applied) |
|---|---|---|---|---|
| S1 | 🔴 | `requireAdmin` trusts the `role` stored in the JWT. Tokens last 7 days and cannot be revoked, so a user demoted by X22 (or deleted) keeps admin API access until the token expires. | `middlewares/auth.js`, `utils/jwt.js` | Re-read `role` (and existence) from `users` in `requireAdmin` (one small query), or add a token version column. Needs approval (Q6). |
| S2 | 🟠 | JWT kept in `localStorage` for 7 days; logout only deletes it in the browser. Any XSS would expose it. CSP lowers the risk. | `Frontend/src/services/apiClient.js` | Shorter expiry and/or server-side revocation; keep CSP strict. |
| S3 | 🟠 | Code brute force: only per-IP limits (20 / 15 min). No per-account attempt counter for `verify-email`, `check-reset-code`, `reset-password`. The verify code never expires. With many IPs a 6-digit code is guessable in the 10-minute window. | `authController.js`, `rateLimit.js` | Count wrong attempts per account and void the code after ~5 (the UI already has `OTP_MAX_TRIES = 5`); give the verify code an expiry. |
| S4 | 🟡 | `PUT /profile/password` and `reset-password` do not invalidate existing tokens. | auth | Linked to S1/S2 fix. |
| S5 | 🟡 | Hidden data visible: `GET /categories/:id` returns hidden categories; `POST /wishlist/:id` accepts hidden products and `GET /wishlist` returns them; public reels check product but not category visibility. | category, wishlist, reel models | Apply the same `is_active` filters as products. |
| S6 | 🟡 | `GET /api/health` is public and shows the database name and table count. | `app.js` | Return only `{status}` publicly. |
| S7 | 🟡 | JSON body limit is 10 MB for **every** route (needed only for `data:image` product photos). `images` may still contain `data:` URLs stored in the DB. | `app.js`, `readProduct` | Now that uploads exist, a smaller limit and http(s)/upload paths only could be considered. |
| S8 | 🟡 | `POST /addresses` and `PUT /addresses/:id` do not check the phone format or the Phnom Penh pin box (checked only at order time), so a saved address can fail at checkout. | `addressController.js` | Reuse the `readAddress` checks from `orderService`. |
| S9 | 🟡 | `proof_photo_url` (X11) and content `image_url` (X27/X28) accept only `http(s)` links, but the upload endpoint returns `/api/uploads/...` paths, so admins must host photos elsewhere. | `orderService.setProof`, `readContent` | Also accept `/api/uploads/...` (same rule as reels). |
| S10 | ⚪ | `GET /store/settings` exposes `khqr_mode` (`mock`/`sit`/`live`). Harmless but reveals setup. | `storeModel.getSettings` | Optional. |
| S11 | ⚪ | Rate limits count the proxy's IP unless `TRUST_PROXY` is set in production. | `app.js` | Add to the go-live checklist. |
| S12 | ⚪ | `Backend/.env` exists in the working folder (not opened in this review). Verified: `.gitignore` line 3 ignores it. | repo | Keep it that way; revoke any secret ever pasted in a chat. |

---

## 5. Missing, duplicate, incomplete and proposed endpoints

### 5.1 Duplicates / overlaps (IMPLEMENTED)
| Endpoints | Verdict |
|---|---|
| `GET /api/auth/me` and `GET /api/profile` | **True duplicate** (same handler result). Harmless; frontend uses `/auth/me`. Keep both or retire one later. |
| Stock via `PUT /api/products/:id` (variants list) and `PUT /api/admin/variants/:id/stock` | Overlap. Note that PR4 **replaces** the variant list, so a stale product form can overwrite stock changed by an order in between. |
| `GET /store/districts` vs `GET /admin/districts`; `GET /store/contents` vs `GET /admin/contents`; `GET /reels` vs `GET /admin/reels` | Intentional (public = active only, admin = all). Not duplicates. |
| Customer cancel (O4) vs admin `status=CANCELLED` (X8) | Intentional (different roles and rules). |

### 5.2 Incomplete (IMPLEMENTED but missing parts)
| Endpoint | Missing |
|---|---|
| PR3/PR4 products | `size_guide`, `is_featured`, variant `is_active` (columns exist) — B6 |
| X6 admin orders, X21 users, O2 my orders, PR1 products | No total count / pagination info (X6 has page+limit only) |
| X8 status change | No refund reminder on admin-cancel of a paid order — B2 |
| X8 DELIVERED (COD) | No payment row / PAYMENT log — B1 |
| X11 proof, X27/X28 contents | Cannot use own uploaded files — S9 |
| AD2/AD3 addresses | Phone + Phnom Penh pin checks — S8 |

### 5.3 PROPOSED (not built — each needs the owner's "ok")
Only items backed by the rulebook are listed. Nothing here changes a business rule unless the owner decides so.

| ID | Proposal | Based on | Type |
|---|---|---|---|
| PROP-1 | Add `size_guide`, `is_featured` (product) and `is_active` (variant) to the body/response of **existing** `POST/PUT /api/products` — no new route | §4 size guide, §9 Featured | Extend existing |
| PROP-2 | `POST /api/admin/orders/:orderNo/notes` `{ note }` → writes an `order_logs` row (no status change) | §9 "កត់ចំណាំ", roles-permissions "Add order notes" | New route |
| PROP-3 | COD cash: either **(a)** keep PAID at DELIVERED but write a `payments` row + `PAYMENT` log with the admin as `confirmed_by`, or **(b)** new `POST /api/admin/orders/:orderNo/payment/cod-collected` `{ amount, currency: USD|KHR, note }` used when the deliverer hands over the money | §6 table, §8 step 6 | **Business decision needed (Q1)** |
| PROP-4 | Refund reminder to the admin group when a paid order is cancelled by an admin or by the 2nd failed delivery (service change, no new route) | §7 "បើបានបង់រួច Admin សងប្រាក់វិញ" | Behaviour (Q2) |
| PROP-5 | `X-Total-Count` header (or `{ items, total }`) on admin lists | Admin usability | Optional |

Intentionally **not** proposed (would invent rules): reviews, coupons, returns, staff role, province delivery, delivery time, user blocking, admin-created accounts, admin ordering for a customer. The last three are open questions in `docs/roles-permissions.md` §5.

---

## 6. Frontend integration check

### 6.1 Wired correctly ✅
Catalog load (`?all=1` for admin), product/category CRUD, photo/video upload, reels, auth (all 8), wishlist, store settings + districts, checkout `POST /orders` (COD + KHQR with idempotency key), my orders list + cancel, KHQR pay screen (payment/check/new-qr/simulate), admin orders list/status/deliverer/delivery-failed, deliverers (all), users list, settings, district fee.

### 6.2 Not wired (backend ready, UI uses demo data or nothing)
| Feature | API ready | UI today |
|---|---|---|
| Server cart + guest token + merge on login | CT1–CT6 | Cart in browser state; sent as `items` at checkout |
| Saved addresses | AD1–AD5 | Demo `addresses` from `data/users.js` |
| Profile name/language, change password | P1–P3 | Demo `profile` |
| "Connect Telegram" button | P4–P5 | Missing (known gap) |
| Order detail with history, change address | O3, O5 | List only; history built from status |
| Dashboard, reports, CSV | X3–X5 | Not shown (known gap) |
| Admin order detail, proof photo | X7, X11 | Not used |
| KHQR confirm / refund, Bakong status | X12–X14 | Not shown (known gap) |
| Change user role | X22 | Not used; Users page shows `phone: ''` and `status: 'active'` placeholders |
| Banners / policies | S3, X26–X29 | Kept in `localStorage` (`CONTENT_KEY`) |
| Status change note | X8 `note` | Frontend sends `status` only |

### 6.3 Frontend items outside the MVP scope
`components/admin/ReviewModeration.jsx`, `modals/ReviewModal.jsx`, `services/reviewService.js`, `data/reviews.js` and the statuses `RETURN_REQUESTED`/`REFUNDED` in `services/orderService.js` (demo) relate to reviews and returns, which are out of scope (§11). No backend exists for them — correct per the rulebook; the UI should not suggest them in live mode.

---

## 7. Documentation inconsistencies found
| Doc | Says | Code |
|---|---|---|
| `docs/project-context.md` | `Backend/postman/` with 10 collections; "12 Postman collections, ~60 requests" | No `postman/` folder in the repo; 86 routes exist |
| `docs/project-context.md`, `chatgpt-context-prompt.md` | tests in `Backend/tests/p1-rules.test.js` | File is `Backend/dev/tests/p1-rules.test.js` (28 tests); `checkBakongToken.js` is in `Backend/dev/scripts/` |
| `docs/business-logic.md` | open question on verification channel | `plan.md` + code: email (codes printed to console when mail is not set) |
| `docs/roles-permissions.md` | "Last admin protection — recommended: yes" (open) | Already implemented in X22 |

---

## 8. Questions for the owner (please answer before any change)
1. **Q1 — COD payment:** keep "PAID automatically at DELIVERED" (plan.md) and only add the missing payment log (PROP-3a), or follow the rulebook wording "PAID when the admin receives the cash" with a separate step (PROP-3b)?
2. **Q2 — Refund reminder:** should admins also get the "please refund" Telegram message when an admin cancels a paid order or the 2nd delivery fails (PROP-4)?
3. **Q3 — Order notes:** approve a note-only endpoint (PROP-2)?
4. **Q4 — Size guide / Featured / variant on-off:** in the MVP API now (PROP-1), or later?
5. **Q5 — roles-permissions open questions:** disable customer accounts? admins create admin accounts directly? admin orders for a customer?
6. **Q6 — S1:** may `requireAdmin` check the role in the database on every admin request (recommended fix for the 🔴 finding)?
