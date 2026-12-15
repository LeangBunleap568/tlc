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
            password_hash, verify_token, reset_token, reset_expires_at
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

async function setVerifyToken(id, tokenHash) {
  await db.query('UPDATE users SET verify_token = $2 WHERE id = $1', [id, tokenHash]);
}

async function markVerified(id) {
  await db.query('UPDATE users SET is_verified = TRUE, verify_token = NULL WHERE id = $1', [id]);
}

async function setResetToken(id, tokenHash, expiresAt) {
  await db.query('UPDATE users SET reset_token = $2, reset_expires_at = $3 WHERE id = $1', [id, tokenHash, expiresAt]);
}

// New password also removes any reset code
async function setPassword(id, passwordHash) {
  await db.query(
    'UPDATE users SET password_hash = $2, reset_token = NULL, reset_expires_at = NULL WHERE id = $1',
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
  setPassword,
  updateProfile,
  setTelegramChat,
  list,
  setRole,
  countAdmins,
};
