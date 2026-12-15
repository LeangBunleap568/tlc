const db = require('../config/db');

// The shop has only one settings row (id = 1)
async function getSettings() {
  const { rows } = await db.query(
    `SELECT id, free_shipping_min_usd::float AS free_shipping_min_usd,
            usd_to_khr_rate::float AS usd_to_khr_rate,
            low_stock_threshold, telegram_url, messenger_url, phone
     FROM settings
     WHERE id = 1`
  );
  return rows[0];
}

async function findDistricts() {
  const { rows } = await db.query(
    `SELECT id, name_en, name_km, delivery_fee_usd::float AS delivery_fee_usd
     FROM districts
     WHERE is_active = TRUE
     ORDER BY name_en`
  );
  return rows;
}

// type is optional: NULL means every type
async function findContents(type) {
  const { rows } = await db.query(
    `SELECT id, type, title_en, title_km, body_en, body_km, image_url, sort_order
     FROM contents
     WHERE is_active = TRUE AND ($1::text IS NULL OR type = $1)
     ORDER BY sort_order, id`,
    [type || null]
  );
  return rows;
}

module.exports = {
  getSettings,
  findDistricts,
  findContents,
};
