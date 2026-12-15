const db = require('../config/db');

// "owner" is { userId } for a signed-in user or { guestToken } for a guest
const ownerWhere = (owner, n) =>
  owner.userId ? { sql: 'c.user_id = $' + n, value: owner.userId } : { sql: 'c.guest_token = $' + n, value: owner.guestToken };

// Cart lines with the live price and stock of each variant
async function findItems(owner) {
  const w = ownerWhere(owner, 1);
  const { rows } = await db.query(
    `SELECT c.id::int AS id, c.quantity,
            v.id::int AS variant_id, v.sku, v.size, v.color, v.stock,
            COALESCE(v.sale_price, v.price)::float AS price,
            v.price::float AS original_price,
            p.id::int AS product_id, p.name_en, p.name_km, p.images[1] AS image,
            (v.is_active AND p.is_active AND cat.is_active) AS available
     FROM cart_items c
     JOIN product_variants v ON v.id = c.variant_id
     JOIN products p ON p.id = v.product_id
     JOIN categories cat ON cat.id = p.category_id
     WHERE ${w.sql}
     ORDER BY c.id`,
    [w.value]
  );
  return rows;
}

async function findVariant(variantId) {
  const { rows } = await db.query(
    `SELECT v.id::int AS id, v.stock, (v.is_active AND p.is_active AND cat.is_active) AS available
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     JOIN categories cat ON cat.id = p.category_id
     WHERE v.id = $1`,
    [variantId]
  );
  return rows[0];
}

async function findVariantIdBySku(sku) {
  const { rows } = await db.query('SELECT id::int AS id FROM product_variants WHERE sku = $1', [sku]);
  return rows[0] ? rows[0].id : null;
}

async function findLine(owner, variantId) {
  const w = ownerWhere(owner, 1);
  const { rows } = await db.query(
    `SELECT id::int AS id, quantity FROM cart_items c WHERE ${w.sql} AND variant_id = $2`,
    [w.value, variantId]
  );
  return rows[0];
}

async function findLineById(owner, id) {
  const w = ownerWhere(owner, 1);
  const { rows } = await db.query(
    `SELECT c.id::int AS id, c.quantity, c.variant_id::int AS variant_id FROM cart_items c WHERE ${w.sql} AND c.id = $2`,
    [w.value, id]
  );
  return rows[0];
}

async function insertLine(owner, variantId, quantity) {
  await db.query('INSERT INTO cart_items (user_id, guest_token, variant_id, quantity) VALUES ($1, $2, $3, $4)', [
    owner.userId || null,
    owner.userId ? null : owner.guestToken,
    variantId,
    quantity,
  ]);
}

async function setQuantity(id, quantity) {
  await db.query('UPDATE cart_items SET quantity = $2 WHERE id = $1', [id, quantity]);
}

async function removeLine(owner, id) {
  const w = ownerWhere(owner, 1);
  const result = await db.query(`DELETE FROM cart_items c WHERE ${w.sql} AND c.id = $2`, [w.value, id]);
  return result.rowCount;
}

async function clear(owner) {
  const w = ownerWhere(owner, 1);
  await db.query(`DELETE FROM cart_items c WHERE ${w.sql}`, [w.value]);
}

module.exports = {
  findItems,
  findVariant,
  findVariantIdBySku,
  findLine,
  findLineById,
  insertLine,
  setQuantity,
  removeLine,
  clear,
};
