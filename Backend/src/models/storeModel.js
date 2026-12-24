const db = require('../config/db');

// The shop has only one settings row (id = 1)
async function getSettings() {
  const bakong = require('../services/bakongClient');
  const { rows } = await db.query(
    `SELECT id, free_shipping_min_usd::float AS free_shipping_min_usd,
            usd_to_khr_rate::float AS usd_to_khr_rate,
            low_stock_threshold, telegram_url, messenger_url, phone,
            instagram_url, facebook_url, tiktok_url, youtube_url, x_url,
            pp_fee_usd::float AS pp_fee_usd,
            pay_timeout_min, pay_methods
     FROM settings
     WHERE id = 1`
  );
  // khqr_ready: Bakong settings in Backend/.env are complete (KHQR is offered only then)
  // pay_methods: only cash on delivery and KHQR are offered, even if an older value still lists "aba"
  if (!rows[0]) return rows[0];
  const methods = String(rows[0].pay_methods || '').split(',').map((m) => m.trim()).filter((m) => m === 'cod' || m === 'khqr');
  return Object.assign(rows[0], { pay_methods: methods.join(','), khqr_ready: bakong.isReady(), khqr_mode: bakong.mode() });
}

async function findDistricts() {
  const { rows } = await db.query(
    `SELECT id, name_en, name_km, province, delivery_fee_usd::float AS delivery_fee_usd
     FROM districts
     WHERE is_active = TRUE
     ORDER BY province DESC, name_en`
  );
  return rows;
}

// type is optional: NULL means every type
async function findContents(type) {
  const { rows } = await db.query(
    `SELECT id, type, slug, title_en, title_km, body_en, body_km, image_url, sort_order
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
