const db = require('../config/db');

// One address with the name of its district
const SELECT_ADDRESS = `
  SELECT a.id::int AS id,
         a.recipient_name, a.phone, a.phone2,
         a.district_id,
         d.name_en AS district_name_en,
         d.name_km AS district_name_km,
         a.sangkat, a.street_detail, a.note,
         a.latitude::float  AS latitude,
         a.longitude::float AS longitude,
         a.is_default
  FROM addresses a
  JOIN districts d ON d.id = a.district_id`;

// Default address first, then oldest to newest
async function findByUser(userId) {
  const { rows } = await db.query(
    SELECT_ADDRESS + ' WHERE a.user_id = $1 ORDER BY a.is_default DESC, a.id',
    [userId]
  );
  return rows;
}

// user_id is always in the WHERE, so another user's address is simply "not found"
async function findById(userId, id) {
  const { rows } = await db.query(
    SELECT_ADDRESS + ' WHERE a.user_id = $1 AND a.id = $2',
    [userId, id]
  );
  return rows[0];
}

async function districtIsActive(districtId) {
  const { rows } = await db.query(
    'SELECT id FROM districts WHERE id = $1 AND is_active = TRUE',
    [districtId]
  );
  return rows.length > 0;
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

// Only one default per user
async function clearDefault(client, userId) {
  await client.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [userId]);
}

async function create(userId, data) {
  const id = await inTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT count(*)::int AS total FROM addresses WHERE user_id = $1',
      [userId]
    );

    // The user's first address is the default automatically
    const isDefault = rows[0].total === 0 || data.is_default === true;

    if (isDefault) {
      await clearDefault(client, userId);
    }

    const inserted = await client.query(
      `INSERT INTO addresses (user_id, recipient_name, phone, phone2, district_id,
                              sangkat, street_detail, note, latitude, longitude, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id`,
      [
        userId,
        data.recipient_name,
        data.phone,
        data.phone2 || null,
        data.district_id,
        data.sangkat,
        data.street_detail,
        data.note || null,
        data.latitude,
        data.longitude,
        isDefault,
      ]
    );

    return inserted.rows[0].id;
  });

  return findById(userId, id);
}

// Only the fields that are sent are changed (COALESCE keeps the old value).
// is_default is not changed here: use setDefault instead.
async function update(userId, id, data) {
  await db.query(
    `UPDATE addresses SET
       recipient_name = COALESCE($3, recipient_name),
       phone          = COALESCE($4, phone),
       phone2         = COALESCE($5, phone2),
       district_id    = COALESCE($6, district_id),
       sangkat        = COALESCE($7, sangkat),
       street_detail  = COALESCE($8, street_detail),
       note           = COALESCE($9, note),
       latitude       = COALESCE($10, latitude),
       longitude      = COALESCE($11, longitude)
     WHERE user_id = $1 AND id = $2`,
    [
      userId,
      id,
      data.recipient_name,
      data.phone,
      data.phone2,
      data.district_id,
      data.sangkat,
      data.street_detail,
      data.note,
      data.latitude,
      data.longitude,
    ]
  );
  return findById(userId, id);
}

async function remove(userId, id) {
  await db.query('DELETE FROM addresses WHERE user_id = $1 AND id = $2', [userId, id]);
}

// Unset the other addresses and set this one, together
async function setDefault(userId, id) {
  await inTransaction(async (client) => {
    await clearDefault(client, userId);
    await client.query(
      'UPDATE addresses SET is_default = TRUE WHERE user_id = $1 AND id = $2',
      [userId, id]
    );
  });
  return findById(userId, id);
}

module.exports = {
  findByUser,
  findById,
  districtIsActive,
  create,
  update,
  remove,
  setDefault,
};
