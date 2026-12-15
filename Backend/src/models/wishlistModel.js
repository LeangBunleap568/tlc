const db = require('../config/db');

// One wishlist product: first image and the lowest variant price
const SELECT_WISHLIST_PRODUCT = `
  SELECT p.id::int AS id,
         p.slug,
         p.name_en,
         p.name_km,
         p.images[1] AS image,
         (SELECT MIN(COALESCE(v.sale_price, v.price))::float
            FROM product_variants v WHERE v.product_id = p.id) AS price
  FROM wishlists w
  JOIN products p ON p.id = w.product_id`;

async function findByUser(userId) {
  const { rows } = await db.query(
    SELECT_WISHLIST_PRODUCT + ' WHERE w.user_id = $1 ORDER BY p.id',
    [userId]
  );
  return rows;
}

async function findOne(userId, productId) {
  const { rows } = await db.query(
    SELECT_WISHLIST_PRODUCT + ' WHERE w.user_id = $1 AND w.product_id = $2',
    [userId, productId]
  );
  return rows[0];
}

async function productExists(productId) {
  const { rows } = await db.query('SELECT id FROM products WHERE id = $1', [productId]);
  return rows.length > 0;
}

// Adding the same product twice is not an error
async function add(userId, productId) {
  await db.query(
    `INSERT INTO wishlists (user_id, product_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, productId]
  );
  return findOne(userId, productId);
}

// Returns how many rows were deleted (0 = it was not in the wishlist)
async function remove(userId, productId) {
  const result = await db.query(
    'DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2',
    [userId, productId]
  );
  return result.rowCount;
}

module.exports = {
  findByUser,
  findOne,
  productExists,
  add,
  remove,
};
