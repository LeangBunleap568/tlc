const db = require('../config/db');

// One order in the shape the API returns (works for both customer and admin views)
const SELECT_ORDER = `
  SELECT o.id::int AS id, o.order_no, o.user_id::int AS user_id,
         u.full_name AS customer_name, u.email AS customer_email,
         o.status, o.payment_method, o.payment_status, o.payment_expires_at,
         o.subtotal::float AS subtotal, o.shipping_fee::float AS shipping_fee,
         o.total::float AS total, o.khr_rate::float AS khr_rate,
         o.recipient_name, o.phone, o.phone2,
         o.district_id, d.name_en AS district_name_en, d.name_km AS district_name_km,
         d.province AS district_province,
         o.sangkat, o.street_detail, o.address_note,
         o.latitude::float AS latitude, o.longitude::float AS longitude,
         o.deliverer_id, dl.full_name AS deliverer_name, dl.phone AS deliverer_phone,
         o.delivery_attempts, o.proof_photo_url, o.created_at,
         COALESCE(
           (SELECT json_agg(json_build_object(
                     'id', i.id, 'variant_id', i.variant_id, 'product_name', i.product_name,
                     'size', i.size, 'color', i.color, 'unit_price', i.unit_price::float,
                     'quantity', i.quantity,
                     'product_id', (SELECT v.product_id FROM product_variants v WHERE v.id = i.variant_id),
                     'sku', (SELECT v.sku FROM product_variants v WHERE v.id = i.variant_id)) ORDER BY i.id)
              FROM order_items i WHERE i.order_id = o.id), '[]') AS items
  FROM orders o
  JOIN users u ON u.id = o.user_id
  JOIN districts d ON d.id = o.district_id
  LEFT JOIN deliverers dl ON dl.id = o.deliverer_id`;

function withMap(order) {
  if (!order) return order;
  return Object.assign(order, {
    // Opens Google Maps with directions from where the reader is to the customer's pin
    map_url: 'https://www.google.com/maps/dir/?api=1&destination=' + order.latitude + ',' + order.longitude,
  });
}

async function findByNo(orderNo, client = db) {
  const { rows } = await client.query(SELECT_ORDER + ' WHERE o.order_no = $1', [orderNo]);
  return withMap(rows[0]);
}

async function findByUserAndKey(userId, key, client = db) {
  const { rows } = await client.query(SELECT_ORDER + ' WHERE o.user_id = $1 AND o.idempotency_key = $2', [userId, key]);
  return withMap(rows[0]);
}

async function keyExists(key, client = db) {
  const { rows } = await client.query('SELECT 1 FROM orders WHERE idempotency_key = $1', [key]);
  return rows.length > 0;
}

async function listByUser(userId) {
  const { rows } = await db.query(SELECT_ORDER + ' WHERE o.user_id = $1 ORDER BY o.id DESC', [userId]);
  return rows.map(withMap);
}

async function listAll({ status, q, limit = 50, offset = 0 }) {
  const { rows } = await db.query(
    SELECT_ORDER +
      ` WHERE ($1::order_status IS NULL OR o.status = $1)
          AND ($2::text IS NULL OR o.order_no ILIKE '%' || $2 || '%' OR o.recipient_name ILIKE '%' || $2 || '%'
               OR o.phone ILIKE '%' || $2 || '%')
        ORDER BY o.id DESC LIMIT $3 OFFSET $4`,
    [status || null, q || null, limit, offset]
  );
  return rows.map(withMap);
}

async function logsFor(orderId) {
  const { rows } = await db.query(
    `SELECT l.log_type, l.from_value, l.to_value, l.note, l.created_at, u.full_name AS changed_by_name
     FROM order_logs l LEFT JOIN users u ON u.id = l.changed_by
     WHERE l.order_id = $1 ORDER BY l.id`,
    [orderId]
  );
  return rows;
}

async function addLog(client, orderId, { type = 'ORDER', from = null, to, by = null, note = null }) {
  await client.query(
    'INSERT INTO order_logs (order_id, log_type, from_value, to_value, changed_by, note) VALUES ($1, $2, $3, $4, $5, $6)',
    [orderId, type, from, to, by, note]
  );
}

// Puts the items of an order back into stock (variants that were deleted are skipped)
async function restock(client, orderId) {
  // Lock the rows in id order first (same order as checkout) so they cannot deadlock
  await client.query(
    `SELECT v.id FROM product_variants v JOIN order_items i ON i.variant_id = v.id
     WHERE i.order_id = $1 ORDER BY v.id FOR UPDATE OF v`,
    [orderId]
  );
  await client.query(
    `UPDATE product_variants v SET stock = v.stock + i.quantity
     FROM order_items i WHERE i.order_id = $1 AND i.variant_id = v.id`,
    [orderId]
  );
}

module.exports = { findByNo, findByUserAndKey, keyExists, listByUser, listAll, logsFor, addLog, restock };
