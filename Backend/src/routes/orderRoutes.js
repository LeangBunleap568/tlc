const express = require('express');
const { requireAuth } = require('../middlewares/auth');

const {
  createOrder,
  myOrders,
  myOrder,
  cancelOrder,
  changeAddress,
  payment,
  checkPayment,
  newQr,
  simulatePayment,
} = require('../controllers/orderController');

const router = express.Router();

router.use(requireAuth);

router.post('/', createOrder);

router.get('/', myOrders);

router.get('/:orderNo', myOrder);

router.post('/:orderNo/cancel', cancelOrder);

router.put('/:orderNo/address', changeAddress);

// KHQR payment of one order
router.get('/:orderNo/payment', payment);
router.post('/:orderNo/payment/check', checkPayment);
router.post('/:orderNo/payment/new-qr', newQr);
router.post('/:orderNo/payment/simulate', simulatePayment);

module.exports = router;
