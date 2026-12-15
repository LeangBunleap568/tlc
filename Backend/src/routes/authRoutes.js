const express = require('express');
const { requireAuth } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimit');

const {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  checkResetCode,
  resetPassword,
  me,
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', authLimiter, register);

router.post('/login', authLimiter, login);

router.post('/verify-email', authLimiter, verifyEmail);

router.post('/resend-verification', authLimiter, resendVerification);

router.post('/forgot-password', authLimiter, forgotPassword);

router.post('/check-reset-code', authLimiter, checkResetCode);

router.post('/reset-password', authLimiter, resetPassword);

router.get('/me', requireAuth, me);

module.exports = router;
