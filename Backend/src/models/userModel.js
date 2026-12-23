const db = require('../config/db');

// Safe user fields only (never send password_hash or tokens to the frontend)
const SELECT_USER = `
  SELECT id::int AS id, full_name AS name, email, role, is_verified, language,
         telegram_chat_id::text AS telegram_chat_id, created_at
  FROM users`;

async function findById(id) {
  const { rows } = await db.query(SELECT_USER + ' WHERE id = $1', [id]);
  return rows[0];
}

// Includes password hash and token hashes: only for auth checks, never sent out
async function findSecretByEmail(email) {
  const { rows } = await db.query(
    `SELECT id::int AS id, full_name AS name, email, role, is_verified, language,
            password_hash, verify_token, verify_expires_at, verify_attempts,
            reset_token, reset_expires_at, reset_attempts
     FROM users WHERE lower(email) = lower($1)`,
    [email]
  );
  return rows[0];
}

async function findSecretById(id) {
  const { rows } = await db.query('SELECT id::int AS id, password_hash FROM users WHERE id = $1', [id]);
  return rows[0];
}

async function create({ name, email, passwordHash, role = 'CUSTOMER', isVerified = false, verifyToken = null }) {
  const { rows } = await db.query(
    `INSERT INTO users (full_name, email, password_hash, role, is_verified, verify_token)
     VALUES ($1, lower($2), $3, $4, $5, $6)
     RETURNING id`,
    [name, email, passwordHash, role, isVerified, verifyToken]
  );
  return findById(rows[0].id);
}

// New verify code: wrong-try counter starts again
async function setVerifyToken(id, tokenHash, expiresAt) {
  await db.query(
    'UPDATE users SET verify_token = $2, verify_expires_at = $3, verify_attempts = 0 WHERE id = $1',
    [id, tokenHash, expiresAt]
  );
}

async function markVerified(id) {
  await db.query(
    'UPDATE users SET is_verified = TRUE, verify_token = NULL, verify_expires_at = NULL, verify_attempts = 0 WHERE id = $1',
    [id]
  );
}

async function setResetToken(id, tokenHash, expiresAt) {
  await db.query(
    'UPDATE users SET reset_token = $2, reset_expires_at = $3, reset_attempts = 0 WHERE id = $1',
    [id, tokenHash, expiresAt]
  );
}

// One wrong code. Counts in one statement (safe when many tries arrive at once) and voids the
// code when the limit is reached, so it can no longer be guessed. Returns the new count.
async function addWrongCode(id, kind, maxTries) {
  const sql =
    kind === 'reset'
      ? `UPDATE users SET reset_attempts = reset_attempts + 1,
                reset_token = CASE WHEN reset_attempts + 1 >= $2 THEN NULL ELSE reset_token END
         WHERE id = $1 RETURNING reset_attempts AS n`
      : `UPDATE users SET verify_attempts = verify_attempts + 1,
                verify_token = CASE WHEN verify_attempts + 1 >= $2 THEN NULL ELSE verify_token END
         WHERE id = $1 RETURNING verify_attempts AS n`;
  const { rows } = await db.query(sql, [id, maxTries]);
  return rows[0] ? rows[0].n : maxTries;
}

// New password also removes any reset code
async function setPassword(id, passwordHash) {
  await db.query(
    'UPDATE users SET password_hash = $2, reset_token = NULL, reset_expires_at = NULL, reset_attempts = 0 WHERE id = $1',
    [id, passwordHash]
  );
}

// Only the fields that are sent are changed
async function updateProfile(id, data) {
  await db.query(
    `UPDATE users SET
       full_name = COALESCE($2, full_name),
       language  = COALESCE($3, language)
     WHERE id = $1`,
    [id, data.name, data.language]
  );
  return findById(id);
}

// null removes the link
async function setTelegramChat(id, chatId) {
  await db.query('UPDATE users SET telegram_chat_id = $2 WHERE id = $1', [id, chatId]);
}

// Disconnects this Telegram from the account that has it. Returns true when there was one.
async function clearTelegramChat(chatId) {
  const { rowCount } = await db.query('UPDATE users SET telegram_chat_id = NULL WHERE telegram_chat_id = $1', [chatId]);
  return rowCount > 0;
}

async function list({ q, role }) {
  const { rows } = await db.query(
    SELECT_USER +
      ` WHERE ($1::text IS NULL OR full_name ILIKE '%' || $1 || '%' OR email ILIKE '%' || $1 || '%')
          AND ($2::user_role IS NULL OR role = $2)
        ORDER BY id`,
    [q || null, role || null]
  );
  return rows;
}

async function setRole(id, role) {
  await db.query('UPDATE users SET role = $2 WHERE id = $1', [id, role]);
  return findById(id);
}

// Also deletes the user's cart, wishlist and saved addresses (ON DELETE CASCADE).
// The database refuses (error 23503) when the user has orders or worked on orders.
async function remove(id) {
  const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id]);
  return rowCount > 0;
}

async function countAdmins() {
  const { rows } = await db.query("SELECT count(*)::int AS total FROM users WHERE role = 'ADMIN'");
  return rows[0].total;
}

module.exports = {
  findById,
  findSecretByEmail,
  findSecretById,
  create,
  setVerifyToken,
  markVerified,
  setResetToken,
  addWrongCode,
  setPassword,
  updateProfile,
  setTelegramChat,
  clearTelegramChat,
  list,
  setRole,
  remove,
  countAdmins,
};
