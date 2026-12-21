# TLC01 — QA Test Report (Backend API)
កាលបរិច្ឆេទ៖ 2026-12-21 · អ្នក test៖ Claude · កូដ៖ `Desktop/TLC/Backend` (ច្បាប់ចម្លងនៅថ្ងៃនេះ)

## បរិស្ថាន test
- Server ពិត (Express) + PostgreSQL 16 **ថ្មីដាច់ដោយឡែក** (`tlc_test`) ដែលបង្កើតពី `tlc01_schema.sql`។ **មិនបានប៉ះ database ពិតរបស់អ្នក** ក៏មិនបានកែកូដណាមួយដែរ។
- `BAKONG_MODE=mock`, MAIL/TELEGRAM ទទេ → គ្មានអ៊ីមែល ឬសារ Telegram ពិតត្រូវបានផ្ញើ។
- Test ហៅ API តាម HTTP ពិតៗ ហើយពិនិត្យ database ដោយផ្ទាល់ (ស្តុក, logs, payments)។

## លទ្ធផលសង្ខេប
| ប្រភេទ | លទ្ធផល |
|---|---|
| Unit tests (`npm test`, `dev/tests/p1-rules.test.js`) | **12/12 ជាប់** (ឯកសារចាស់សរសេរថា 28 — ត្រូវកែឯកសារ) |
| API integration tests (ច្បាប់អាជីវកម្ម + សុវត្ថិភាព) | **66/66 ជាប់** |
| បញ្ហាពី Audit Report ដែលបានផ្ទៀងផ្ទាត់ | **10/10 នៅតែមាន** (មិនទាន់ fix) |

## អ្វីដែលដំណើរការត្រឹមត្រូវ ✅
- **Auth:** register/login/verify/forgot/reset, សារដូចគ្នាសម្រាប់ email មិនមាន, SQL injection → 401, rate limit (លើកទី 21 → 429), token ក្លែង → 401។
- **សិទ្ធិ:** route admin គ្មាន token → 401, customer → 403; customer មិនអាចមើល/លុប order ឬអាសយដ្ឋានអ្នកដទៃ (404)។
- **Catalog:** បង្កើតផលិតផល, validation, category មានផលិតផលលុបមិនបាន (409), category លាក់ → ផលិតផលបាត់ពីបញ្ជី។
- **Cart:** guest cart, មិនលើសស្តុក (cap 5), merge ពេល login។
- **Orders COD:** កក់ស្តុក, total = តម្លៃ (sale price) + ថ្លៃដឹក, ដឹកឥតគិតថ្លៃ ≥ $50, idempotency, **2 នាក់ទិញទំនិញចុងក្រោយព្រមគ្នា → មួយនាក់បានតែប៉ុណ្ណោះ (ស្តុកមិនអវិជ្ជមាន)**, លុបចោល → ស្តុកត្រឡប់តែម្តង, តម្លៃ order មិនប្រែពេលកែតម្លៃផលិតផល។
- **Admin flow:** ជំហានខុស → 409, SHIPPED ត្រូវមានអ្នកដឹក, ក្រោយ PACKING customer លុប/ប្តូរអាសយដ្ឋានមិនបាន, ដឹកមិនដល់ 2 ដង → CANCELLED + ស្តុកត្រឡប់, logs គ្រប់ជំហាន។
- **KHQR:** QR ត្រឹមត្រូវ, បង់ខុសចំនួន → FAILED + អាចសុំ QR ថ្មី, បង់ត្រូវ → PAID/PLACED, PAID → ប្តូរអាសយដ្ឋានមិនបាន, ហួសម៉ោង → CANCELLED/EXPIRED + ស្តុកត្រឡប់, refund, មិនអាច simulate order អ្នកដទៃ។
- **Admin:** dashboard/reports/CSV, CSV formula injection ត្រូវបានការពារ, ហាម "aba", admin ចុងក្រោយ demote ខ្លួនឯងមិនបាន។

## បញ្ហាដែលបានបញ្ជាក់ (តម្រៀបតាមអាទិភាព)
| # | ID Audit | ធ្ងន់ | អ្វីដែលបានឃើញក្នុង test |
|---|---|---|---|
| 1 | S1 | 🔴 | Admin ដែលត្រូវបាន demote ជា CUSTOMER នៅតែហៅ `/admin/users` បាន 200។ Admin ដែល **លុបចោលពី database** នៅតែបើក `/admin/dashboard` បាន (token 7 ថ្ងៃ)។ |
| 2 | S3 | 🟠 | វាយកូដ verify ខុស 30 ដង (IP ផ្សេងៗ) គណនីមិនត្រូវបានចាក់សោ — កូដត្រូវនៅតែទទួលយក។ |
| 3 | B1 | 🟠 | COD ពេល DELIVERED → PAID ប៉ុន្តែ `payments` = 0 row និង PAYMENT log = 0។ |
| 4 | §5.1 stock | 🟠 | `PUT /products/:id` ជាមួយ form ចាស់ សរសេរជាន់ស្តុក: 18 → 5 (ស្តុកដែល order បានប្រើបាត់)។ ហានិភ័យលក់លើសស្តុក។ |
| 5 | S4 | 🟡 | Token ចាស់នៅតែប្រើបានក្រោយ reset password។ |
| 6 | S8 | 🟡 | អាសយដ្ឋានរក្សាទុកបានជាមួយលេខទូរស័ព្ទ "123" និងម្ជុលនៅសៀមរាប (បរាជ័យពេល checkout)។ |
| 7 | S5 | 🟡 | `GET /categories/skirts` ដែលលាក់ នៅតែត្រឡប់ 200; wishlist ទទួលផលិតផលក្នុង category លាក់។ |
| 8 | S6 | 🟡 | `/api/health` បង្ហាញឈ្មោះ database និងចំនួន table ដល់សាធារណៈ។ |

## Fix round — 2026-12-21 (យប់)
| Bug | ការ fix | ឯកសារ | Test ថ្មី |
|---|---|---|---|
| S1 🔴 | `readUser` អាន role និងការមាននៃគណនីពី DB គ្រប់ request → demote = 403 ភ្លាម, លុប = 401 | `middlewares/auth.js` | J5, J5b, J6 |
| S3 🟠 | ខុស 5 ដង/គណនី → កូដទុកជាមោឃៈ (ត្រូវសុំកូដថ្មី); កូដ verify ផុតកំណត់ 10 នាទី; ឆ្លើយ `tries_left`; pw ខ្សោយមិនកាត់ចំនួនសាក | `authController.js`, `userModel.js`, schema `-- >>> otp` (3 columns ថ្មី — server បន្ថែមដោយស្វ័យប្រវត្តិពេលចាប់ផ្តើម) | B14–B14e |
| K3 🟠 | Admin form ផ្ញើ `stock_was`; server បន្ថែមតែការប្តូរ (stock − stock_was) លើស្តុកថ្ងៃនេះ; ក្រោម 0 → 409 | `productModel.js`, `productController.js`, Frontend `adminVals.js`, `shopApi.js` | K3–K3d |
| B5 🟠 | Checkout មាន field **សង្កាត់** និង **លេខផ្ទះ/ផ្លូវ** (ចាំបាច់ពេលភ្ជាប់ API), ផ្ញើទៅ `sangkat`/`street_detail` ពិត | `CheckoutModal.jsx`, `cartVals.js`, `useCart.js`, `AppContext.jsx`, `shopApi.js`, `translations.js` (en/km) | build ✅ · browser ⏳ |
| ABUSE-1 | អតិបរមា 5 order មិនទាន់ confirm និង 2 KHQR រង់ចាំបង់ ក្នុងមួយគណនី (429), advisory lock ការពារ request ព្រមគ្នា; `.env`: `MAX_OPEN_ORDERS`, `MAX_WAITING_KHQR` | `orderService.js` | L1–L5 |

លទ្ធផលក្រោយ fix៖ API **83/83 ជាប់**, unit **12/12 ជាប់**, Frontend `vite build` ✅, DB ចាស់ទទួល column ថ្មីដោយស្វ័យប្រវត្តិ ✅។
នៅបើក៖ S4, S5, S6, S8, B1 (+ B2)។

## Fix round 2 — 2026-12-21 (AU-04, CO-07, PR-11)
| ID | ការ fix | ឯកសារ | ភស្តុតាង |
|---|---|---|---|
| AU-04 | មិនមែន bug (verified)។ បន្ថែម `normalizeEmail()` គ្រប់ auth route + schema `-- >>> emailci` (lowercase emails ចាស់ + `UNIQUE INDEX ux_users_email_lower`)។ Server ពិនិត្យ email ស្ទួន (ខុសតែអក្សរធំ/តូច) មុន ហើយឈប់ដោយសារច្បាស់ | `validate.js`, `authController.js`, `schemaUpdates.js`, schema | M1–M3 ✅ |
| CO-07 | Lock variants តាមលំដាប់ `id` នៅ checkout, `restock`, `saveVariants`; `utils/transaction.js` ថ្មី retry 2 ដងលើ `40P01`/`40001` បន្ទាប់មក 409 "shop is busy" (មិនមែន 500) | `transaction.js` (ថ្មី), `orderService.js`, `paymentService.js`, `orderModel.js`, `productModel.js` | N1: កូដចាស់ **5×500** / 30 rounds → ថ្មី **0** |
| PR-11 | `LEFT JOIN LATERAL` (variants អានម្តង); paging ស្រេចចិត្ត `?limit=1..100&offset=` + `X-Total-Count` (CORS exposed); គ្មាន limit = ដូចមុន 100%។ Indexes: `products(category_id)`, `order_items(order_id)`, `order_items(variant_id)` (variants/cart/wishlist មាន index ពី UNIQUE រួចហើយ) | `productModel.js`, `productController.js`, `app.js`, schema `-- >>> perf` | 5,000 products: output ដូចគ្នា 7/7 filters; page p95 **12ms**; list ពេញ ~200ms (ដូចមុន — ភាគច្រើនជា JSON 16MB) |

លទ្ធផល៖ API **90/90**, unit **12/12**, server log គ្មាន deadlock។

## Fix round 3 — 2026-12-21 (Reviews hide, Banner/Policy → DB, email check)
| ID | ការ fix | ឯកសារ | ភស្តុតាង |
|---|---|---|---|
| Email dup | `checkEmailDuplicates` export, ហៅមុនគេក្នុង `applySchemaUpdates` និងក្នុង `npm run db:setup`; hint "check DB_HOST" បង្ហាញតែពេល error ការតភ្ជាប់ | `schemaUpdates.js`, `setupDb.js` | db:setup លើ DB ស្ទួន → សារច្បាស់, email មិនប្រែ |
| Contents | `contents.slug` (unique) + seed 4 policy pages (shipping, returns, privacy, store) តែពេលមិនទាន់មាន POLICY ណាមួយ; `slug` ក្នុង admin API | schema `-- >>> contentkey`, `adminController.js`, `adminModel.js`, `storeModel.js` | curl + e2e |
| S9 | `isMediaLink()`: http(s) ឬ `/api/uploads/...` (ហាម `..`, `javascript:`) សម្រាប់ content `image_url` និង `proof_photo_url` | `validate.js`, `adminController.js`, `orderService.js` | traversal/javascript → 400 |
| A Reviews | Live mode: លាក់ ReviewModal, ផ្កាយ/Reviews ក្នុង product window, Review moderation, "Write a review"; `reviews: []`; "Request return" លាក់រួចហើយសម្រាប់ order API | `App.jsx`, `ProductDetailModal.jsx`, `AdminDashboard.jsx`, `accountVals.js`, `AppContext.jsx` | E2E A1–A3 |
| B Content | Banners + policy pages ផ្ទុកពី `/store/contents` (admin: `/admin/contents` រួមទាំងដែលលាក់); admin add/edit(on blur)/on-off/delete banner, edit/hide/move/delete page → API; live មិនអាន/សរសេរ `tlc-content`/`tlc-site`; Hero text/slides/shortcuts លាក់ក្នុង live + សារពន្យល់ | `shopApi.js`, `AppContext.jsx`, `adminVals.js`, `AdminDashboard.jsx`, `translations.js` | E2E B1–B12 |
| **NEW P0** | **Production build (live) crash ពេលបើកទំព័រដំបូង**: `shopVals.hot` ប្រើ `s.products[0]` ពេល products ទទេ → page ស (`npm run dev` មិនឃើញ ព្រោះមាន demo products) | `shopVals.js` (guard) | E2E X1 គ្មាន JS error |

លទ្ធផល៖ Browser E2E (Chrome, build ពិត + API ពិត) **16/16**, demo mode មិនប្រែ (reviews នៅតែបង្ហាញ), API **90/90**, unit **12/12**, `vite build` ✅។
Returns/Exchange policy ថ្មី (EN/KM) = **draft រង់ចាំម្ចាស់អនុម័ត** (រយៈពេល 2 ថ្ងៃ ជាការស្នើ)។ Shipping text ដក "1–2 ថ្ងៃ" និង "ខេត្ត" ចេញ (ក្រៅ scope)។

## Pre-commit check — 2026-12-21 (owner approved Exchange policy EN/KM)
| Check | លទ្ធផលមុន | Fix | លទ្ធផលក្រោយ |
|---|---|---|---|
| Seed policy ពេលមាន row ខ្លះរួច | ❌ មាន POLICY ណាមួយ → មិន seed អ្វីទាំងអស់ (Exchange policy មិនបង្ហាញ); BANNER មាន slug `returns` → **server មិនចាប់ផ្តើម** | Unique `(type, slug)` ជំនួស `slug`; seed តាម slug ម្តងគត់ (`ON CONFLICT DO NOTHING` + តារាង `schema_seeds` marker `policy-pages-v1`) | ✅ 7 ករណី: ទទេ, row ចាស់គ្មាន slug, មានតែ shipping (រក្សាអត្ថបទ admin), banner slug, admin លុប privacy (មិនត្រឡប់), DB ពី version មុន (index ចាស់ត្រូវជំនួស), db:setup 2 ដង |
| `/api/uploads/...` និង `//` | ✅ `//evil.com` បដិសេធ · `/api/uploads//evil.com` ទទួល (same-origin, គ្មានគ្រោះ តែមិនស្អាត) | Regex: ផ្នែកផ្លូវដាច់ដោយ `/` តែមួយ; proof URL trim | ✅ `//`, `///`, `\\`, `/\`, `..`, `%2e%2e`, `javascript:`, `data:`, trailing `/` → 400 |

ក្រោយ fix៖ E2E **16/16**, API **90/90**, unit **12/12**។
ចំណាំ៖ DB ដែលមាន POLICY ចាស់គ្មាន slug នឹងឃើញទំព័រស្ទួន (ចាស់ + ថ្មី) → admin លុបមួយ។

## មិនទាន់បាន test (ត្រូវធ្វើបន្ត)
- Frontend / browser e2e (Frontend មិនទាន់បានភ្ជាប់ក្នុង test នេះ)។
- Bakong `sit`/`live` ពិត, Telegram ពិត, Gmail ពិត។
- Upload រូបភាព/វីដេអូ (multipart), reels, contents CRUD លម្អិត។
- B2 (ការរំលឹក refund) — ត្រូវរង់ចាំម្ចាស់ឆ្លើយ Q2។

## ចំណាំឯកសារ
- `p1-rules.test.js` មាន 12 tests (មិនមែន 28)។ Test API 94 ដែល `plan.md` និយាយ មិនមានក្នុង repo ទេ។
- Category ប្រើ **slug** (`/categories/tops`) ជា `:id` មិនមែនលេខ — ឯកសារ API គួរសរសេរឲ្យច្បាស់។
