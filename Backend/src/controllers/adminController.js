const AdminModel = require('../models/adminModel');
const OrderModel = require('../models/orderModel');
const UserModel = require('../models/userModel');
const OrderService = require('../services/orderService');
const PaymentService = require('../services/paymentService');
const { httpError } = require('../utils/httpError');
const { limit, isPhone, toId, requireFields, isMediaLink } = require('../utils/validate');
const { botUsername, createDelivererLinkCode } = require('../services/telegramLinkService');

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ORDER_STATUSES = ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PACKING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

// ?from=YYYY-MM-DD&to=YYYY-MM-DD (default: the last 30 days)
function dateRange(query) {
  const to = DATE.test(query.to || '') ? query.to : new Date().toISOString().slice(0, 10);
  const from = DATE.test(query.from || '') ? query.from : new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
  return { from, to };
}

// A number in a range, or undefined when not sent. Bad values -> 400.
function optionalNumber(value, name, min, max) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw httpError(400, name + ' must be between ' + min + ' and ' + max);
  return n;
}

function optionalBool(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') throw httpError(400, name + ' must be true or false');
  return value;
}

// ---------- Dashboard and reports ----------
async function dashboard(req, res) {
  res.json(await AdminModel.dashboard());
}

async function reports(req, res) {
  const { from, to } = dateRange(req.query);
  res.json({
    from,
    to,
    revenue_by_day: await AdminModel.revenueByDay(from, to),
    revenue_by_month: await AdminModel.revenueByMonth(from, to),
    best_sellers: await AdminModel.bestSellers(from, to),
    low_stock: await AdminModel.lowStock(),
  });
}

// A cell that starts with = + - @ could run as a formula in Excel, so it gets a ' in front
function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

async function ordersCsv(req, res) {
  const { from, to } = dateRange(req.query);
  const rows = await AdminModel.ordersForCsv(from, to);
  const columns = ['order_no', 'created', 'status', 'payment_method', 'payment_status', 'recipient_name', 'phone', 'district', 'subtotal', 'shipping_fee', 'total'];
  const csv = [columns.join(',')].concat(rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))).join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="orders-' + from + '-to-' + to + '.csv"');
  res.send('﻿' + csv);
}

// ---------- Orders ----------
async function listOrders(req, res) {
  const status = req.query.status ? String(req.query.status).toUpperCase() : null;
  if (status && !ORDER_STATUSES.includes(status)) return res.status(400).json({ message: 'Unknown status' });
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
  res.json(await OrderModel.listAll({ status, q: limit(req.query.q, 100) || null, limit: size, offset: (page - 1) * size }));
}

async function getOrder(req, res) {
  res.json(await OrderService.withLogs(await OrderService.getAny(req.params.orderNo)));
}

async function changeOrderStatus(req, res) {
  requireFields(req.body, ['status']);
  res.json(await OrderService.changeStatus(req.user.id, req.params.orderNo, String(req.body.status).toUpperCase(), req.body.note));
}

async function assignDeliverer(req, res) {
  requireFields(req.body, ['deliverer_id']);
  res.json(await OrderService.assignDeliverer(req.user.id, req.params.orderNo, req.body.deliverer_id));
}

async function deliveryFailed(req, res) {
  res.json(await OrderService.deliveryFailed(req.user.id, req.params.orderNo, req.body && req.body.note));
}

async function setProof(req, res) {
  res.json(await OrderService.setProof(req.user.id, req.params.orderNo, req.body && req.body.proof_photo_url));
}

// ---------- KHQR payments ----------
// POST /api/admin/orders/:orderNo/payment/confirm { bank_ref, note } — money seen in the bank app
async function confirmPayment(req, res) {
  const b = req.body || {};
  res.json(await PaymentService.confirmByAdmin(req.user.id, req.params.orderNo, b.bank_ref, b.note));
}

// POST /api/admin/orders/:orderNo/payment/refund { note } — money sent back by hand
async function refundPayment(req, res) {
  res.json(await PaymentService.refundByAdmin(req.user.id, req.params.orderNo, req.body && req.body.note));
}

// GET /api/admin/payments/bakong — BAKONG_MODE and today's Bakong calls (limit 100 a day)
async function bakongStatus(req, res) {
  res.json(await PaymentService.bakongStatus());
}

// ---------- Deliverers ----------
function readDeliverer(body, creating) {
  if (creating) requireFields(body, ['full_name', 'phone']);
  if (body.phone !== undefined && !isPhone(body.phone)) throw httpError(400, 'phone must be a Cambodian number');
  return {
    full_name: body.full_name === undefined ? undefined : limit(body.full_name, 120),
    phone: body.phone === undefined ? undefined : limit(body.phone, 32),
    telegram: body.telegram === undefined ? undefined : limit(body.telegram, 64) || null,
    is_active: optionalBool(body.is_active, 'is_active'),
  };
}

async function listDeliverers(req, res) {
  res.json(await AdminModel.listDeliverers());
}

async function createDeliverer(req, res) {
  res.status(201).json(await AdminModel.createDeliverer(readDeliverer(req.body, true)));
}

async function updateDeliverer(req, res) {
  const id = toId(req.params.id);
  if (!(await AdminModel.findDeliverer(id))) return res.status(404).json({ message: 'Deliverer not found' });
  res.json(await AdminModel.updateDeliverer(id, readDeliverer(req.body, false)));
}

// A deliverer who already has orders is turned off instead of deleted (keeps order history)
async function deleteDeliverer(req, res) {
  const id = toId(req.params.id);
  if (!(await AdminModel.findDeliverer(id))) return res.status(404).json({ message: 'Deliverer not found' });
  if (await AdminModel.delivererInUse(id)) {
    await AdminModel.updateDeliverer(id, { is_active: false });
    return res.json({ message: 'Deliverer has orders, so they were turned off instead of deleted' });
  }
  await AdminModel.deleteDeliverer(id);
  res.json({ message: 'Deliverer deleted' });
}

// POST /api/admin/deliverers/:id/telegram -> a link the deliverer opens once to connect the bot
async function delivererTelegramLink(req, res) {
  const id = toId(req.params.id);
  if (!(await AdminModel.findDeliverer(id))) return res.status(404).json({ message: 'Deliverer not found' });
  const bot = await botUsername();
  if (!bot) return res.status(503).json({ message: 'Telegram bot is not set up on the server' });
  const code = createDelivererLinkCode(id);
  res.json({ url: 'https://t.me/' + bot + '?start=' + code, expires_in_minutes: 15 });
}

// DELETE /api/admin/deliverers/:id/telegram
async function delivererTelegramUnlink(req, res) {
  const id = toId(req.params.id);
  if (!(await AdminModel.findDeliverer(id))) return res.status(404).json({ message: 'Deliverer not found' });
  res.json(await AdminModel.setDelivererTelegram(id, null));
}

// ---------- Users ----------
async function listUsers(req, res) {
  const role = req.query.role ? String(req.query.role).toUpperCase() : null;
  if (role && !['CUSTOMER', 'ADMIN'].includes(role)) return res.status(400).json({ message: 'role must be CUSTOMER or ADMIN' });
  res.json(await UserModel.list({ q: limit(req.query.q, 100) || null, role }));
}

async function setUserRole(req, res) {
  const id = toId(req.params.id);
  const role = String(req.body.role || '').toUpperCase();
  if (!['CUSTOMER', 'ADMIN'].includes(role)) return res.status(400).json({ message: 'role must be CUSTOMER or ADMIN' });

  const user = await UserModel.findById(id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (id === req.user.id && role !== 'ADMIN') return res.status(409).json({ message: 'You cannot remove your own admin role' });
  if (user.role === 'ADMIN' && role === 'CUSTOMER' && (await UserModel.countAdmins()) <= 1) {
    return res.status(409).json({ message: 'The shop needs at least one admin' });
  }
  res.json(await UserModel.setRole(id, role));
}

// DELETE /api/admin/users/:id -> frees the email, so it can register again.
// A user with orders is kept: the sales history needs them.
// The shop always keeps one admin, because nobody can delete their own account here.
async function deleteUser(req, res) {
  const id = toId(req.params.id);
  if (id === req.user.id) return res.status(409).json({ message: 'You cannot delete your own account' });
  try {
    if (!(await UserModel.remove(id))) return res.status(404).json({ message: 'User not found' });
  } catch (err) {
    if (err.code !== '23503') throw err;
    return res.status(409).json({ message: 'This user has order history, so the account cannot be deleted' });
  }
  res.json({ message: 'User deleted' });
}

// ---------- Settings, districts, contents, stock ----------
// "cod,khqr" style list. The shop takes cash on delivery and KHQR only (ABA PayWay is not built yet).
function payMethods(value) {
  if (value === undefined) return undefined;
  const list = String(value).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (list.includes('aba')) throw httpError(400, 'ABA PayWay is not available yet');
  if (!list.length || list.some((m) => !['cod', 'khqr'].includes(m))) {
    throw httpError(400, 'pay_methods must be a list of cod, khqr (at least one)');
  }
  return [...new Set(list)].join(',');
}

async function updateSettings(req, res) {
  const b = req.body;
  const link = (value, name) => {
    if (value === undefined) return undefined;
    if (value !== '' && !/^https?:\/\/\S+$/i.test(String(value))) throw httpError(400, name + ' must be an http(s) link');
    return limit(value, 500);
  };
  if (b.phone !== undefined && b.phone !== '' && !isPhone(b.phone)) throw httpError(400, 'phone must be a Cambodian number');

  await AdminModel.updateSettings({
    free_shipping_min_usd: optionalNumber(b.free_shipping_min_usd, 'free_shipping_min_usd', 0, 100000),
    usd_to_khr_rate: optionalNumber(b.usd_to_khr_rate, 'usd_to_khr_rate', 1000, 10000),
    low_stock_threshold: optionalNumber(b.low_stock_threshold, 'low_stock_threshold', 0, 1000),
    telegram_url: link(b.telegram_url, 'telegram_url'),
    messenger_url: link(b.messenger_url, 'messenger_url'),
    instagram_url: link(b.instagram_url, 'instagram_url'),
    facebook_url: link(b.facebook_url, 'facebook_url'),
    tiktok_url: link(b.tiktok_url, 'tiktok_url'),
    youtube_url: link(b.youtube_url, 'youtube_url'),
    x_url: link(b.x_url, 'x_url'),
    pp_fee_usd: optionalNumber(b.pp_fee_usd, 'pp_fee_usd', 0, 100),
    pay_timeout_min: optionalNumber(b.pay_timeout_min, 'pay_timeout_min', 1, 120),
    pay_methods: payMethods(b.pay_methods),
    phone: b.phone === undefined ? undefined : limit(b.phone, 32),
  });
  res.json(await require('../models/storeModel').getSettings());
}

async function listDistricts(req, res) {
  res.json(await AdminModel.listAllDistricts());
}

async function updateDistrict(req, res) {
  const changed = await AdminModel.updateDistrict(toId(req.params.id), {
    delivery_fee_usd: optionalNumber(req.body.delivery_fee_usd, 'delivery_fee_usd', 0, 100),
    is_active: optionalBool(req.body.is_active, 'is_active'),
  });
  if (!changed) return res.status(404).json({ message: 'District not found' });
  res.json((await AdminModel.listAllDistricts()).find((d) => d.id === Number(req.params.id)));
}

function readContent(body, creating) {
  if (creating) {
    requireFields(body, ['type']);
    if (!['BANNER', 'POLICY'].includes(body.type)) throw httpError(400, 'type must be BANNER or POLICY');
  }
  if (body.image_url && !isMediaLink(body.image_url)) throw httpError(400, 'image_url must be an http(s) link or an uploaded /api/uploads/ file');
  if (body.slug !== undefined && body.slug !== null && body.slug !== '' && !/^[a-z0-9-]{1,40}$/.test(String(body.slug))) {
    throw httpError(400, 'slug must be 1-40 characters a-z, 0-9 or -');
  }
  const pick = (key, max) => (body[key] === undefined ? undefined : limit(body[key], max));
  return {
    type: body.type,
    title_en: pick('title_en', 160),
    title_km: pick('title_km', 160),
    body_en: pick('body_en', 20000),
    body_km: pick('body_km', 20000),
    image_url: pick('image_url', 2000),
    sort_order: optionalNumber(body.sort_order, 'sort_order', 0, 10000),
    is_active: optionalBool(body.is_active, 'is_active'),
    // Fixed name for a policy page (shipping, returns, privacy) so the shop can link to it
    slug: body.slug === undefined ? undefined : body.slug === null || body.slug === '' ? null : String(body.slug),
  };
}

async function listContents(req, res) {
  res.json(await AdminModel.listContents());
}

async function createContent(req, res) {
  const c = readContent(req.body, true);
  res.status(201).json(await AdminModel.createContent(Object.assign(c, { sort_order: c.sort_order || 0, is_active: c.is_active !== false })));
}

async function updateContent(req, res) {
  const id = toId(req.params.id);
  if (!(await AdminModel.findContent(id))) return res.status(404).json({ message: 'Content not found' });
  res.json(await AdminModel.updateContent(id, readContent(req.body, false)));
}

async function deleteContent(req, res) {
  if (!(await AdminModel.deleteContent(toId(req.params.id)))) return res.status(404).json({ message: 'Content not found' });
  res.json({ message: 'Content deleted' });
}

async function setStock(req, res) {
  const stock = Number(req.body.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return res.status(400).json({ message: 'stock must be a whole number 0 or more' });
  const variant = await AdminModel.setStock(toId(req.params.id), stock);
  if (!variant) return res.status(404).json({ message: 'Variant not found' });
  res.json(variant);
}

module.exports = {
  dashboard,
  reports,
  ordersCsv,
  listOrders,
  getOrder,
  changeOrderStatus,
  assignDeliverer,
  deliveryFailed,
  setProof,
  confirmPayment,
  refundPayment,
  bakongStatus,
  listDeliverers,
  createDeliverer,
  updateDeliverer,
  deleteDeliverer,
  delivererTelegramLink,
  delivererTelegramUnlink,
  listUsers,
  setUserRole,
  deleteUser,
  updateSettings,
  listDistricts,
  updateDistrict,
  listContents,
  createContent,
  updateContent,
  deleteContent,
  setStock,
};
