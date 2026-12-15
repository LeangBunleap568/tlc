const db = require('../config/db');

// One product with its category slug, lowest variant price and all variants.
// Output keeps the old API shape:
// { id, code, name, name_km, cat, price, desc, desc_km, images, active, variants: [...] }
const SELECT_PRODUCT = `
  SELECT p.id::int AS id,
         p.slug            AS code,
         p.name_en         AS name,
         p.name_km,
         c.slug            AS cat,
         (SELECT MIN(COALESCE(v.sale_price, v.price))::float
            FROM product_variants v WHERE v.product_id = p.id) AS price,
         p.description_en  AS "desc",
         p.description_km  AS desc_km,
         p.images,
         p.is_active       AS active,
         COALESCE(
           (SELECT json_agg(json_build_object(
                     'id', v.id, 'sku', v.sku, 'size', v.size, 'color', v.color,
                     'price', v.price::float, 'sale_price', v.sale_price::float,
                     'stock', v.stock) ORDER BY v.id)
              FROM product_variants v WHERE v.product_id = p.id),
           '[]') AS variants
  FROM products p
  JOIN categories c ON c.id = p.category_id`;

// Filters (all optional). publicOnly hides hidden products and products in hidden categories.
async function findAll({ publicOnly = false, cat, size, color, min, max, q } = {}) {
  const { rows } = await db.query(
    SELECT_PRODUCT +
      ` WHERE ($1::boolean = FALSE OR (p.is_active AND c.is_active))
          AND ($2::text IS NULL OR c.slug = $2)
          AND ($3::text IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.size = $3 AND v.stock > 0))
          AND ($4::text IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND lower(v.color) = lower($4)))
          AND ($5::numeric IS NULL OR (SELECT MIN(COALESCE(v.sale_price, v.price)) FROM product_variants v WHERE v.product_id = p.id) >= $5)
          AND ($6::numeric IS NULL OR (SELECT MIN(COALESCE(v.sale_price, v.price)) FROM product_variants v WHERE v.product_id = p.id) <= $6)
          AND ($7::text IS NULL OR p.name_en ILIKE '%' || $7 || '%' OR p.name_km ILIKE '%' || $7 || '%')
        ORDER BY p.id`,
    [publicOnly, cat || null, size || null, color || null, min ?? null, max ?? null, q || null]
  );
  return rows;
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

  await client.query(
    'DELETE FROM product_variants WHERE product_id = $1 AND NOT (sku = ANY($2))',
    [productId, skus]
  );

  for (const v of variants) {
    const result = await client.query(
      `INSERT INTO product_variants (product_id, sku, size, color, price, sale_price, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (sku) DO UPDATE SET
         size = EXCLUDED.size, color = EXCLUDED.color, price = EXCLUDED.price,
         sale_price = EXCLUDED.sale_price, stock = EXCLUDED.stock
       WHERE product_variants.product_id = EXCLUDED.product_id`,
      [productId, v.sku, v.size, v.color, v.price ?? defaultPrice, v.sale_price ?? null, v.stock ?? 0]
    );

    // SKU already belongs to a different product
    if (result.rowCount === 0) {
      const err = new Error('SKU ' + v.sku + ' is already used by another product');
      err.status = 409;
      throw err;
    }
  }
}

// Runs several queries together: all succeed or none are saved
async function inTransaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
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
