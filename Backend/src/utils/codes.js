const crypto = require('node:crypto');

// 6-digit code for email verification and password reset
const makeCode = () => String(crypto.randomInt(100000, 1000000));

// Only a hash of the code is saved, so a database leak does not reveal codes
const hashCode = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

// Compare two hashes without leaking timing information
function sameHash(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

module.exports = { makeCode, hashCode, sameHash };
