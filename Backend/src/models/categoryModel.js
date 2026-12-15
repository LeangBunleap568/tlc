const db = require('../config/db');

// DB columns -> the JSON shape the API already uses
// id = slug ('tops'), en / km = names, order = sort_order, active, img
const SELECT_CATEGORY = `
  SELECT slug AS id, name_en AS en, name_km AS km,
         sort_order AS "order", is_active AS active, image_url AS img
  FROM categories`;

async function findAll() {
  const { rows } = await db.query(SELECT_CATEGORY + ' ORDER BY sort_order, id');
  return rows;
}

async function findById(id) {
  const { rows } = await db.query(SELECT_CATEGORY + ' WHERE slug = $1', [id]);
  return rows[0];
}

async function create(category) {
  await db.query(
    `INSERT INTO categories (slug, name_en, name_km, sort_order, is_active, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [category.id, category.en, category.km, category.order, category.active, category.img]
  );
  return findById(category.id);
}

// Only the fields that are sent are changed (COALESCE keeps the old value)
async function update(id, data) {
  await db.query(
    `UPDATE categories SET
       name_en    = COALESCE($2, name_en),
       name_km    = COALESCE($3, name_km),
       sort_order = COALESCE($4, sort_order),
       is_active  = COALESCE($5, is_active),
       image_url  = COALESCE($6, image_url)
     WHERE slug = $1`,
    [id, data.en, data.km, data.order, data.active, data.img]
  );
  return findById(id);
}

async function remove(id) {
  await db.query('DELETE FROM categories WHERE slug = $1', [id]);
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};
