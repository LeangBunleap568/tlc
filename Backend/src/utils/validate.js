const { httpError } = require('./httpError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Cambodian phone: 0xx xxx xxx or +855 xx xxx xxx (spaces, dashes and dots are ignored)
const PHONE_PATTERN = /^(\+?855|0)\d{8,9}$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const isEmail = (value) => EMAIL_PATTERN.test(text(value)) && text(value).length <= 255;

const isPhone = (value) => PHONE_PATTERN.test(text(value).replace(/[\s\-.()]/g, ''));

// Throws 400 when one of the fields is missing or empty
function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || text(String(body[f])) === '');
  if (missing.length) {
    throw httpError(400, missing.join(', ') + ' is required');
  }
}

// A whole number above 0 (for ids in the URL), otherwise 400
function toId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw httpError(400, name + ' must be a positive whole number');
  }
  return n;
}

// Cuts text to a maximum length so it always fits the database column
const limit = (value, max) => text(value).slice(0, max);

module.exports = { text, isEmail, isPhone, requireFields, toId, limit };
