const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const db = require('./config/db');
const { allowedOrigins } = require('./config/env');
const { readUser } = require('./middlewares/auth');
const { apiLimiter } = require('./middlewares/rateLimit');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const { UPLOAD_DIR, restoreMiddleware } = require('./services/uploadStore');
const { telegramWebhook } = require('./services/telegramLinkService');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Behind a host's proxy (Render, Railway, Nginx...) the real visitor IP is in X-Forwarded-For.
// Needed so the rate limits count each visitor, not the proxy.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

// Security headers (hides "X-Powered-By", blocks sniffing and clickjacking, ...)
// The content policy allows Google Fonts, uploaded media and local photo/video previews.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
  })
);

// Only our frontend may call the API from a browser (CLIENT_URL in .env)
app.use(
  cors({
    origin: allowedOrigins(),
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Guest-Token'],
    exposedHeaders: ['X-Total-Count'], // product paging total, readable by the shop page
  })
);

// Read JSON from the request body (10mb so product photos sent as text fit)
app.use(express.json({ limit: '10mb' }));

// Slow down anyone sending too many requests
app.use('/api', apiLimiter);

// Online, Telegram sends the bot's messages here (checked with a secret header)
app.post('/api/telegram/webhook', telegramWebhook);

// If the request has a login token, put the user in req.user
app.use(readUser);

// Health check: shows the database name and how many tables it has
app.get('/api/health', async (req, res) => {
  const { rows } = await db.query(
    `SELECT current_database() AS database,
            (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS tables`
  );
  res.json({ status: 'ok', ...rows[0] });
});

// Uploaded product photos and reel videos (public, read only). Other sites may show them too.
app.use(
  '/api/uploads',
  restoreMiddleware,
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: 'deny',
    maxAge: '7d',
    setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
  })
);

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/reels', require('./routes/reelRoutes'));
app.use('/api/store', require('./routes/storeRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/addresses', require('./routes/addressRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Production: this same server also serves the built website (Frontend/dist),
// so the shop and the API live on one address and no CORS setup is needed.
const FRONTEND_DIST = process.env.FRONTEND_DIST
  ? path.resolve(process.env.FRONTEND_DIST)
  : path.join(__dirname, '..', '..', 'Frontend', 'dist');
if (isProduction && fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
  // Built files have a hash in their name, so browsers may keep them for a long time
  app.use('/assets', express.static(path.join(FRONTEND_DIST, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(FRONTEND_DIST, { index: false }));
  // Every page link (/, /admin, /account, ...) gets the app; unknown /api links still get a 404
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// Errors (keep these last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
