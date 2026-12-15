const express = require('express');
const { requireAuth } = require('../middlewares/auth');

const { getCart, addItem, updateItem, removeItem, clearCart, mergeCart } = require('../controllers/cartController');

const router = express.Router();

router.get('/', getCart);

router.post('/merge', requireAuth, mergeCart);

router.post('/', addItem);

router.put('/:itemId', updateItem);

router.delete('/:itemId', removeItem);

router.delete('/', clearCart);

module.exports = router;
