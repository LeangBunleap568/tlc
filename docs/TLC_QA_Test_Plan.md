# TLC01 — QA Test Plan, Test Matrix & Release Gate
កាលបរិច្ឆេទ៖ 2026-12-21 · មូលដ្ឋាន៖ កូដ `Desktop/TLC/Backend` ថ្ងៃនេះ, `business-logic.md`, `TLC_API_Audit_Report.md`, `TLC_QA_Test_Report.md`
ស្ថានភាព៖ ✅ Pass (បាន run) · ❌ Fail/Bug បានបញ្ជាក់ · ⏳ មិនទាន់ run · N/A គ្មាន spec/endpoint

---

## 0. Assumptions (ត្រូវម្ចាស់បញ្ជាក់មុនសន្និដ្ឋាន)
| # | Assumption | ហេតុផល / ផលប៉ះពាល់ |
|---|---|---|
| A1 | **Coupons/Discounts មិនស្ថិតក្នុង MVP** | គ្មាន table, endpoint ឬច្បាប់ក្នុង business-logic។ Audit ចាត់ទុកជា "would invent rules"។ Test ទាំងអស់ = N/A រហូតមាន spec។ |
| A2 | **Reviews មិនស្ថិតក្នុង MVP** (§11) | Frontend មាន `ReviewModeration.jsx`, `reviewService.js` (demo) តែគ្មាន backend → ត្រូវលាក់ពី UI live (ករណី test UI-RV-1)។ |
| A3 | **គ្មាន role "Staff"** | Enum `user_role` = `CUSTOMER`, `ADMIN` ប៉ុណ្ណោះ។ Admin ទាំងអស់មានសិទ្ធិពេញ។ |
| A4 | **CSRF មិនអនុវត្ត** ចំពោះ API | Auth ប្រើ `Authorization: Bearer` (localStorage) មិនមែន cookie។ បើប្តូរទៅ cookie ពេលក្រោយ ត្រូវបន្ថែម SameSite/CSRF token។ ផ្ទុយទៅវិញ XSS = ហានិភ័យធំជាង (token អាចត្រូវលួច)។ |
| A5 | **Cart មិនកក់ស្តុក** | ស្តុកត្រូវកាត់តែពេលបង្កើត Order (§5)។ Cart cap តាមស្តុកពេល add ប៉ុណ្ណោះ។ |
| A6 | **Banners/Policies** ក្នុង Frontend នៅ localStorage | API `/admin/contents` មាន តែ UI មិនប្រើ → ការកែ banner មិនទៅដល់ភ្ញៀវផ្សេង។ ត្រូវការ confirm ថាជា bug ឬ scope ក្រោយ។ |
| A7 | COD = PAID នៅ DELIVERED (`plan.md`) | ផ្ទុយពាក្យ business-logic "ពេល Admin ទទួលលុយពីអ្នកដឹក" (Q1)។ |
| A8 | ដឹកតែភ្នំពេញ, ម្ជុលក្នុង box 11.35–11.8 / 104.7–105.1 | Box ចតុកោណ គ្របខេត្តជុំវិញខ្លះ (កណ្តាល) — តើទទួលយកបានទេ? |

---

## 0.1 PO decisions (locked 2026-12-21)
| ID | Decision | Action | Priority |
|---|---|---|---|
| OS-11 | Admin **cannot** cancel PENDING_PAYMENT; only the 15-min timeout does (roles-permissions: System only). An issued KHQR cannot be revoked at Bakong. | Better admin message ("auto-cancels at HH:MM") | P3 |
| Reviews | **Hide** demo Reviews/Returns UI in live (API) mode | ✅ Done 2026-12-21 (E2E A1–A3) | P1 pre-launch |
| Banner/Policy | **Wire to existing `/store/contents` + `/admin/contents` before launch**; drop localStorage | ✅ Done 2026-12-21 (E2E B1–B12) | P1 pre-launch |
| Slides / ways / site copy | **Option (b)**: hidden in live mode, built-in defaults shipped | ✅ Done · move to DB = post-launch backlog | Backlog |
| Returns policy text | "Exchange policy" EN/KM: wrong/damaged → free exchange, 2-day window, out-of-stock → contact customer; shipping text without delivery-time/province claims | ✅ Approved by owner 2026-12-21 (seeded once per slug) | P1 |
| Coupons | **Out of scope for MVP** — all CP-* = N/A | — | — |
| Admin role | Single `ADMIN`, full rights = final. Order audit = `order_logs` (exists). Stock/price audit log = backlog | Backlog | P2 |
| CSRF | **N/A confirmed**: no cookie use anywhere (backend or frontend); Bearer header only | If cookies are ever added: SameSite=Strict + CSRF token | — |
| Token in localStorage | Accepted for launch (strict CSP) | Backlog: shorter token + refresh, revoke on password change (S4) | P2 |
| AU-04 | **Not a bug** (verified). Hardened anyway | ✅ Done 2026-12-21 | P3 |
| CO-07 | Must fix | ✅ Done 2026-12-21 | P1 |
| PR-11 | Backend paging now (opt-in); frontend paging when catalog > ~300 | ✅ Backend done 2026-12-21 | P2 |

## 1. Test Matrix តាម Module
P = Positive · N = Negative · E = Edge

### 1.1 Auth
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| AU-01 | P | — | Register name/email/pw 6+ | 201, token, `is_verified=false`, code ផ្ញើ | ✅ |
| AU-02 | N | Email មានរួច | Register ម្តងទៀត | 409 | ✅ |
| AU-03 | N | — | Email ខុស / pw <6 / pw >72 | 400 | ✅ (<6) · ⏳ >72 |
| AU-04 | E | — | Email `A@X.com` vs `a@x.com` | ត្រូវជាគណនីតែមួយ | ✅ មិនមែន bug (lookup ប្រើ `lower(email)` រួចហើយ) · បន្ថែម `normalizeEmail` + unique index `lower(email)` (M1–M3) |
| AU-05 | N | — | Login pw ខុស / email មិនមាន | 401 សារដូចគ្នា | ✅ |
| AU-06 | N | — | SQLi `' OR 1=1 --` ក្នុង email | 401 មិនមែន 500 | ✅ |
| AU-07 | N | Unverified | verify ដោយកូដខុស ×30 (IP ផ្សេង) | ចាក់សោក្រោយ 5 ដង | ❌ S3 — មិនចាក់សោ, កូដ verify គ្មាន expiry |
| AU-08 | P | forgot-password | check-reset-code → reset | 200, login pw ថ្មីបាន | ✅ |
| AU-09 | E | Reset code > 10 នាទី | check-reset-code | 400 | ✅ |
| AU-10 | N | Token មុន reset | ហៅ `/auth/me` | 401 | ❌ S4 — 200 |
| AU-11 | E | Reset code ប្រើរួច | reset-password ម្តងទៀតដោយកូដដដែល | 400 (one-time) | ⏳ ត្រូវពិនិត្យថា reset_token ត្រូវបានលុប |
| AU-12 | N | IP តែមួយ | Login ×21 / 15 នាទី | 429 | ✅ |
| AU-13 | E | Deploy ក្រោយ proxy | មិនកំណត់ `TRUST_PROXY` | អ្នកទាំងអស់ចែក limit តែមួយ → DoS login | ⏳ go-live checklist (S11) |

### 1.2 RBAC / IDOR
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| RB-01 | N | Guest | GET `/admin/*` | 401 | ✅ |
| RB-02 | N | Customer token | GET `/admin/*`, POST `/products`, DELETE `/categories/:slug` | 403 | ✅ |
| RB-03 | N | Token ក្លែង (secret ខុស, role ADMIN) | `/admin/dashboard` | 401 | ✅ |
| RB-04 | N | Admin B ត្រូវ demote ជា CUSTOMER | B ប្រើ token ចាស់ហៅ `/admin/users` | 403 | ❌ **S1 — 200 (7 ថ្ងៃ)** |
| RB-05 | N | Admin B ត្រូវលុបពី DB | token ចាស់ → `/admin/dashboard` | 401 | ❌ **S1 — 200** |
| RB-06 | N | Customer A, B | B: GET/cancel/address/payment លើ order A | 404 | ✅ |
| RB-07 | N | A មានអាសយដ្ឋាន | B: PUT/DELETE `/addresses/:idA` | 404 | ✅ |
| RB-08 | N | A order KHQR | B: `/payment/simulate` លើ order A | 404 | ✅ |
| RB-09 | E | Order no ជាលំដាប់ (TLC000001…) | Enumerate order_no ដោយ token customer | 404 ទាំងអស់ | ✅ (ការពារដោយ user_id) · Risk: លេខ order ទាយបាន ប្រសិនបើ endpoint ណាមួយភ្លេច filter |
| RB-10 | N | Admin ចុងក្រោយ | Demote ខ្លួនឯង | 4xx | ✅ |
| RB-11 | N | Cart guest token G1 | ប្រើ token G1 របស់អ្នកដទៃ (ទាយ) | — | Risk: guest token = secret តែមួយ; ត្រូវតែ random ≥128 bit (ពិនិត្យ regex `GUEST_TOKEN`) ⏳ |

### 1.3 Product / Variant (Size, Color, SKU, Stock)
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| PR-01 | P | Admin | Create product + 2 variants | 201 | ✅ |
| PR-02 | N | Admin | price 0, code មាន space, variant គ្មាន sku | 400 | ✅ |
| PR-03 | N | SKU មានរួច | Create variant SKU ដដែល | 409 (unique) មិនមែន 500 | ⏳ |
| PR-04 | N | Admin | stock -1 / 1.5 | 400 | ⏳ (code ពិនិត្យ) |
| PR-05 | E | Admin A បើក form (stock 18), order កាត់ស្តុកជា 15 | A save form ចាស់ | ស្តុក = 15 (ឬ 409 conflict) | ❌ **K3 — ស្តុកត្រូវសរសេរជាន់ → oversell** |
| PR-06 | P | Category លាក់ | GET `/products` | ផលិតផលក្នុង category នោះបាត់ | ✅ |
| PR-07 | N | Category លាក់ | GET `/categories/:slug` | 404 | ❌ S5 — 200 |
| PR-08 | E | Category មានផលិតផល | DELETE | 409 | ✅ |
| PR-09 | E | Filter `?size=S` | ផលិតផល S stock=0 | មិនបង្ហាញ | ⏳ (query ពិនិត្យ `stock>0`) |
| PR-10 | E | `?q=%` ឬ `?q=_` | Search | មិនគួរត្រឡប់ទាំងអស់ | Risk P3: `%`/`_` មិន escape ក្នុង ILIKE |
| PR-11 | E | 2,000 products | GET `/products` | < 500ms, មាន pagination | Risk P2: **គ្មាន pagination**; subquery MIN ×3 ក្នុងមួយ row |
| PR-12 | N | — | images មាន `javascript:` URL | 400 | ✅ (regex) · `data:image` 10MB ក្នុង DB (S7) |

### 1.4 Cart & Merge
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| CT-01 | P | Guest token | Add variant qty 2 | 201 | ✅ |
| CT-02 | E | Stock 5, cart 2 | Add 10 | qty = 5 + សារព្រមាន | ✅ |
| CT-03 | P | Guest cart, login | POST `/cart/merge` | items ចូល user cart, guest cart ទទេ | ✅ |
| CT-04 | E | User cart S×4, guest S×4, stock 5 | Merge | qty = 5 | ⏳ |
| CT-05 | E | Variant ត្រូវលាក់ / stock 0 ក្រោយ add | GET cart → checkout | បង្ហាញ "មិនមានលក់" / 409 | ⏳ |
| CT-06 | N | — | qty 0, -1, 100, "abc" | 400 | ⏳ |
| CT-07 | N | Guest token មិនត្រឹមត្រូវ (`../`, ខ្លី) | Add | 400 | ⏳ |
| CT-08 | E | Frontend | Cart នៅ browser (មិនប្រើ API) | — | Risk: B8 — merge មិនដំណើរការក្នុង UI; cart បាត់ពេលប្តូរ device |

### 1.5 Checkout (transaction, stock deduction/rollback)
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| CO-01 | P | Verified, stock 20 | COD S×2 | 201, PLACED, stock 18, total = 40 + 1.50 | ✅ |
| CO-02 | N | Unverified | Order | 403 | ✅ |
| CO-03 | E | idempotency_key ដដែល ×2 | Order | Order តែមួយ, stock កាត់ម្តង | ✅ |
| CO-04 | E | key ដដែលតែ user ផ្សេង | Order | 409 | ⏳ |
| CO-05 | E | Stock 1, 2 users ព្រមគ្នា | `Promise.all` order | 1×201, 1×409, stock 0 | ✅ |
| CO-06 | E | Stock 3, 20 requests ព្រមគ្នា qty 1 | Load | 3 ជោគជ័យ, stock 0, គ្មាន deadlock | ⏳ (k6) |
| CO-07 | E | Cart A(S), B(M) ក្នុង order ពីរបញ្ច្រាសលំដាប់ ព្រមគ្នា | Order | គ្មាន deadlock (lock order តាម id?) | ⏳ Risk: `FOR UPDATE` លើ `ANY($1)` មិនធានាលំដាប់ lock → deadlock អាចកើត (Postgres នឹង abort មួយ → 500?) |
| CO-08 | N | Stock 5 | qty 50 | 409, stock មិនប្រែ (rollback) | ✅ |
| CO-09 | N | ធាតុ 2: ធាតុទី 2 គ្មានស្តុក | Order | 409, ធាតុទី 1 មិនត្រូវកាត់ | ⏳ (validate មុន write → គួរ pass) |
| CO-10 | N | ម្ជុលសៀមរាប / phone "123" / ABA | Order | 400 | ✅ |
| CO-11 | E | Subtotal = 50.00 ពិតប្រាកដ | Order | ដឹកឥតគិតថ្លៃ (≥) | ✅ (60) · ⏳ boundary 49.99 / 50.00 |
| CO-12 | E | Sale price | Order | ប្រើ sale price | ✅ |
| CO-13 | E | Product price កែក្រោយ order | មើល order ចាស់ | តម្លៃមិនប្រែ | ✅ |
| CO-14 | E | 51 variant ផ្សេងគ្នា | Order | 400 | ⏳ |
| CO-15 | N | Frontend checkout | មើល `sangkat`/`street_detail` | ទិន្នន័យពិត | ❌ B5 — ផ្ញើឈ្មោះខណ្ឌ + "See map pin" |

### 1.6 Order Status Transitions
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| OS-01 | P | PLACED | CONFIRMED → PACKING → (deliverer) → SHIPPED → DELIVERED | 200 ទាំងអស់, log គ្រប់ជំហាន | ✅ |
| OS-02 | N | PLACED | → SHIPPED / DELIVERED | 409 | ✅ |
| OS-03 | N | PACKING គ្មាន deliverer | → SHIPPED | 409 | ✅ |
| OS-04 | N | PACKING | Customer cancel / ប្តូរអាសយដ្ឋាន | 409 | ✅ |
| OS-05 | E | SHIPPED | delivery-failed ×1 | នៅ SHIPPED, attempts 1 | ✅ |
| OS-06 | E | SHIPPED, attempts 1 | delivery-failed ×1 | CANCELLED + stock ត្រឡប់ម្តង | ✅ |
| OS-07 | E | 2 admins ចុច CONFIRMED ព្រមគ្នា | — | ប្តូរម្តង, log មួយ | ✅ (unit test) |
| OS-08 | N | DELIVERED / CANCELLED | ប្តូរទៅស្ថានភាពណាមួយ | 409 | ⏳ |
| OS-09 | E | KHQR PAID, admin cancel | — | CANCELLED + **រំលឹក refund** | ❌ B2 — គ្មានការរំលឹក |
| OS-10 | E | SHIPPED → DELIVERED | គ្មានរបាយការណ៍អ្នកដឹក | (spec §8) ត្រូវការ report | ❌ B3 (known) |
| OS-11 | E | PENDING_PAYMENT | Admin → CANCELLED | ? | ⏳ បច្ចុប្បន្ន 409 "Allowed: none" — Admin មិនអាចលុប order KHQR ដែលកំពុងរង់ចាំបាន (ត្រូវចាំ 15 នាទី)។ **តើត្រូវតាម spec?** |

### 1.7 Payment — KHQR / COD
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| PY-01 | P | KHQR on | Order KHQR | PENDING_PAYMENT + QR `000201…` | ✅ |
| PY-02 | N | QR | បង់ខុសចំនួន | FAILED, can_new_qr | ✅ |
| PY-03 | P | QR ថ្មី | បង់ត្រូវ | PAID + PLACED | ✅ |
| PY-04 | E | 15 នាទីហួស | worker | CANCELLED/EXPIRED + stock ត្រឡប់ | ✅ |
| PY-05 | E | បង់ពេលទើបហួស (late) | check | មិនបើក order វិញ, admin ទទួលដំណឹង | ⏳ |
| PY-06 | N | bank_ref ដដែលសម្រាប់ order 2 | confirm | 409 (unique) | ⏳ |
| PY-07 | P | CANCELLED + PAID | refund | REFUNDED + PAYMENT log | ✅ |
| PY-08 | N | NODE_ENV=production + mock | simulate | 404 | ✅ (unit) |
| PY-09 | N | COD DELIVERED | payments row / PAYMENT log | មាន (rulebook §6) | ❌ B1 |
| PY-10 | E | Bakong 100 calls/ថ្ងៃ អស់ | Order KHQR | ព្រមាន admin, មិន crash | ⏳ |

### 1.8 Wishlist / Addresses
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| WL-01 | P | Login | add / list / remove | 201/200/200 | ✅ |
| WL-02 | E | Add ដដែល ×2 | — | Idempotent មិន 500 | ⏳ |
| WL-03 | N | Product លាក់ | add | 404 | ❌ S5 — 201 |
| WL-04 | E | Wishlist ទទេ | GET | `[]` + empty state UI | ⏳ |
| AD-01 | P | Login | CRUD + default | ✅ | ✅ |
| AD-02 | N | — | phone "123", ម្ជុលក្រៅភ្នំពេញ | 400 | ❌ S8 — 201 |
| AD-03 | E | លុប default address | — | Default ថ្មីត្រូវកំណត់ ឬគ្មាន | ⏳ |

### 1.9 Storefront Content / Admin
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| SC-01 | P | Admin | Create banner via `/admin/contents` | បង្ហាញ `/store/contents` | ⏳ API · UI មិនភ្ជាប់ (A6) |
| SC-02 | N | — | `image_url` = `/api/uploads/x.jpg` | ទទួល | ❌ S9 — តែ http(s) |
| SC-03 | N | Policy body មាន `<script>` | បង្ហាញក្នុង UI | Escape (React) / sanitize បើ `dangerouslySetInnerHTML` | ⏳ ត្រូវពិនិត្យ Frontend |
| AM-01 | P | Admin | dashboard/reports/CSV | 200 | ✅ |
| AM-02 | N | ឈ្មោះ `=HYPERLINK(...)` | CSV | Neutralised | ✅ |
| AM-03 | N | `pay_methods=cod,aba` | PUT settings | 400 | ✅ |

### 1.10 File Upload
| ID | Type | Preconditions | Steps | Expected | Actual / Risk |
|---|---|---|---|---|---|
| UP-01 | P | Admin | JPG/PNG/WebP | 201, ឈ្មោះ random | ⏳ |
| UP-02 | N | Admin | `.php` ប្តូរឈ្មោះជា `.jpg` / SVG មាន `<script>` | 400 (magic bytes) | ⏳ — SVG ត្រូវតែហាម |
| UP-03 | N | Admin | ទំហំលើស MAX_SIZE / files លើស MAX_FILES | 413/400 | ⏳ |
| UP-04 | N | Customer | POST `/admin/uploads` | 403 | ⏳ |
| UP-05 | E | — | GET `/api/uploads/../.env`, `/api/uploads/` | 404, គ្មាន listing | ⏳ |
| UP-06 | E | Polyglot JPEG+HTML | GET file | `nosniff` + Content-Type ត្រឹមត្រូវ | ⏳ |

### 1.11 Coupons / Reviews
| ID | Status |
|---|---|
| CP-* (expired, invalid, usage limit, min order, stacking, negative total) | **N/A — A1**. បើបន្ថែម: test total ≥ 0, coupon apply ក្នុង transaction ជាមួយ stock, usage limit race. |
| RV-* | **N/A — A2**. UI-RV-1: ក្នុង live mode មិនត្រូវបង្ហាញប៊ូតុង Review/Return។ |

---

## 2. Gherkin Acceptance Criteria (លំហូរសំខាន់)

```gherkin
Feature: Checkout COD reserves stock atomically

  Background:
    Given a verified customer "A" and a verified customer "B"
    And variant "QA-M" has stock 1 and price 20 with sale price 15
    And district "Chamkar Mon" fee is 1.50 and free shipping minimum is 50

  Scenario: Successful COD order
    When "A" places a COD order for 1 "QA-M" with a valid Phnom Penh address
    Then the response is 201 with status "PLACED"
    And the order total is 16.50
    And stock of "QA-M" is 0
    And order_logs has 1 row "→ PLACED"

  Scenario: Two customers buy the last item at the same time
    When "A" and "B" place an order for 1 "QA-M" concurrently
    Then exactly one response is 201 and the other is 409
    And stock of "QA-M" is 0 and never negative

  Scenario: Double click on "Order"
    When "A" sends the same order twice with idempotency_key "k-123456"
    Then both responses return the same order_no
    And stock is reduced only once

  Scenario Outline: Invalid checkout is rejected without touching stock
    When "A" places an order with <problem>
    Then the response is <code>
    And stock of "QA-M" is unchanged
    Examples:
      | problem                          | code |
      | quantity 50                      | 409  |
      | map pin in Siem Reap             | 400  |
      | phone "123"                      | 400  |
      | payment_method "ABA"             | 400  |
      | idempotency_key "short"          | 400  |
```

```gherkin
Feature: KHQR payment timeout
  Scenario: Unpaid KHQR order expires
    Given "A" has a KHQR order for 2 "QA-S" with status "PENDING_PAYMENT"
    When 15 minutes pass without a matching Bakong transaction
    Then the order status is "CANCELLED" and payment_status is "EXPIRED"
    And stock of "QA-S" is returned exactly once
    And a late payment afterwards does NOT reopen the order and admins are notified
```

```gherkin
Feature: Admin rights are revoked immediately
  Scenario: Demoted admin loses access            # currently FAILS (S1)
    Given "B" is an ADMIN signed in with token T
    When the owner changes "B" role to CUSTOMER
    Then GET /api/admin/users with token T returns 403
```

```gherkin
Feature: Failed delivery
  Scenario: Second failed delivery cancels the order
    Given a COD order in "SHIPPED" with delivery_attempts 1
    When the admin reports delivery failed
    Then the order is "CANCELLED" and stock is returned once
    And pressing "failed" again changes nothing
```

```gherkin
Feature: Cart merge
  Scenario: Guest cart merges without exceeding stock
    Given variant "QA-S" stock 5
    And the user cart has 4 "QA-S" and the guest cart has 4 "QA-S"
    When the user signs in and the guest cart is merged
    Then the user cart has 5 "QA-S" and the guest cart is empty
```

---

## 3. Playwright Scenarios
Assumption: Frontend `http://localhost:5173`, API `http://localhost:5000/api`, មាន `data-testid` (បើគ្មាន ត្រូវបន្ថែម — selectors ខាងក្រោមជា placeholder)។ Seed DB ដាច់ដោយឡែកមុនរត់ (`tlc_e2e`)។

### 3.1 API (Playwright `request`)
```ts
// tests/api/checkout.spec.ts
import { test, expect, request } from '@playwright/test';
const API = process.env.API ?? 'http://localhost:5000/api';
const ADDR = { recipient_name: 'QA', phone: '012345678', district_id: 1, sangkat: 'Tonle Bassac',
  street_detail: 'St 1 #2', latitude: 11.55, longitude: 104.92 };

test('last item: concurrent orders → exactly one wins', async () => {
  const [a, b] = await Promise.all([login('qa_a@test.local'), login('qa_b@test.local')]);
  const variantId = await seedVariant({ stock: 1 });
  const order = (t: string) => a.ctx.post(`${API}/orders`, { headers: { Authorization: `Bearer ${t}` },
    data: { payment_method: 'COD', idempotency_key: crypto.randomUUID().replace(/-/g, ''), address: ADDR,
            items: [{ variant_id: variantId, quantity: 1 }] } });
  const res = await Promise.all([order(a.token), order(b.token)]);
  expect(res.map(r => r.status()).sort()).toEqual([201, 409]);
  expect(await stockOf(variantId)).toBe(0);
});

test('IDOR: customer B cannot read or cancel A order', async () => {
  const { orderNo } = await placeOrderAs('qa_a@test.local');
  const b = await login('qa_b@test.local');
  for (const [m, p] of [['get', `/orders/${orderNo}`], ['post', `/orders/${orderNo}/cancel`],
                        ['get', `/orders/${orderNo}/payment`]] as const)
    expect((await b.ctx[m](`${API}${p}`, { headers: { Authorization: `Bearer ${b.token}` } })).status()).toBe(404);
});

test('S1: demoted admin loses admin API immediately', async () => {
  const owner = await login('admin@gmail.com', 'admin123');
  const b = await createAdmin(owner);                 // promote via PUT /admin/users/:id/role
  await setRole(owner, b.id, 'CUSTOMER');
  const r = await b.ctx.get(`${API}/admin/users`, { headers: { Authorization: `Bearer ${b.token}` } });
  expect(r.status()).toBe(403);                      // FAILS today
});
```

### 3.2 E2E (browser)
| ID | Flow | Steps | Assertions |
|---|---|---|---|
| E2E-01 | Register → verify → reload | ចុះឈ្មោះ, យកកូដពី server log/DB seed, verify, reload | នៅ login; `/auth/me` 200 |
| E2E-02 | Browse → cart → COD checkout | Filter size S, add 2, checkout, ដាក់ម្ជុល, បញ្ជាទិញ | ទំព័រជោគជ័យបង្ហាញ order_no; My Orders មាន PLACED; ស្តុក -2 |
| E2E-03 | Double-click "Order" | `dblclick` ប៊ូតុង | Order តែមួយក្នុង My Orders |
| E2E-04 | Empty states | Cart ទទេ → checkout; Wishlist ទទេ; My Orders ទទេ | ប៊ូតុង checkout disabled; សារ empty |
| E2E-05 | KHQR | Checkout KHQR, `simulate paid` (dev) | QR បង្ហាញ, countdown, ក្លាយ PAID |
| E2E-06 | KHQR expire | simulate expire | UI បង្ហាញ "ផុតកំណត់", ស្តុកត្រឡប់ |
| E2E-07 | Customer cancel | My Orders → Cancel | CANCELLED; ប៊ូតុង cancel បាត់ |
| E2E-08 | Admin flow | Admin login → confirm → packing → assign deliverer → shipped → delivered | ស្ថានភាពប្តូរនៅ customer (reload) |
| E2E-09 | Admin guard | Customer ចូល `/admin` ផ្ទាល់ | Redirect / 403 UI, គ្មាន data admin ក្នុង network |
| E2E-10 | XSS | Admin ដាក់ product name `<img src=x onerror=alert(1)>` | Storefront/Admin/Order detail មិន execute (`page.on('dialog')` = 0) |
| E2E-11 | Session expiry | ដក token ក្នុង localStorage → action | Redirect login, cart guest នៅ |
| E2E-12 | Checkout address (B5) | ពិនិត្យ request body `POST /orders` | `sangkat` ≠ ឈ្មោះខណ្ឌ — **FAILS today** |

```ts
// tests/e2e/checkout.spec.ts (selectors = placeholders)
test('COD checkout reserves stock and shows order', async ({ page }) => {
  await loginUI(page, 'qa_a@test.local', 'secret123');
  await page.goto('/products/qa-dress');
  await page.getByTestId('size-S').click();
  await page.getByTestId('qty-plus').click();
  await page.getByTestId('add-to-cart').click();
  await page.getByTestId('cart-checkout').click();
  await page.getByTestId('pay-cod').check();
  const [req] = await Promise.all([
    page.waitForRequest(r => r.url().endsWith('/api/orders') && r.method() === 'POST'),
    page.getByTestId('place-order').dblclick(),           // double click on purpose
  ]);
  expect(req.postDataJSON().idempotency_key).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  await expect(page.getByTestId('order-success')).toContainText('TLC');
  await page.goto('/account/orders');
  await expect(page.getByTestId('order-row')).toHaveCount(1);
});
```

---

## 4. Security & Performance QA Checklist

### 4.1 Auth / Session
- [x] bcrypt, pw 6–72, hashed OTP + `timingSafeEqual`
- [x] Login/forgot ឆ្លើយដូចគ្នា (no user enumeration)
- [ ] **Role/existence ពិនិត្យពី DB ក្នុង `requireAdmin`** (S1) — P0
- [ ] OTP: ចាក់សោក្រោយ 5 ដងក្នុងមួយគណនី, verify code មាន expiry (S3)
- [ ] Revoke token ពេល reset/change pw (S4) — `token_version` column
- [ ] JWT 7 ថ្ងៃ ក្នុង localStorage → ពិចារណា 1 ថ្ងៃ + refresh (S2)
- [ ] Email case-insensitive ពេល login (AU-04)
- [ ] `ADMIN_PASSWORD`/`JWT_SECRET ≥32` ក្នុង production (✅ enforced) — check `.env` live

### 4.2 Rate limit / Abuse
- [x] Auth 20/15 នាទី/IP, API 600/5 នាទី/IP
- [ ] `TRUST_PROXY` ត្រឹមត្រូវពេល deploy (S11)
- [ ] Limit លើ `POST /orders` (spam order កក់ស្តុកអ្នកដទៃ — 50 orders × 99 qty COD!) — **Risk P1: stock-hoarding attack ដោយគណនី verified មួយ**
- [ ] Limit លើ `POST /orders` KHQR (កក់ស្តុក 15 នាទីម្តងៗ ដោយមិនបង់)
- [ ] Limit លើ `resend-verification`/`forgot-password` ក្នុងមួយ email (mail bombing)

### 4.3 Injection / XSS / Upload
- [x] SQL parameterised (B6 ✅), CSV injection guard
- [x] CSP `script-src 'self'`, `frame-ancestors 'none'`, nosniff
- [ ] Stored XSS: product name/desc, recipient_name, notes, contents → UI (E2E-10), Telegram HTML escape ✅
- [ ] Upload: SVG ហាម, polyglot, size, path traversal (UP-01..06)
- [ ] JSON body 10MB គ្រប់ route → ដាក់ 100kb លើក្រៅពី product (S7)
- [ ] ILIKE wildcard escape (PR-10)

### 4.4 DB lock / Transaction
- [x] `FOR UPDATE` លើ variants, conditional `WHERE status=<old>`, idempotency key unique
- [ ] Lock order ថេរ (`ORDER BY id`) ដើម្បីជៀស deadlock (CO-07); deadlock → retry ឬ 409 មិនមែន 500
- [ ] `PUT /products/:id` មិនសរសេរជាន់ stock (K3) — ប្រើ `setStock` ឬ optimistic `updated_at`
- [ ] Restock ពេល cancel ត្រូវ idempotent (✅ unit test) + worker expire vs payment ព្រមគ្នា (PY-05)
- [ ] Pool size vs concurrent checkouts (k6 50 VUs) — គ្មាន "too many clients"

### 4.5 Performance / Caching
- [ ] `GET /products` គ្មាន pagination + correlated subqueries → test 2k/10k products, p95 < 500ms
- [ ] Index: `product_variants(product_id)`, `orders(user_id)`, `orders(status)`, `order_items(order_id)`, `cart_items(user_id)`, ILIKE search (pg_trgm)
- [ ] Admin lists គ្មាន total count (PROP-5)
- [ ] N+1: `cart/merge` loop ក្នុងមួយ item (≤50 OK); order create insert ក្នុងមួយ item (≤50 OK) — accept
- [ ] Uploads `maxAge 7d` ✅; `/products`, `/store/*` គ្មាន cache header → ពិចារណា `Cache-Control: public, max-age=60`
- [ ] Payment worker: query ខ្នាត 50/round, Bakong 100/ថ្ងៃ

---

## 5. Bug Severity & Release Gate

### 5.1 Severity definition
| Level | Definition |
|---|---|
| **P0** Blocker | Security breach, បាត់លុយ/ទិន្នន័យ, មិនអាចលក់បាន |
| **P1** Critical | ខុស business rule ធ្ងន់, oversell, abuse ងាយស្រួល |
| **P2** Major | ខុស rule តូច, data quality, UX ខូចមួយផ្នែក |
| **P3** Minor | Info leak តូច, ឯកសារ, cosmetic |

### 5.2 Bug list
| ID | Sev | Bug | Repro | Status |
|---|---|---|---|---|
| S1 | **P0** | Admin demote/delete នៅតែមានសិទ្ធិ admin 7 ថ្ងៃ | RB-04/05 | ✅ Fixed 2026-12-21 (role អានពី DB គ្រប់ request) |
| K3 | **P1** | Product form ចាស់សរសេរជាន់ stock → oversell | PR-05 | ✅ Fixed 2026-12-21 (`stock_was` → បន្ថែមតែការប្តូររបស់ admin) |
| S3 | **P1** | OTP brute force គ្មាន per-account lock; verify code គ្មាន expiry | AU-07 | ✅ Fixed 2026-12-21 (ខុស 5 ដង → កូដទុកជាមោឃៈ, verify 10 នាទី) |
| B5 | **P1** | Checkout ផ្ញើ sangkat/street ក្លែង → អ្នកដឹករកផ្ទះមិនឃើញ | CO-15 | ✅ Fixed 2026-12-21 (field សង្កាត់ + លេខផ្ទះ/ផ្លូវ) · ⏳ មិនទាន់ចុចសាកក្នុង browser |
| ABUSE-1 | **P1** | គ្មាន limit លើចំនួន order → កក់ស្តុកទាំងអស់ដោយ COD/KHQR | §4.2 | ✅ Fixed 2026-12-21 (≤5 order មិនទាន់ confirm, ≤2 KHQR រង់ចាំ — `.env` ប្តូរបាន) |
| B1 | P1/P2 | COD PAID គ្មាន payment record/log | PY-09 | ❌ Confirmed — រង់ចាំ Q1 |
| S4 | P2 | Token មិន revoke ក្រោយ reset password | AU-10 | ❌ |
| S8 | P2 | Address បញ្ចូល phone/pin ខុសបាន | AD-02 | ❌ |
| S5 | P2 | Category/product លាក់ ឃើញតាម `/categories/:slug`, wishlist | PR-07, WL-03 | ❌ |
| B2 | P2 | គ្មានរំលឹក refund ពេល admin cancel order PAID | OS-09 | ❌ — រង់ចាំ Q2 |
| PERF-1 | P2 | `/products` គ្មាន pagination | PR-11 | ✅ Backend fixed 2026-12-21 (`?limit&offset`, `X-Total-Count`); frontend paging = backlog |
| A6 | P2 | Banner/policy ក្នុង localStorage (មិនចែករំលែក) | SC-01 | ✅ Fixed 2026-12-21 |
| CRASH-1 | **P0** | Production (live) build crash ពេលបើកដំបូង (`shopVals.hot` + products ទទេ) | X1 | ✅ Fixed 2026-12-21 |
| AU-04 | — | Login email case-sensitive | AU-04 | ✅ Not a bug; hardened 2026-12-21 |
| CO-07 | P1 | Deadlock ពេល order ព្រមគ្នាលំដាប់ផ្ទុយ + cancel → HTTP 500 | N1 | ✅ Fixed 2026-12-21 (កូដចាស់: 5×500 ក្នុង 30 rounds; ថ្មី: 0) |
| S9 | P3 | Content/proof មិនទទួល `/api/uploads/…` | SC-02 | ✅ Fixed 2026-12-21 |
| S6 | P3 | `/health` បង្ហាញឈ្មោះ DB | — | ❌ |
| PR-10 | P3 | ILIKE wildcard | PR-10 | ⏳ |
| DOC-1 | P3 | ឯកសារ test (28/94) មិនត្រូវកូដ | — | ❌ |

### 5.3 Release Gate
| Gate | លក្ខខណ្ឌ | ស្ថានភាព |
|---|---|---|
| G1 | P0 = 0 | ✅ (S1 fixed) |
| G2 | P1 = 0 ឬមានការយល់ព្រមជាលាយលក្ខណ៍ពីម្ចាស់ | ⚠️ នៅសល់ B1 (រង់ចាំ Q1) |
| G3 | API regression 100% pass (90 + 12) | ✅ 2026-12-21 |
| G4 | E2E E2E-01…12 pass លើ staging | ⏳ មិនទាន់ run |
| G5 | Load: 50 VUs checkout, គ្មាន stock < 0, គ្មាន 500, p95 < 800ms | ⏳ |
| G6 | Go-live config: `NODE_ENV=production`, `TRUST_PROXY`, `BAKONG_MODE=live`, secrets ថ្មី, HTTPS | ⏳ |
| G7 | Owner ឆ្លើយ Q1–Q6 (Audit §8) | ⏳ |

**Decision (2026-12-21, បន្ទាប់ពី fix): នៅតែ NO-GO។**
P0 និង P1 ភាគច្រើនត្រូវបាន fix ហើយ។ ដើម្បីប្តូរទៅ GO នៅសល់៖ សម្រេច B1 (Q1), run E2E (ជាពិសេស checkout field ថ្មី E2E-02/12), load test (G5) និង go-live config (G6)។
