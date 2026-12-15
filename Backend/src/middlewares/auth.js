const { verifyToken } = require('../utils/jwt');

// Reads "Authorization: Bearer <token>" and sets req.user = { id, role }.
// A missing or bad token is not an error here: req.user just stays empty.
function readUser(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';

  if (token) {
    try {
      const payload = verifyToken(token);
      req.user = { id: payload.id, role: payload.role };
    } catch (err) {
      req.user = null;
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
