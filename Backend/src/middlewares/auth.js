const { verifyToken } = require('../utils/jwt');
const db = require('../config/db');

// Reads "Authorization: Bearer <token>" and sets req.user = { id, role }.
// A missing or bad token is not an error here: req.user just stays empty.
// The role is read from the database on every request (not from the token), so an admin
// who is demoted or deleted loses access at once instead of when the 7-day token ends.
async function readUser(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  req.user = null;

  if (token) {
    let payload = null;
    try {
      payload = verifyToken(token);
    } catch (err) {
      payload = null;
    }
    const id = payload && Number(payload.id);
    if (Number.isInteger(id) && id > 0) {
      const { rows } = await db.query('SELECT id::int AS id, role FROM users WHERE id = $1', [id]);
      if (rows[0]) req.user = { id: rows[0].id, role: rows[0].role };
    }
  }

  next();
}

// Use on routes that need a signed-in user
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Please sign in first' });
  }
  next();
}

// Use on routes only an admin may call
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Please sign in first' });
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admins only' });
  }
  next();
}

module.exports = { readUser, requireAuth, requireAdmin };
