require('dotenv').config({ quiet: true });
const path = require('node:path');
const db = require('./db');
const ProductModel = require('../models/productModel');

const PRODUCTS = require(path.join(__dirname, '..', '..', 'database', 'seed_products.json'));
const REELS = require(path.join(__dirname, '..', '..', 'database', 'seed_reels.json'));

// Adds the 8 demo products (with variants and photos) when the products table is empty
async function seedProducts() {
  const { rows } = await db.query('SELECT count(*)::int AS total FROM products');

  if (rows[0].total > 0) {
    console.log('Products already exist (' + rows[0].total + '). Nothing was added.');
    return;
  }

  for (const product of PRODUCTS) {
    await ProductModel.create(product);
    console.log('Added: ' + product.name);
  }
  console.log('Done: ' + PRODUCTS.length + ' products added.');
}

// Adds the demo Style Reels when the reels table is empty.
// Each reel finds its product by code (products.slug), never by id, because
// the database gives products a new id every time it is created from scratch.
async function seedReels() {
  const { rows } = await db.query('SELECT count(*)::int AS total FROM reels');

  if (rows[0].total > 0) {
    console.log('Reels already exist (' + rows[0].total + '). Nothing was added.');
    return;
  }

  let added = 0;
  for (const reel of REELS) {
    const result = await db.query(
      `INSERT INTO reels (product_id, name, name_km, caption_en, caption_km, duration_sec, sort_order)
       SELECT id, $2, $3, $4, $5, $6, $7 FROM products WHERE slug = $1`,
      [
        reel.product_code,
        reel.name,
        reel.name_km || null,
        reel.caption_en || null,
        reel.caption_km || null,
        reel.duration_sec || 15,
        reel.sort_order || 0,
      ]
    );

    if (result.rowCount === 0) {
      console.log('Skipped reel "' + reel.name + '": no product with code ' + reel.product_code);
    } else {
      added++;
      console.log('Added reel: ' + reel.name + ' -> ' + reel.product_code);
    }
  }
  console.log('Done: ' + added + ' reels added (videos are uploaded later in the admin panel).');
}

seedProducts()
  .then(seedReels)
  .catch((err) => {
    console.error('Seeding failed: ' + err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
