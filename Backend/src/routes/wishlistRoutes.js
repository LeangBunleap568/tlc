const express = require('express');
const { requireAuth } = require('../middlewares/auth');

const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require('../controllers/wishlistController');

const router = express.Router();

// Signed-in users only
router.use(requireAuth);

router.get('/', getWishlist);

router.post('/:productId', addToWishlist);

router.delete('/:productId', removeFromWishlist);

module.exports = router;
