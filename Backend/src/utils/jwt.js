const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const EXPIRES_IN = '7d';

// If JWT_SECRET is empty, use a random one for this run only (everyone is signed out on restart)
let tempSecret = '';

function secret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;

  if (!tempSecret) {
    tempSecret = crypto.randomBytes(32).toString('hex');
    console.log('JWT_SECRET is empty in Backend/.env, so logins reset when the server restarts.');
  }
  return tempSecret;
}

// The token keeps only the user id and role
function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, secret(), { expiresIn: EXPIRES_IN });
}

function verifyToken(token) {
  return jwt.verify(token, secret());
}

module.exports = { signToken, verifyToken };
