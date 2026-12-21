const OrderModel = require('../models/orderModel');
const OrderService = require('../services/orderService');
const PaymentService = require('../services/paymentService');

// POST /api/orders
async function createOrder(req, res) {
  const { order, created } = await OrderService.createOrder(req.user.id, req.body);
  res.status(created ? 201 : 200).json(order);
}

// GET /api/orders
async function myOrders(req, res) {
  res.json(await OrderModel.listByUser(req.user.id));
}

// GET /api/orders/:orderNo
async function myOrder(req, res) {
  const order = await OrderService.getForUser(req.user.id, req.params.orderNo);
  res.json(await OrderService.withLogs(order));
}

// POST /api/orders/:orderNo/cancel
async function cancelOrder(req, res) {
  res.json(await OrderService.cancelByCustomer(req.user.id, req.params.orderNo, req.body && req.body.reason));
}

// PUT /api/orders/:orderNo/address
async function changeAddress(req, res) {
  res.json(await OrderService.changeAddress(req.user.id, req.params.orderNo, req.body));
}

// GET /api/orders/:orderNo/payment — KHQR code, time left and payment status (no Bakong call)
async function payment(req, res) {
  res.json(await PaymentService.getForUser(req.user.id, req.params.orderNo));
}

// POST /api/orders/:orderNo/payment/check — "I have paid": asks Bakong now (at most every 20 s)
async function checkPayment(req, res) {
  res.json(await PaymentService.checkNow(req.user.id, req.params.orderNo));
}

// POST /api/orders/:orderNo/payment/new-qr — a new QR after a payment that did not match
async function newQr(req, res) {
  res.json(await PaymentService.newQr(req.user.id, req.params.orderNo));
}

// POST /api/orders/:orderNo/payment/simulate { result } — development only (BAKONG_MODE=mock)
async function simulatePayment(req, res) {
  res.json(await PaymentService.simulate(req.user.id, req.params.orderNo, String((req.body && req.body.result) || '')));
}

module.exports = { createOrder, myOrders, myOrder, cancelOrder, changeAddress, payment, checkPayment, newQr, simulatePayment };
