const express = require('express');
const { getPublicReels } = require('../controllers/reelController');

const router = express.Router();

// Public: the Style Reels shown on the shop page. Admin reel routes live in adminRoutes.js
router.get('/', getPublicReels);

module.exports = router;
