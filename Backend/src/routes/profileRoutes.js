const express = require('express');
const { requireAuth } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimit');

const {
  getProfile,
  updateProfile,
  changePassword,
  telegramLink,
  telegramUnlink,
} = require('../controllers/profileController');

const router = express.Router();

router.use(requireAuth);

router.get('/', getProfile);

router.put('/', updateProfile);

router.put('/password', authLimiter, changePassword);

router.post('/telegram', telegramLink);

router.delete('/telegram', telegramUnlink);

module.exports = router;
