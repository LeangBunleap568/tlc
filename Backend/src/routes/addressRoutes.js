const express = require('express');
const { requireAuth } = require('../middlewares/auth');

const {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} = require('../controllers/addressController');

const router = express.Router();

// Signed-in users only
router.use(requireAuth);

router.get('/', getAddresses);

router.post('/', createAddress);

router.put('/:id/default', setDefaultAddress);

router.put('/:id', updateAddress);

router.delete('/:id', deleteAddress);

module.exports = router;
