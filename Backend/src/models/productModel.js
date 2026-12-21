const db = require('../config/db');
const { inTransaction } = require('../utils/transaction'); // retries on deadlock (utils/transaction.js)

// One product with its category slug, lowest variant price and all variants.
// Output keeps the old API shape:
// { id, code, name, name_km, cat, price, desc, desc_km, images, active, variants: [...] }
// The variants are read once per product (LATERAL) for both the lowest price and the list.
const SELECT_PRODUCT = `
  SELECT p.id::int AS id,
         p.slug            AS code,
         p.name_en         AS name,
         p.name_km,
         c.slug            AS cat,
         pv.price,
         p.description_en  AS "desc",
         p.description_km  AS desc_km,
         p.images,
         p.is_active       AS active,
         pv.variants
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN LATERAL (
    SELECT MIN(COALESCE(v.sale_price, v.price))::float AS price,
           COALESCE(json_agg(json_build_object(
                      'id', v.id, 'sku', v.sku, 'size', v.size, 'color', v.color,
                      'price', v.price::float, 'sale_price', v.sale_price::float,
                      'stock', v.stock) ORDER BY v.id), '[]') AS variants
    FROM product_variants v WHERE v.product_id = p.id
  ) pv ON TRUE`;

// Filters (all optional). publicOnly hides hidden products and products in hidden categories.
// Paging is optional: with limit (1-100) only that page is built and total counts all matches
// (one extra light query); without limit every match is returned (what the shop page uses today).
// Returns { rows, total }.
const MATCHES = `
  SELECT p.id
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN LATERAL (
    SELECT MIN(COALESCE(v.sale_price, v.price)) AS low FROM product_variants v WHERE v.product_id = p.id
  ) mp ON TRUE
  WHERE ($1::boolean = FALSE OR (p.is_active AND c.is_active))
    AND ($2::text IS NULL OR c.slug = $2)
    AND ($3::text IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.size = $3 AND v.stock > 0))
    AND ($4::text IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND lower(v.color) = lower($4)))
    AND ($5::numeric IS NULL OR mp.low >= $5)
    AND ($6::numeric IS NULL OR mp.low <= $6)
    AND ($7::text IS NULL OR p.name_en ILIKE '%' || $7 || '%' OR p.name_km ILIKE '%' || $7 || '%')`;

async function findAll({ publicOnly = false, cat, size, color, min, max, q, limit = null, offset = 0 } = {}) {
  const filters = [publicOnly, cat || null, size || null, color || null, min ?? null, max ?? null, q || null];
  const { rows } = await db.query(
    `WITH page AS (${MATCHES} ORDER BY p.id LIMIT $8 OFFSET $9)
     ${SELECT_PRODUCT} WHERE p.id IN (SELECT id FROM page) ORDER BY p.id`,
    [...filters, limit, offset]
  );
  if (limit === null) return { rows, total: rows.length };

  const count = await db.query(`SELECT count(*)::int AS total FROM (${MATCHES}) m`, filters);
  return { rows, total: count.rows[0].total };
}

async function findById(id, { publicOnly = false } = {}) {
  const { rows } = await db.query(
    SELECT_PRODUCT + ' WHERE p.id = $1 AND ($2::boolean = FALSE OR (p.is_active AND c.is_active))',
    [id, publicOnly]
  );
  return rows[0];
}

async function countByCategory(categoryId) {
  const { rows } = await db.query(
    `SELECT count(*)::int AS total
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE c.slug = $1`,
    [categoryId]
  );
  return rows[0].total;
}

// Replace a product's variants with the list sent (matched by SKU).
// A variant without its own price uses the product price.
async function saveVariants(client, productId, variants, defaultPrice) {
  const skus = variants.map((v) => v.sku);

  // Lock this product's variants in id order (same order as checkout) before changing any
  await client.query('SELECT id FROM product_variants WHERE product_id = $1 ORDER BY id FOR UPDATE', [productId]);

  await client.query(
    'DELETE FROM product_variants WHERE product_id = $1 AND NOT (sku = ANY($2))',
    [productId, skus]
  );

  for (const v of variants) {
    let stock = v.stock ?? 0;

    // Existing variant + the stock the form started from: apply only the admin's change
    // (stock_was → stock) on top of today's stock, so a form left open while customers
    // order cannot put sold items back on sale. Without stock_was the number is set as sent.
    if (v.stock_was !== undefined) {
      const { rows } = await client.query(
        'SELECT stock FROM product_variants WHERE sku = $1 AND product_id = $2 FOR UPDATE',
        [v.sku, productId]
      );
      if (rows[0]) {
        stock = rows[0].stock + (stock - v.stock_was);
        if (stock < 0) {
          const err = new Error(
            'Stock of ' + v.sku + ' changed while you were editing (now ' + rows[0].stock + '). Reload the product and try again.'
          );
          err.status = 409;
          throw err;
        }
      }
    }

    const result = await client.query(
      `INSERT INTO product_variants (product_id, sku, size, color, price, sale_price, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (sku) DO UPDATE SET
         size = EXCLUDED.size, color = EXCLUDED.color, price = EXCLUDED.price,
         sale_price = EXCLUDED.sale_price, stock = EXCLUDED.stock
       WHERE product_variants.product_id = EXCLUDED.product_id`,
      [productId, v.sku, v.size, v.color, v.price ?? defaultPrice, v.sale_price ?? null, stock]
    );

    // SKU already belongs to a different product
    if (result.rowCount === 0) {
      const err = new Error('SKU ' + v.sku + ' is already used by another product');
      err.status = 409;
      throw err;
    }
  }
}


async function create(data) {
  const id = await inTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO products (category_id, slug, name_en, name_km, description_en, description_km, images)
       VALUES ((SELECT id FROM categories WHERE slug = $1), $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [data.cat, data.code, data.name, data.name_km || data.name, data.desc, data.desc_km || null, data.images]
    );
    await saveVariants(client, rows[0].id, data.variants, data.price);
    return rows[0].id;
  });
  return findById(id);
}

async function update(id, data) {
  await inTransaction(async (client) => {
    await client.query(
      `UPDATE products SET
         category_id    = COALESCE((SELECT id FROM categories WHERE slug = $2), category_id),
         slug           = COALESCE($3, slug),
         name_en        = COALESCE($4, name_en),
         name_km        = COALESCE($5, name_km),
         description_en = COALESCE($6, description_en),
         description_km = COALESCE($7, description_km),
         images         = COALESCE($8, images),
         is_active      = COALESCE($9, is_active)
       WHERE id = $1`,
      [id, data.cat, data.code, data.name, data.name_km, data.desc, data.desc_km, data.images, data.active]
    );

    if (data.variants) {
      // Variants sent without a price keep the product's current price
      const current = await client.query('SELECT MIN(price) AS price FROM product_variants WHERE product_id = $1', [id]);
      await saveVariants(client, id, data.variants, data.price ?? current.rows[0].price);
    } else if (data.price !== undefined) {
      // New product price -> apply to all its variants
      await client.query('UPDATE product_variants SET price = $2 WHERE product_id = $1', [id, data.price]);
    }
  });
  return findById(id);
}

async function remove(id) {
  await db.query('DELETE FROM products WHERE id = $1', [id]);
}

module.exports = {
  findAll,
  findById,
  countByCategory,
  create,
  update,
  remove,
};
