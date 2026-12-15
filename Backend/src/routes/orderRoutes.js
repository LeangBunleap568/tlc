const express = require('express');
const { requireAuth } = require('../middlewares/auth');

const { createOrder, myOrders, myOrder, cancelOrder, changeAddress } = require('../controllers/orderController');

const router = express.Router();

router.use(requireAuth);

router.post('/', createOrder);

router.get('/', myOrders);

router.get('/:orderNo', myOrder);

router.post('/:orderNo/cancel', cancelOrder);

router.put('/:orderNo/address', changeAddress);

module.exports = router;
