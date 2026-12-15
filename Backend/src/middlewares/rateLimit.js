const { rateLimit } = require('express-rate-limit');

const message = { message: 'Too many attempts. Please wait a few minutes and try again.' };

// Login, register, codes: 20 tries per 15 minutes per IP (stops password guessing)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message });

// Everything else: 600 requests per 5 minutes per IP (product photos are not counted)
const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message,
  skip: (req) => req.method === 'GET' && req.path.startsWith('/uploads/'),
});

module.exports = { authLimiter, apiLimiter };
