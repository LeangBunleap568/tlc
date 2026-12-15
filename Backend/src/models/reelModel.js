const db = require('../config/db');

// DB columns -> the JSON shape the API uses
// pid = product_id, dur = duration_sec, order = sort_order, video / cover = the file links.
// The JOIN means a reel is only ever returned while its product still exists.
const SELECT_REEL = `
  SELECT r.id::int           AS id,
         r.product_id::int   AS pid,
         p.slug              AS product_code,
         r.name,
         r.name_km,
         r.caption_en,
         r.caption_km,
         r.video_url         AS video,
         r.cover_url         AS cover,
         r.duration_sec      AS dur,
         r.sort_order        AS "order",
         r.visible
  FROM reels r
  JOIN products p ON p.id = r.product_id`;

// What shoppers see: visible reels on products that are still on sale
async function findPublic() {
  const { rows } = await db.query(
    SELECT_REEL + ' WHERE r.visible AND p.is_active ORDER BY r.sort_order, r.id'
  );
  return rows;
}

// What the admin sees: every reel, hidden ones too
async function findAll() {
  const { rows } = await db.query(SELECT_REEL + ' ORDER BY r.sort_order, r.id');
  return rows;
}

async function findById(id) {
  const { rows } = await db.query(SELECT_REEL + ' WHERE r.id = $1', [id]);
  return rows[0];
}

async function create(reel) {
  const { rows } = await db.query(
    `INSERT INTO reels (product_id, name, name_km, caption_en, caption_km,
                        video_url, cover_url, duration_sec, sort_order, visible)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      reel.pid,
      reel.name,
      reel.name_km,
      reel.caption_en,
      reel.caption_km,
      reel.video,
      reel.cover,
      reel.dur,
      reel.order,
      reel.visible,
    ]
  );
  return findById(rows[0].id);
}

// Only the fields that are sent are changed (COALESCE keeps the old value).
//
// The five optional texts need one more step. COALESCE cannot tell "not sent"
// from "make it empty", because both arrive as NULL. So for those columns:
//   not sent (NULL)   -> keep the old value
//   sent as ''        -> clear it (NULL in the database)
//   sent with text    -> use the new text
// (::text tells PostgreSQL what kind of value the parameter holds)
const clearable = (column, param) =>
  `CASE WHEN ${param}::text IS NULL THEN ${column} WHEN ${param}::text = '' THEN NULL ELSE ${param}::text END`;

async function update(id, data) {
  await db.query(
    `UPDATE reels SET
       product_id   = COALESCE($2, product_id),
       name         = COALESCE($3, name),
       name_km      = ${clearable('name_km', '$4')},
       caption_en   = ${clearable('caption_en', '$5')},
       caption_km   = ${clearable('caption_km', '$6')},
       video_url    = ${clearable('video_url', '$7')},
       cover_url    = ${clearable('cover_url', '$8')},
       duration_sec = COALESCE($9, duration_sec),
       sort_order   = COALESCE($10, sort_order),
       visible      = COALESCE($11, visible),
       updated_at   = now()
     WHERE id = $1`,
    [
      id,
      data.pid,
      data.name,
      data.name_km,
      data.caption_en,
      data.caption_km,
      data.video,
      data.cover,
      data.dur,
      data.order,
      data.visible,
    ]
  );
  return findById(id);
}

async function remove(id) {
  await db.query('DELETE FROM reels WHERE id = $1', [id]);
}

// New order: the first id in the list becomes sort_order 1, the second 2, and so on
async function setOrder(ids) {
  await db.query(
    `UPDATE reels SET sort_order = position.nr, updated_at = now()
     FROM unnest($1::int[]) WITH ORDINALITY AS position(id, nr)
     WHERE reels.id = position.id`,
    [ids]
  );
  return findAll();
}

// Before deleting a cover file: is any product photo or any other reel still using it?
async function coverUsedElsewhere(url, exceptReelId) {
  const { rows } = await db.query(
    `SELECT EXISTS (SELECT 1 FROM products WHERE $1 = ANY(images))
         OR EXISTS (SELECT 1 FROM reels WHERE cover_url = $1 AND id <> $2) AS used`,
    [url, exceptReelId]
  );
  return rows[0].used;
}

module.exports = {
  findPublic,
  findAll,
  findById,
  create,
  update,
  remove,
  setOrder,
  coverUsedElsewhere,
};
