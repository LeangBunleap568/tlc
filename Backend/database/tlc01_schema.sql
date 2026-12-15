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
    phone                  VARCHAR(32)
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
-- 4. districts — Phnom Penh khan + delivery fee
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