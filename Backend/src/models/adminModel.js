const db = require('../config/db');

// ---------- Dashboard and reports ----------
async function dashboard() {
  const { rows } = await db.query(`
    SELECT
      (SELECT json_object_agg(status, n) FROM (SELECT status, count(*)::int AS n FROM orders GROUP BY status) s) AS orders_by_status,
      (SELECT count(*)::int FROM orders WHERE created_at >= date_trunc('day', now())) AS orders_today,
      (SELECT COALESCE(sum(total), 0)::float FROM orders WHERE status = 'DELIVERED' AND created_at >= date_trunc('day', now())) AS revenue_today,
      (SELECT COALESCE(sum(total), 0)::float FROM orders WHERE status = 'DELIVERED' AND created_at >= date_trunc('month', now())) AS revenue_month,
      (SELECT count(*)::int FROM users WHERE role = 'CUSTOMER') AS customers`);
  return Object.assign(rows[0], { orders_by_status: rows[0].orders_by_status || {}, low_stock: await lowStock() });
}

async function lowStock() {
  const { rows } = await db.query(`
    SELECT v.id::int AS variant_id, v.sku, v.size, v.color, v.stock, p.id::int AS product_id, p.name_en
    FROM product_variants v JOIN products p ON p.id = v.product_id
    WHERE v.is_active AND p.is_active AND v.stock <= (SELECT low_stock_threshold FROM settings WHERE id = 1)
    ORDER BY v.stock, p.name_en`);
  return rows;
}

// Revenue counts DELIVERED orders only
async function revenueByDay(from, to) {
  const { rows } = await db.query(
    `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS orders, sum(total)::float AS revenue
     FROM orders WHERE status = 'DELIVERED' AND created_at >= $1 AND created_at < $2::date + 1
     GROUP BY 1 ORDER BY 1`,
    [from, to]
  );
  return rows;
}

async function revenueByMonth(from, to) {
  const { rows } = await db.query(
    `SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month, count(*)::int AS orders, sum(total)::float AS revenue
     FROM orders WHERE status = 'DELIVERED' AND created_at >= $1 AND created_at < $2::date + 1
     GROUP BY 1 ORDER BY 1`,
    [from, to]
  );
  return rows;
}

async function bestSellers(from, to) {
  const { rows } = await db.query(
    `SELECT i.product_name, sum(i.quantity)::int AS quantity, sum(i.quantity * i.unit_price)::float AS sales
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status <> 'CANCELLED' AND o.created_at >= $1 AND o.created_at < $2::date + 1
     GROUP BY i.product_name ORDER BY quantity DESC LIMIT 10`,
    [from, to]
  );
  return rows;
}

async function ordersForCsv(from, to) {
  const { rows } = await db.query(
    `SELECT o.order_no, to_char(o.created_at, 'YYYY-MM-DD HH24:MI') AS created, o.status, o.payment_method,
            o.payment_status, o.recipient_name, o.phone, d.name_en AS district, o.subtotal::float AS subtotal,
            o.shipping_fee::float AS shipping_fee, o.total::float AS total
     FROM orders o JOIN districts d ON d.id = o.district_id
     WHERE o.created_at >= $1 AND o.created_at < $2::date + 1 ORDER BY o.id`,
    [from, to]
  );
  return rows;
}

// ---------- Deliverers ----------
const DELIVERER =
  'SELECT id, full_name, phone, telegram, is_active, telegram_chat_id IS NOT NULL AS telegram_connected FROM deliverers';

async function listDeliverers() {
  return (await db.query(DELIVERER + ' ORDER BY is_active DESC, full_name')).rows;
}

async function findDeliverer(id) {
  return (await db.query(DELIVERER + ' WHERE id = $1', [id])).rows[0];
}

async function createDeliverer(d) {
  const { rows } = await db.query(
    'INSERT INTO deliverers (full_name, phone, telegram) VALUES ($1, $2, $3) RETURNING id',
    [d.full_name, d.phone, d.telegram]
  );
  return findDeliverer(rows[0].id);
}

async function updateDeliverer(id, d) {
  await db.query(
    `UPDATE deliverers SET full_name = COALESCE($2, full_name), phone = COALESCE($3, phone),
            telegram = COALESCE($4, telegram), is_active = COALESCE($5, is_active)
     WHERE id = $1`,
    [id, d.full_name, d.phone, d.telegram, d.is_active]
  );
  return findDeliverer(id);
}

async function setDelivererTelegram(id, chatId) {
  await db.query('UPDATE deliverers SET telegram_chat_id = $2 WHERE id = $1', [id, chatId]);
  return findDeliverer(id);
}

async function delivererInUse(id) {
  return (await db.query('SELECT 1 FROM orders WHERE deliverer_id = $1 LIMIT 1', [id])).rows.length > 0;
}

async function deleteDeliverer(id) {
  await db.query('DELETE FROM deliverers WHERE id = $1', [id]);
}

// ---------- Settings, districts, contents, stock ----------
async function updateSettings(s) {
  await db.query(
    `UPDATE settings SET
       free_shipping_min_usd = COALESCE($1, free_shipping_min_usd),
       usd_to_khr_rate       = COALESCE($2, usd_to_khr_rate),
       low_stock_threshold   = COALESCE($3, low_stock_threshold),
       telegram_url          = COALESCE($4, telegram_url),
       messenger_url         = COALESCE($5, messenger_url),
       phone                 = COALESCE($6, phone),
       instagram_url         = COALESCE($7, instagram_url),
       facebook_url          = COALESCE($8, facebook_url),
       tiktok_url            = COALESCE($9, tiktok_url),
       youtube_url           = COALESCE($10, youtube_url),
       x_url                 = COALESCE($11, x_url),
       pp_fee_usd            = COALESCE($12, pp_fee_usd),
       pay_timeout_min       = COALESCE($13, pay_timeout_min),
       pay_methods           = COALESCE($14, pay_methods)
     WHERE id = 1`,
    [
      s.free_shipping_min_usd,
      s.usd_to_khr_rate,
      s.low_stock_threshold,
      s.telegram_url,
      s.messenger_url,
      s.phone,
      s.instagram_url,
      s.facebook_url,
      s.tiktok_url,
      s.youtube_url,
      s.x_url,
      s.pp_fee_usd,
      s.pay_timeout_min,
      s.pay_methods,
    ]
  );
}

async function listAllDistricts() {
  return (
    await db.query(
      'SELECT id, name_en, name_km, province, delivery_fee_usd::float AS delivery_fee_usd, is_active FROM districts ORDER BY province DESC, name_en'
    )
  ).rows;
}

async function updateDistrict(id, d) {
  const { rowCount } = await db.query(
    `UPDATE districts SET delivery_fee_usd = COALESCE($2, delivery_fee_usd), is_active = COALESCE($3, is_active)
     WHERE id = $1`,
    [id, d.delivery_fee_usd, d.is_active]
  );
  return rowCount;
}

const CONTENT = 'SELECT id, type, slug, title_en, title_km, body_en, body_km, image_url, sort_order, is_active FROM contents';

async function listContents() {
  return (await db.query(CONTENT + ' ORDER BY type, sort_order, id')).rows;
}

async function findContent(id) {
  return (await db.query(CONTENT + ' WHERE id = $1', [id])).rows[0];
}

async function createContent(c) {
  const { rows } = await db.query(
    `INSERT INTO contents (type, title_en, title_km, body_en, body_km, image_url, sort_order, is_active, slug)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [c.type, c.title_en, c.title_km, c.body_en, c.body_km, c.image_url, c.sort_order, c.is_active, c.slug ?? null]
  );
  return findContent(rows[0].id);
}

async function updateContent(id, c) {
  await db.query(
    `UPDATE contents SET title_en = COALESCE($2, title_en), title_km = COALESCE($3, title_km),
            body_en = COALESCE($4, body_en), body_km = COALESCE($5, body_km), image_url = COALESCE($6, image_url),
            sort_order = COALESCE($7, sort_order), is_active = COALESCE($8, is_active),
            slug = CASE WHEN $9::boolean THEN $10 ELSE slug END
     WHERE id = $1`,
    [id, c.title_en, c.title_km, c.body_en, c.body_km, c.image_url, c.sort_order, c.is_active, c.slug !== undefined, c.slug ?? null]
  );
  return findContent(id);
}

async function deleteContent(id) {
  return (await db.query('DELETE FROM contents WHERE id = $1', [id])).rowCount;
}

async function setStock(variantId, stock) {
  const { rows } = await db.query(
    'UPDATE product_variants SET stock = $2 WHERE id = $1 RETURNING id::int AS id, sku, stock',
    [variantId, stock]
  );
  return rows[0];
}

module.exports = {
  dashboard,
  lowStock,
  revenueByDay,
  revenueByMonth,
  bestSellers,
  ordersForCsv,
  listDeliverers,
  findDeliverer,
  createDeliverer,
  updateDeliverer,
  delivererInUse,
  setDelivererTelegram,
  deleteDeliverer,
  updateSettings,
  listAllDistricts,
  updateDistrict,
  listContents,
  findContent,
  createContent,
  updateContent,
  deleteContent,
  setStock,
};
