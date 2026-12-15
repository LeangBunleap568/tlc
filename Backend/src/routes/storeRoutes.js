const express = require('express');

const {
  getSettings,
  getDistricts,
  getContents,
} = require('../controllers/storeController');

const router = express.Router();

router.get('/settings', getSettings);

router.get('/districts', getDistricts);

router.get('/contents', getContents);

module.exports = router;
