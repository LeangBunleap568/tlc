-- =====================================================================
-- The Little Closet (TLC01) — PostgreSQL schema (simple MVP version)
-- 16 tables · PostgreSQL 14+
--
-- If the old (22-table) version is already in this database, run these
-- two lines first to clear it (deletes everything in schema public):
--   DROP SCHEMA public CASCADE;
--   CREATE SCHEMA public;
-- =====================================================================

-- ---------- Enums ----------
CREATE TYPE user_role      AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE order_status   AS ENUM ('PENDING_PAYMENT', 'PLACED', 'CONFIRMED',
                                    'PACKING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE payment_method AS ENUM ('COD', 'KHQR', 'ABA_PAYWAY');
CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED');

-- =====================================================================
-- 1. users — customers + admins (verify / reset token kept here)
-- =====================================================================
CREATE TABLE users (
    id                  BIGSERIAL PRIMARY KEY,
    full_name           VARCHAR(120) NOT NULL,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       TEXT         NOT NULL,
    role                user_role    NOT NULL DEFAULT 'CUSTOMER',
    is_verified         BOOLEAN      NOT NULL DEFAULT FALSE,   -- false → cannot order
    verify_token        TEXT,
    reset_token         TEXT,
    reset_expires_at    TIMESTAMPTZ,
    telegram_chat_id    BIGINT       UNIQUE,                   -- for notifications
    language            VARCHAR(2)   NOT NULL DEFAULT 'en' CHECK (language IN ('en','km')),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- 2. settings — single row of admin-editable values
-- =====================================================================
CREATE TABLE settings (
    id                     SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    free_shipping_min_usd  NUMERIC(10,2) NOT NULL DEFAULT 50,
    usd_to_khr_rate        NUMERIC(10,2) NOT NULL DEFAULT 4100,
    low_stock_threshold    INTEGER       NOT NULL DEFAULT 5,
    telegram_url           TEXT,
    messenger_url          TEXT,
    phone                  VARCHAR(32),
    instagram_url          TEXT,
    facebook_url           TEXT,
    tiktok_url             TEXT,
    youtube_url            TEXT,
    x_url                  TEXT,
    pp_fee_usd             NUMERIC(10,2) NOT NULL DEFAULT 1.50,  -- Phnom Penh fee before the map pin is set
    province_fee_usd       NUMERIC(10,2) NOT NULL DEFAULT 3.00,  -- flat courier fee to other provinces
    pay_timeout_min        INTEGER       NOT NULL DEFAULT 15,    -- minutes to pay before an order expires
    pay_methods            TEXT          NOT NULL DEFAULT 'khqr,aba'
);

-- =====================================================================
-- 3. contents — banners and policies (bilingual)
-- =====================================================================
CREATE TABLE contents (
    id          SERIAL PRIMARY KEY,
    type        VARCHAR(10)  NOT NULL CHECK (type IN ('BANNER', 'POLICY')),
    title_en    VARCHAR(160),
    title_km    VARCHAR(160),
    body_en     TEXT,
    body_km     TEXT,
    image_url   TEXT,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE
);

-- =====================================================================
-- 4. districts — Phnom Penh khan + delivery fee (Kandal districts: block "kandal" at the end)
-- =====================================================================
CREATE TABLE districts (
    id                SERIAL PRIMARY KEY,
    name_en           VARCHAR(80)   NOT NULL UNIQUE,
    name_km           VARCHAR(80)   NOT NULL UNIQUE,
    delivery_fee_usd  NUMERIC(10,2) NOT NULL CHECK (delivery_fee_usd >= 0),
    is_active         BOOLEAN       NOT NULL DEFAULT TRUE
);

-- =====================================================================
-- 5. addresses
-- =====================================================================
CREATE TABLE addresses (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_name   VARCHAR(120) NOT NULL,
    phone            VARCHAR(32)  NOT NULL,
    phone2           VARCHAR(32),
    district_id      INTEGER      NOT NULL REFERENCES districts(id),
    sangkat          VARCHAR(120) NOT NULL,
    street_detail    VARCHAR(255) NOT NULL,          -- village / street / house no.
    note             VARCHAR(255),                   -- landmark
    latitude         NUMERIC(9,6) NOT NULL,          -- map pin is required
    longitude        NUMERIC(9,6) NOT NULL,
    is_default       BOOLEAN      NOT NULL DEFAULT FALSE
);

-- =====================================================================
-- 6. categories
-- =====================================================================
CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    name_en     VARCHAR(80)  NOT NULL UNIQUE,
    name_km     VARCHAR(80)  NOT NULL UNIQUE,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    image_url   TEXT,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE
);

-- =====================================================================
-- 7. products — images stored as an array of URLs
-- =====================================================================
CREATE TABLE products (
    id              BIGSERIAL PRIMARY KEY,
    category_id     INTEGER      NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,  -- can't delete category with products
    name_en         VARCHAR(200) NOT NULL,
    name_km         VARCHAR(200) NOT NULL,
    slug            VARCHAR(220) NOT NULL UNIQUE,
    description_en  TEXT,
    description_km  TEXT,
    size_guide      TEXT,
    images          TEXT[]       NOT NULL DEFAULT '{}',
    is_featured     BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- 8. product_variants — size × colour, own SKU / price / stock
-- =====================================================================
CREATE TABLE product_variants (
    id          BIGSERIAL PRIMARY KEY,
    product_id  BIGINT        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    size        VARCHAR(20)   NOT NULL,
    color       VARCHAR(40)   NOT NULL,
    sku         VARCHAR(64)   NOT NULL UNIQUE,
    price       NUMERIC(10,2) NOT NULL CHECK (price > 0),
    sale_price  NUMERIC(10,2) CHECK (sale_price > 0 AND sale_price < price),
    stock       INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    UNIQUE (product_id, size, color)
);

-- =====================================================================
-- 9. cart_items — for a logged-in user OR a guest session
-- =====================================================================
CREATE TABLE cart_items (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT REFERENCES users(id) ON DELETE CASCADE,
    guest_token  VARCHAR(64),
    variant_id   BIGINT  NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity     INTEGER NOT NULL CHECK (quantity > 0),
    CHECK ((user_id IS NULL) <> (guest_token IS NULL)),
    UNIQUE (user_id, variant_id),
    UNIQUE (guest_token, variant_id)
);

-- =====================================================================
-- 10. wishlists
-- =====================================================================
CREATE TABLE wishlists (
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, product_id)
);

-- =====================================================================
-- 11. deliverers — no login account
-- =====================================================================
CREATE TABLE deliverers (
    id         SERIAL PRIMARY KEY,
    full_name  VARCHAR(120) NOT NULL,
    phone      VARCHAR(32)  NOT NULL UNIQUE,
    telegram   VARCHAR(64),
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE
);

-- =====================================================================
-- 12. orders — prices + address copied at checkout
-- =====================================================================
CREATE TABLE orders (
    id                  BIGSERIAL PRIMARY KEY,
    order_no            VARCHAR(20)    NOT NULL UNIQUE,
    user_id             BIGINT         NOT NULL REFERENCES users(id),
    status              order_status   NOT NULL,
    payment_method      payment_method NOT NULL,
    payment_status      payment_status NOT NULL DEFAULT 'PENDING',
    payment_expires_at  TIMESTAMPTZ,                    -- KHQR / ABA: now + 15 min

    subtotal            NUMERIC(10,2)  NOT NULL,
    shipping_fee        NUMERIC(10,2)  NOT NULL,
    total               NUMERIC(10,2)  NOT NULL,
    khr_rate            NUMERIC(10,2)  NOT NULL,        -- rate used for this order

    -- address copy
    recipient_name      VARCHAR(120)   NOT NULL,
    phone               VARCHAR(32)    NOT NULL,
    phone2              VARCHAR(32),
    district_id         INTEGER        NOT NULL REFERENCES districts(id),
    sangkat             VARCHAR(120)   NOT NULL,
    street_detail       VARCHAR(255)   NOT NULL,
    address_note        VARCHAR(255),
    latitude            NUMERIC(9,6)   NOT NULL,
    longitude           NUMERIC(9,6)   NOT NULL,

    -- delivery
    deliverer_id        INTEGER        REFERENCES deliverers(id),
    delivery_attempts   SMALLINT       NOT NULL DEFAULT 0 CHECK (delivery_attempts BETWEEN 0 AND 2),
    proof_photo_url     TEXT,
    cod_collected       NUMERIC(14,2),

    idempotency_key     VARCHAR(64)    NOT NULL UNIQUE, -- stops duplicate orders on double-click
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CHECK (total = subtotal + shipping_fee)
);
CREATE INDEX ix_orders_user   ON orders (user_id);
CREATE INDEX ix_orders_status ON orders (status);

-- =====================================================================
-- 13. order_items — name / size / colour / price copied at checkout
-- =====================================================================
CREATE TABLE order_items (
    id            BIGSERIAL PRIMARY KEY,
    order_id      BIGINT        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    variant_id    BIGINT        REFERENCES product_variants(id) ON DELETE SET NULL,
    product_name  VARCHAR(200)  NOT NULL,
    size          VARCHAR(20)   NOT NULL,
    color         VARCHAR(40)   NOT NULL,
    unit_price    NUMERIC(10,2) NOT NULL,
    quantity      INTEGER       NOT NULL CHECK (quantity > 0)
);

-- =====================================================================
-- 14. payments — one order can have several tries (failed → retry)
-- =====================================================================
CREATE TABLE payments (
    id            BIGSERIAL PRIMARY KEY,
    order_id      BIGINT         NOT NULL REFERENCES orders(id),
    method        payment_method NOT NULL,
    status        payment_status NOT NULL DEFAULT 'PENDING',
    amount        NUMERIC(14,2)  NOT NULL,
    currency      VARCHAR(3)     NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD','KHR')),
    bank_ref      VARCHAR(128)   UNIQUE,                -- bank / gateway transaction id
    paid_at       TIMESTAMPTZ,
    confirmed_by  BIGINT         REFERENCES users(id),  -- admin (COD cash / refund)
    created_at    TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- =====================================================================
-- 15. order_logs — every order status OR payment status change
--     (from → to, who, when, note). changed_by NULL = system.
-- =====================================================================
CREATE TABLE order_logs (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT      NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    log_type     VARCHAR(10) NOT NULL CHECK (log_type IN ('ORDER', 'PAYMENT', 'DELIVERY')),
    from_value   VARCHAR(20),
    to_value     VARCHAR(20) NOT NULL,
    changed_by   BIGINT      REFERENCES users(id),
    note         TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_order_logs_order ON order_logs (order_id);

-- =====================================================================
-- 16. reels — short "Style Reels" videos shown on the shop page
--     One reel belongs to one product. Deleting the product deletes its reels.
--
--     The lines between the two markers below are also read on their own by
--     `npm run db:setup`, so a database made before this table existed still
--     gets it (CREATE TABLE IF NOT EXISTS never breaks an existing table).
--     Keep the markers, and keep every line between them safe to run twice.
-- =====================================================================
-- >>> reels
CREATE TABLE IF NOT EXISTS reels (
    id            SERIAL PRIMARY KEY,
    product_id    BIGINT       NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name          VARCHAR(120) NOT NULL,                -- the person in the video
    name_km       VARCHAR(120),
    caption_en    TEXT,
    caption_km    TEXT,
    video_url     TEXT,                                 -- /api/uploads/reels/<name>
    cover_url     TEXT,                                 -- /api/uploads/products/<name>
    duration_sec  INTEGER      NOT NULL DEFAULT 15 CHECK (duration_sec > 0 AND duration_sec < 600),
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    visible       BOOLEAN      NOT NULL DEFAULT TRUE,   -- false → hidden from shoppers
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_reels_product ON reels (product_id);
-- <<< reels

-- >>> social
-- Social media links the admin sets (empty = the icon is hidden in the shop)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS facebook_url  TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS tiktok_url    TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS youtube_url   TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS x_url         TEXT;
-- <<< social

-- >>> shopsettings
-- Settings page values that used to live only in the browser
ALTER TABLE settings ADD COLUMN IF NOT EXISTS pp_fee_usd       NUMERIC(10,2) NOT NULL DEFAULT 1.50;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS province_fee_usd NUMERIC(10,2) NOT NULL DEFAULT 3.00;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS pay_timeout_min  INTEGER       NOT NULL DEFAULT 15;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS pay_methods      TEXT          NOT NULL DEFAULT 'khqr,aba';
-- <<< shopsettings

-- =====================================================================
-- Seed data
-- =====================================================================
INSERT INTO settings (id) VALUES (1);

INSERT INTO categories (name_en, name_km, slug, sort_order) VALUES
  ('Tops',   'អាវ',   'tops',   1),
  ('Pants',  'ខោ',    'pants',  2),
  ('Skirts', 'សំពត់', 'skirts', 3);

-- delivery fees are placeholders — admin sets the real values
INSERT INTO districts (name_en, name_km, delivery_fee_usd) VALUES
  ('Chamkar Mon',     'ចំការមន',     1.50),
  ('Daun Penh',       'ដូនពេញ',      1.50),
  ('7 Makara',        '៧មករា',       1.50),
  ('Tuol Kouk',       'ទួលគោក',      1.50),
  ('Boeng Keng Kang', 'បឹងកេងកង',    1.50),
  ('Mean Chey',       'មានជ័យ',      2.00),
  ('Chbar Ampov',     'ច្បារអំពៅ',    2.00),
  ('Russey Keo',      'ឫស្សីកែវ',     2.00),
  ('Sen Sok',         'សែនសុខ',      2.00),
  ('Chroy Changvar',  'ជ្រោយចង្វារ',   2.00),
  ('Por Senchey',     'ពោធិ៍សែនជ័យ',  2.50),
  ('Prek Pnov',       'ព្រែកព្នៅ',     2.50),
  ('Dangkao',         'ដង្កោ',       2.50),
  ('Kamboul',         'កំបូល',       3.00);
-- >>> telegrambot
-- Order card in the admin Telegram group, deliverer chat and delivery reports (Telegram buttons)
ALTER TABLE deliverers ADD COLUMN IF NOT EXISTS telegram_chat_id     BIGINT UNIQUE;  -- set by /start link
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS tg_admin_msg_id      BIGINT;         -- the order card in the admin group
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS tg_admin_is_photo    BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS tg_deliverer_msg_id  BIGINT;         -- the job message in the deliverer's chat
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS delivery_report      VARCHAR(10);    -- DELIVERED / FAILED, waiting for an admin
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS delivery_reported_at TIMESTAMPTZ;
ALTER TABLE orders     ADD COLUMN IF NOT EXISTS tg_proof_file_id     TEXT;           -- Telegram photo sent by the deliverer
-- <<< telegrambot

-- >>> khqr
-- KHQR / Bakong payments (docs/bakong-api-notes.md). One QR per try; md5 is what Bakong is asked about.
ALTER TABLE payments ADD COLUMN IF NOT EXISTS md5        VARCHAR(32) UNIQUE;  -- md5 of the KHQR string
ALTER TABLE payments ADD COLUMN IF NOT EXISTS qr         TEXT;                -- the KHQR string shown as a QR code
ALTER TABLE payments ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;         -- same as orders.payment_expires_at
ALTER TABLE payments ADD COLUMN IF NOT EXISTS checked_at TIMESTAMPTZ;         -- last time Bakong was asked about it
ALTER TABLE payments ADD COLUMN IF NOT EXISTS note       TEXT;                -- why it failed, late payment, manual confirm…
CREATE INDEX IF NOT EXISTS ix_payments_order  ON payments (order_id);
CREATE INDEX IF NOT EXISTS ix_payments_status ON payments (status);
-- Bakong Open API allows 100 requests a day: calls are counted here (day in Phnom Penh time)
CREATE TABLE IF NOT EXISTS bakong_usage (
    day    DATE    PRIMARY KEY,
    calls  INTEGER NOT NULL DEFAULT 0
);
-- <<< khqr

-- >>> otp
-- Verification and reset codes: expiry for the verify code and a per-account wrong-try counter
-- (after 5 wrong tries the code is voided and the customer must ask for a new one).
ALTER TABLE users ADD COLUMN IF NOT EXISTS verify_expires_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verify_attempts   INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_attempts    INTEGER NOT NULL DEFAULT 0;
-- <<< otp

-- >>> emailci
-- Emails are case-insensitive: Dara@Gmail.com and dara@gmail.com are the same account.
-- The app already saves them in lower case; this cleans older rows and lets the database refuse
-- a second account that differs only by case. (The server checks for such pairs first.)
UPDATE users SET email = lower(trim(email)) WHERE email <> lower(trim(email));
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email_lower ON users (lower(email));
-- <<< emailci

-- >>> perf
-- Indexes for the product list and orders. product_variants(product_id), cart_items(user_id) and
-- wishlists(user_id) are already covered by their UNIQUE / PRIMARY KEY indexes.
CREATE INDEX IF NOT EXISTS ix_products_category    ON products (category_id);
CREATE INDEX IF NOT EXISTS ix_order_items_order    ON order_items (order_id);
CREATE INDEX IF NOT EXISTS ix_order_items_variant  ON order_items (variant_id);
-- <<< perf

-- >>> contentkey
-- Policy pages get a fixed name (slug) so the shop links to them: shipping, returns, privacy, store.
ALTER TABLE contents ADD COLUMN IF NOT EXISTS slug VARCHAR(40);
-- A slug is unique within its type (a banner can never block a policy page's name)
DROP INDEX IF EXISTS ux_contents_slug;
CREATE UNIQUE INDEX IF NOT EXISTS ux_contents_type_slug ON contents (type, slug) WHERE slug IS NOT NULL;
-- One-time starter data is remembered here, so it is added once and never again
CREATE TABLE IF NOT EXISTS schema_seeds (
    name      VARCHAR(60) PRIMARY KEY,
    added_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Starter policy pages: each missing slug is added once (a page the admin already has keeps its text;
-- a page the admin deletes later does not come back). Admins edit them in the dashboard.
INSERT INTO contents (type, slug, title_en, title_km, body_en, body_km, sort_order, is_active)
SELECT v.type, v.slug, v.title_en, v.title_km, v.body_en, v.body_km, v.sort_order, TRUE
FROM (VALUES
  ('POLICY', 'shipping', 'Shipping policy', 'គោលការណ៍ដឹកជញ្ជូន',
   'We deliver only within Phnom Penh, to all 14 khans, with our own deliverers. The delivery fee for your khan is shown at checkout, and delivery is free when your order reaches the free-delivery amount.',
   'យើងដឹកជញ្ជូនតែក្នុងរាជធានីភ្នំពេញប៉ុណ្ណោះ ទៅគ្រប់ខណ្ឌទាំង ១៤ ដោយអ្នកដឹករបស់ហាងផ្ទាល់។ ថ្លៃដឹកជញ្ជូនសម្រាប់ខណ្ឌរបស់អ្នកបង្ហាញនៅពេលទូទាត់ ហើយការដឹកជញ្ជូនឥតគិតថ្លៃ នៅពេលការបញ្ជាទិញរបស់អ្នកដល់ចំនួនទឹកប្រាក់ដែលបានកំណត់។',
   1),
  ('POLICY', 'returns', 'Exchange policy', 'គោលការណ៍ប្តូរទំនិញ',
   'We exchange an item free of charge only if we sent the wrong item (wrong size or colour) or the item arrived damaged. Please contact us on Telegram, Messenger or by phone within 2 days of delivery, with your order number and a photo of the item and its tags. Keep the item unworn, with its tags and packaging. Once we confirm the problem, our deliverer brings the correct item and collects the original one, at no cost to you. We cannot accept returns or exchanges for any other reason, including a change of mind or a size you chose that does not fit. If the item is out of stock, we will contact you to agree on a solution.',
   'យើងប្តូរទំនិញជូនដោយឥតគិតថ្លៃ តែក្នុងករណីដែលយើងផ្ញើទំនិញខុស (ខុសទំហំ ឬពណ៌) ឬទំនិញមកដល់ក្នុងស្ថានភាពខូចប៉ុណ្ណោះ។ សូមទាក់ទងមកយើងតាម Telegram, Messenger ឬទូរស័ព្ទ ក្នុងរយៈពេល ២ ថ្ងៃបន្ទាប់ពីទទួលបានទំនិញ ដោយភ្ជាប់លេខបញ្ជាទិញ និងរូបថតទំនិញ និងស្លាក។ សូមរក្សាទំនិញឲ្យនៅថ្មី មិនទាន់ពាក់ ហើយនៅមានស្លាក និងកញ្ចប់។ បន្ទាប់ពីយើងបញ្ជាក់បញ្ហារួច អ្នកដឹករបស់យើងនឹងយកទំនិញត្រឹមត្រូវមកជូន ហើយយកទំនិញដើមត្រឡប់វិញ ដោយអ្នកមិនចាំបាច់បង់ថ្លៃអ្វីទេ។ យើងមិនទទួលការប្តូរ ឬប្រគល់ទំនិញវិញដោយហេតុផលផ្សេងទៀតទេ រួមទាំងការប្តូរចិត្ត ឬទំហំដែលអ្នកបានជ្រើសរើសហើយមិនត្រូវ។ ប្រសិនបើទំនិញនោះអស់ពីស្តុក យើងនឹងទាក់ទងអ្នកដើម្បីរកដំណោះស្រាយជាមួយគ្នា។',
   2),
  ('POLICY', 'privacy', 'Privacy policy', 'គោលការណ៍ឯកជនភាព',
   'We only collect the details needed to process your order, such as your name, phone number, email and delivery address. We never sell your data. You can update or remove your saved details at any time from your account.',
   'យើងប្រមូលតែព័ត៌មានចាំបាច់សម្រាប់ដំណើរការការបញ្ជាទិញរបស់អ្នក ដូចជាឈ្មោះ លេខទូរស័ព្ទ អ៊ីមែល និងអាសយដ្ឋានដឹកជញ្ជូន។ យើងមិនលក់ទិន្នន័យរបស់អ្នកទេ។ អ្នកអាចកែប្រែ ឬលុបព័ត៌មានដែលបានរក្សាទុកបានគ្រប់ពេលពីគណនីរបស់អ្នក។',
   3),
  ('POLICY', 'store', 'Store info', 'ព័ត៌មានហាង',
   E'The Little Closet is an online boutique in Phnom Penh. We deliver across all 14 khans of Phnom Penh to your shared live location. We do not deliver outside Phnom Penh.\n\nOpening hours: 9:00 to 20:00, every day.\nContact: message us on Telegram or Facebook.',
   E'The Little Closet ជាហាងអនឡាញនៅភ្នំពេញ។ យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌក្នុងភ្នំពេញ ទៅទីតាំងដែលអ្នកចែករំលែក។ យើងមិនដឹកជញ្ជូនទៅក្រៅភ្នំពេញទេ។\n\nម៉ោងបើក៖ ៩:០០ ដល់ ២០:០០ រៀងរាល់ថ្ងៃ។\nទំនាក់ទំនង៖ ផ្ញើសារមកយើងតាម Telegram ឬ Facebook។',
   4)
) AS v(type, slug, title_en, title_km, body_en, body_km, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM schema_seeds WHERE name = 'policy-pages-v1')
ON CONFLICT (type, slug) WHERE slug IS NOT NULL DO NOTHING;
INSERT INTO schema_seeds (name) VALUES ('policy-pages-v1') ON CONFLICT (name) DO NOTHING;
-- <<< contentkey

-- >>> uploadfiles
-- Copies of uploaded photos and videos, only used on hosts that empty their disk (see services/uploadStore.js)
CREATE TABLE IF NOT EXISTS upload_files (
    name        VARCHAR(200) PRIMARY KEY,          -- products/abc.jpg
    data        BYTEA        NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- <<< uploadfiles

-- >>> kandal
-- Delivery to Kandal province. The fees are starting values: the admin changes them in Settings.
ALTER TABLE districts ADD COLUMN IF NOT EXISTS province VARCHAR(40) NOT NULL DEFAULT 'Phnom Penh';
INSERT INTO districts (name_en, name_km, province, delivery_fee_usd) VALUES
  ('Ta Khmau', 'តាខ្មៅ', 'Kandal', 3.00),
  ('Kandal Stueng', 'កណ្តាលស្ទឹង', 'Kandal', 4.00),
  ('Kien Svay', 'កៀនស្វាយ', 'Kandal', 4.00),
  ('Khsach Kandal', 'ខ្សាច់កណ្តាល', 'Kandal', 4.00),
  ('Lvea Aem', 'ល្វាឯម', 'Kandal', 4.00),
  ('Mukh Kampul', 'មុខកំពូល', 'Kandal', 4.00),
  ('Angk Snuol', 'អង្គស្នួល', 'Kandal', 4.00),
  ('Ponhea Lueu', 'ពញាឮ', 'Kandal', 4.00),
  ('S''ang', 'ស្អាង', 'Kandal', 4.00),
  ('Koh Thum', 'កោះធំ', 'Kandal', 5.00),
  ('Leuk Daek', 'លើកដែក', 'Kandal', 5.00)
ON CONFLICT DO NOTHING;
-- The starter policy pages said "Phnom Penh only". Only that sentence is changed, the rest of the page is kept.
UPDATE contents SET body_en = replace(body_en, 'We deliver only within Phnom Penh, to all 14 khans, with our own deliverers. The delivery fee for your khan is shown at checkout, and', 'We deliver in Phnom Penh (all 14 khans) and Kandal province, with our own deliverers. The delivery fee for your district is shown at checkout, and')
WHERE type = 'POLICY' AND slug = 'shipping' AND body_en LIKE '%We deliver only within Phnom Penh, to all 14 khans, with our own deliverers. The delivery fee for your khan is shown at checkout, and%';
UPDATE contents SET body_km = replace(body_km, 'យើងដឹកជញ្ជូនតែក្នុងរាជធានីភ្នំពេញប៉ុណ្ណោះ ទៅគ្រប់ខណ្ឌទាំង ១៤ ដោយអ្នកដឹករបស់ហាងផ្ទាល់។ ថ្លៃដឹកជញ្ជូនសម្រាប់ខណ្ឌរបស់អ្នក', 'យើងដឹកជញ្ជូនក្នុងរាជធានីភ្នំពេញ (គ្រប់ខណ្ឌទាំង ១៤) និងខេត្តកណ្តាល ដោយអ្នកដឹករបស់ហាងផ្ទាល់។ ថ្លៃដឹកជញ្ជូនសម្រាប់ខណ្ឌ ឬស្រុករបស់អ្នក')
WHERE type = 'POLICY' AND slug = 'shipping' AND body_km LIKE '%យើងដឹកជញ្ជូនតែក្នុងរាជធានីភ្នំពេញប៉ុណ្ណោះ ទៅគ្រប់ខណ្ឌទាំង ១៤ ដោយអ្នកដឹករបស់ហាងផ្ទាល់។ ថ្លៃដឹកជញ្ជូនសម្រាប់ខណ្ឌរបស់អ្នក%';
UPDATE contents SET body_en = replace(body_en, 'We deliver across all 14 khans of Phnom Penh to your shared live location. We do not deliver outside Phnom Penh.', 'We deliver across all 14 khans of Phnom Penh and in Kandal province, to your shared live location.')
WHERE type = 'POLICY' AND slug = 'store' AND body_en LIKE '%We deliver across all 14 khans of Phnom Penh to your shared live location. We do not deliver outside Phnom Penh.%';
UPDATE contents SET body_km = replace(body_km, 'យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌក្នុងភ្នំពេញ ទៅទីតាំងដែលអ្នកចែករំលែក។ យើងមិនដឹកជញ្ជូនទៅក្រៅភ្នំពេញទេ។', 'យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌក្នុងភ្នំពេញ និងក្នុងខេត្តកណ្តាល ទៅទីតាំងដែលអ្នកចែករំលែក។')
WHERE type = 'POLICY' AND slug = 'store' AND body_km LIKE '%យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌក្នុងភ្នំពេញ ទៅទីតាំងដែលអ្នកចែករំលែក។ យើងមិនដឹកជញ្ជូនទៅក្រៅភ្នំពេញទេ។%';
-- <<< kandal
