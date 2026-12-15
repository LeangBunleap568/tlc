const OrderModel = require('../models/orderModel');
const OrderService = require('../services/orderService');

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

module.exports = { createOrder, myOrders, myOrder, cancelOrder, changeAddress };
