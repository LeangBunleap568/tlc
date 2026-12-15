const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const db = require('./config/db');
const { allowedOrigins } = require('./config/env');
const { readUser } = require('./middlewares/auth');
const { apiLimiter } = require('./middlewares/rateLimit');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const { UPLOAD_DIR } = require('./controllers/uploadController');

const app = express();

// Security headers (hides "X-Powered-By", blocks sniffing and clickjacking, ...)
app.use(helmet());

// Only our frontend may call the API from a browser (CLIENT_URL in .env)
app.use(cors({ origin: allowedOrigins(), allowedHeaders: ['Content-Type', 'Authorization', 'X-Guest-Token'] }));

// Read JSON from the request body (10mb so product photos sent as text fit)
app.use(express.json({ limit: '10mb' }));

// Slow down anyone sending too many requests
app.use('/api', apiLimiter);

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

// Errors (keep these last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
