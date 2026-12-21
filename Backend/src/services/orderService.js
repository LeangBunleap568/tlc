const db = require('../config/db');
const { inTransaction } = require('../utils/transaction'); // retries on deadlock (utils/transaction.js)
const OrderModel = require('../models/orderModel');
const UserModel = require('../models/userModel');
const { httpError } = require('../utils/httpError');
const { text, limit, isPhone, toId, isMediaLink } = require('../utils/validate');
const { sendTelegram } = require('../utils/telegram');
const OrderTelegram = require('./orderTelegram');
const PaymentService = require('./paymentService');

// Phnom Penh only (business logic §1): a box around the city
const PP_BOX = { minLat: 11.35, maxLat: 11.8, minLng: 104.7, maxLng: 105.1 };

// Every new order reserves stock, so one account must not be able to hold all of it with
// orders it never pays or confirms. Counted: orders the shop has not confirmed yet.
// Change in .env if needed (MAX_OPEN_ORDERS, MAX_WAITING_KHQR).
const maxOpenOrders = () => Number(process.env.MAX_OPEN_ORDERS) || 5;
const maxWaitingKhqr = () => Number(process.env.MAX_WAITING_KHQR) || 2;

async function checkOrderLimits(client, userId, online) {
  // One order at a time per customer, so two parallel requests cannot both pass the count
  await client.query("SELECT pg_advisory_xact_lock(hashtext('tlc-order'), $1::int)", [userId]);
  const { rows } = await client.query(
    `SELECT count(*) FILTER (WHERE status IN ('PENDING_PAYMENT', 'PLACED'))::int AS open,
            count(*) FILTER (WHERE status = 'PENDING_PAYMENT')::int AS waiting
     FROM orders WHERE user_id = $1`,
    [userId]
  );
  if (online && rows[0].waiting >= maxWaitingKhqr()) {
    throw httpError(429, 'You already have ' + rows[0].waiting + ' KHQR orders waiting for payment. Pay or cancel one first.');
  }
  if (rows[0].open >= maxOpenOrders()) {
    throw httpError(429, 'You have ' + rows[0].open + ' orders the shop has not confirmed yet. Please wait for them or contact the shop.');
  }
}

// Admin status steps (business logic §7). Cancel from SHIPPED only happens through deliveryFailed.
const NEXT = {
  PLACED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKING', 'CANCELLED'],
  PACKING: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
};
const CUSTOMER_CAN_CHANGE = ['PLACED', 'CONFIRMED'];

const STATUS_TEXT = {
  en: { PENDING_PAYMENT: 'waiting for payment', PLACED: 'received', CONFIRMED: 'confirmed', PACKING: 'being packed', SHIPPED: 'on the way', DELIVERED: 'delivered', CANCELLED: 'cancelled' },
  km: { PENDING_PAYMENT: 'កំពុងរង់ចាំការបង់ប្រាក់', PLACED: 'បានទទួល', CONFIRMED: 'បានបញ្ជាក់', PACKING: 'កំពុងវេចខ្ចប់', SHIPPED: 'កំពុងដឹកជញ្ជូន', DELIVERED: 'បានដឹកដល់', CANCELLED: 'ត្រូវបានលុបចោល' },
};

const money = (n) => Math.round(n * 100) / 100;


// Tell the customer on Telegram (only if they connected Telegram in their profile)
async function notifyCustomer(order, extra = '') {
  const user = await UserModel.findById(order.user_id);
  if (!user || !user.telegram_chat_id) return;
  const lang = user.language === 'km' ? 'km' : 'en';
  const status = STATUS_TEXT[lang][order.status] || order.status;
  const message =
    lang === 'km'
      ? 'The Little Closet: ការបញ្ជាទិញ ' + order.order_no + ' ' + status + '។' + (extra ? '\n' + extra : '')
      : 'The Little Closet: your order ' + order.order_no + ' is ' + status + '.' + (extra ? '\n' + extra : '');
  await sendTelegram(user.telegram_chat_id, message);
}

// Checks an address (from the body or a saved address) and returns the columns to copy into the order
async function readAddress(client, userId, body) {
  let a = body.address;

  if (body.address_id !== undefined) {
    const { rows } = await client.query(
      `SELECT recipient_name, phone, phone2, district_id, sangkat, street_detail, note,
              latitude::float AS latitude, longitude::float AS longitude
       FROM addresses WHERE id = $1 AND user_id = $2`,
      [toId(body.address_id, 'address_id'), userId]
    );
    if (!rows[0]) throw httpError(404, 'Address not found');
    a = rows[0];
  }
  if (!a || typeof a !== 'object') throw httpError(400, 'address_id or address is required');

  const missing = ['recipient_name', 'phone', 'district_id', 'sangkat', 'street_detail', 'latitude', 'longitude'].filter(
    (f) => a[f] === undefined || a[f] === null || text(String(a[f])) === ''
  );
  if (missing.length) throw httpError(400, 'address ' + missing.join(', ') + ' is required');
  if (!isPhone(a.phone)) throw httpError(400, 'phone must be a Cambodian number like 012 345 678');
  if (a.phone2 && !isPhone(a.phone2)) throw httpError(400, 'phone2 must be a Cambodian number');

  const lat = Number(a.latitude);
  const lng = Number(a.longitude);
  if (!(lat >= PP_BOX.minLat && lat <= PP_BOX.maxLat && lng >= PP_BOX.minLng && lng <= PP_BOX.maxLng)) {
    throw httpError(400, 'The map pin must be inside Phnom Penh');
  }

  const { rows } = await client.query(
    'SELECT id, delivery_fee_usd::float AS fee FROM districts WHERE id = $1 AND is_active = TRUE',
    [toId(a.district_id, 'district_id')]
  );
  if (!rows[0]) throw httpError(400, 'We do not deliver to this district');

  return {
    recipient_name: limit(a.recipient_name, 120),
    phone: limit(a.phone, 32),
    phone2: a.phone2 ? limit(a.phone2, 32) : null,
    district_id: rows[0].id,
    sangkat: limit(a.sangkat, 120),
    street_detail: limit(a.street_detail, 255),
    address_note: a.note || a.address_note ? limit(a.note || a.address_note, 255) : null,
    latitude: lat,
    longitude: lng,
    fee: rows[0].fee,
  };
}

// Items from the body ({ variant_id | sku, quantity }) or else the user's server cart. Same variant is added up.
async function readItems(client, userId, body) {
  let list = body.items;

  if (!Array.isArray(list) || list.length === 0) {
    const { rows } = await client.query(
      'SELECT variant_id::int AS variant_id, quantity FROM cart_items WHERE user_id = $1',
      [userId]
    );
    list = rows;
  }
  if (list.length === 0) throw httpError(400, 'Your cart is empty');
  if (list.length > 50) throw httpError(400, 'Too many different items in one order');

  const wanted = new Map();
  for (const item of list) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw httpError(400, 'quantity must be 1 to 99');

    let variantId = item.variant_id !== undefined ? toId(item.variant_id, 'variant_id') : null;
    if (!variantId && item.sku) {
      const { rows } = await client.query('SELECT id::int AS id FROM product_variants WHERE sku = $1', [String(item.sku)]);
      variantId = rows[0] ? rows[0].id : null;
    }
    if (!variantId) throw httpError(400, 'Item ' + (item.sku || '') + ' was not found');
    wanted.set(variantId, (wanted.get(variantId) || 0) + qty);
  }
  return wanted;
}

// POST /api/orders (business logic §5)
async function createOrder(userId, body) {
  const user = await UserModel.findById(userId);
  if (!user.is_verified) throw httpError(403, 'Please verify your email before ordering');

  const method = String(body.payment_method || 'COD').toUpperCase();
  if (method === 'ABA_PAYWAY' || method === 'ABA') throw httpError(400, 'ABA PayWay is not available yet');
  if (method !== 'COD' && method !== 'KHQR') throw httpError(400, 'payment_method must be COD or KHQR');
  if (method === 'KHQR' && !(await PaymentService.khqrAvailable())) {
    throw httpError(400, 'KHQR payment is not available right now. Please choose cash on delivery.');
  }
  const online = method === 'KHQR';

  const key = String(body.idempotency_key || '');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(key)) {
    throw httpError(400, 'idempotency_key must be 8-64 letters, numbers, - or _');
  }

  // Clicking "Order" twice returns the first order instead of making a new one
  const existing = await OrderModel.findByUserAndKey(userId, key);
  if (existing) return { order: existing, created: false };
  if (await OrderModel.keyExists(key)) throw httpError(409, 'idempotency_key is already used');

  const order = await inTransaction(async (client) => {
    await checkOrderLimits(client, userId, online);
    const address = await readAddress(client, userId, body);
    const wanted = await readItems(client, userId, body);

    // Lock the variants so two people cannot buy the last item at the same time.
    // Always lock in id order (here, in restock and in product saves) so two transactions
    // never wait for each other in a circle (deadlock).
    const { rows: variants } = await client.query(
      `SELECT v.id::int AS id, v.size, v.color, v.stock, COALESCE(v.sale_price, v.price)::float AS price,
              p.name_en, (v.is_active AND p.is_active AND c.is_active) AS available
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE v.id = ANY($1::bigint[])
       ORDER BY v.id
       FOR UPDATE OF v`,
      [[...wanted.keys()]]
    );

    let subtotal = 0;
    for (const [variantId, qty] of wanted) {
      const v = variants.find((x) => x.id === variantId);
      if (!v || !v.available) throw httpError(409, 'An item in your cart is no longer for sale');
      if (v.stock < qty) {
        throw httpError(409, v.name_en + ' (' + v.size + ', ' + v.color + ') has only ' + v.stock + ' left');
      }
      subtotal += v.price * qty;
    }
    subtotal = money(subtotal);

    const { rows: settingRows } = await client.query(
      `SELECT free_shipping_min_usd::float AS free_min, usd_to_khr_rate::float AS khr, pay_timeout_min,
              now() + make_interval(mins => pay_timeout_min) AS pay_until
       FROM settings WHERE id = 1`
    );
    const settings = settingRows[0];
    const shipping = subtotal >= settings.free_min ? 0 : address.fee;
    const total = money(subtotal + shipping);

    const { rows: idRows } = await client.query("SELECT nextval(pg_get_serial_sequence('orders', 'id'))::int AS id");
    const orderId = idRows[0].id;
    const orderNo = 'TLC' + String(orderId).padStart(6, '0');

    await client.query(
      `INSERT INTO orders (id, order_no, user_id, status, payment_method, payment_status, payment_expires_at,
                           subtotal, shipping_fee, total, khr_rate,
                           recipient_name, phone, phone2, district_id, sangkat, street_detail, address_note,
                           latitude, longitude, idempotency_key)
       VALUES ($1, $2, $3, $18::order_status, $19::payment_method, 'PENDING', $20,
               $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
      [
        orderId, orderNo, userId, subtotal, shipping, total, settings.khr,
        address.recipient_name, address.phone, address.phone2, address.district_id, address.sangkat,
        address.street_detail, address.address_note, address.latitude, address.longitude, key,
        online ? 'PENDING_PAYMENT' : 'PLACED', method, online ? settings.pay_until : null,
      ]
    );

    for (const [variantId, qty] of wanted) {
      const v = variants.find((x) => x.id === variantId);
      await client.query(
        `INSERT INTO order_items (order_id, variant_id, product_name, size, color, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [orderId, variantId, v.name_en, v.size, v.color, v.price, qty]
      );
      // Reserve stock now (business logic §5 step 6)
      await client.query('UPDATE product_variants SET stock = stock - $2 WHERE id = $1', [variantId, qty]);
    }

    if (online) {
      // KHQR (business logic §6): the stock is reserved, the order waits pay_timeout_min minutes for the money
      await PaymentService.createPayment(client, { orderId, orderNo, amount: total, expiresAt: settings.pay_until });
      await OrderModel.addLog(client, orderId, { to: 'PENDING_PAYMENT', by: userId, note: 'Order placed (KHQR) · waiting for payment' });
      await OrderModel.addLog(client, orderId, { type: 'PAYMENT', to: 'PENDING', by: userId, note: 'KHQR code made' });
    } else {
      await OrderModel.addLog(client, orderId, { to: 'PLACED', by: userId, note: 'Order placed (COD)' });
    }
    await client.query('DELETE FROM cart_items WHERE user_id = $1 AND variant_id = ANY($2::bigint[])', [
      userId,
      [...wanted.keys()],
    ]);

    return OrderModel.findByNo(orderNo, client);
  });

  // KHQR orders reach the admin group and the customer's Telegram once they are paid (paymentService)
  if (order.payment_method === 'COD') {
    // Order card with the product photo and buttons in the admin group
    OrderTelegram.orderChanged(order.order_no, 'created');
    notifyCustomer(order);
  }
  return { order, created: true };
}

async function getForUser(userId, orderNo) {
  const order = await OrderModel.findByNo(String(orderNo));
  if (!order || order.user_id !== userId) throw httpError(404, 'Order not found');
  return order;
}

async function withLogs(order) {
  return Object.assign(order, { logs: await OrderModel.logsFor(order.id) });
}

// Someone else (another admin, Telegram, the customer) changed the order first
const CHANGED_MEANWHILE = 'This order was just changed by someone else. Please reload it and try again.';

// Moves an order to CANCELLED, puts stock back and writes the log (inside the caller's transaction).
// The status must still be the one that was checked (order.status): a second cancel of the same order
// changes no row, so the stock is never put back twice.
async function cancelInside(client, order, by, note) {
  const { rowCount } = await client.query(
    "UPDATE orders SET status = 'CANCELLED' WHERE id = $1 AND status = $2::order_status",
    [order.id, order.status]
  );
  if (!rowCount) throw httpError(409, CHANGED_MEANWHILE);
  await OrderModel.restock(client, order.id);
  await OrderModel.addLog(client, order.id, { from: order.status, to: 'CANCELLED', by, note });
}

// POST /api/orders/:orderNo/cancel (customer, before PACKING)
async function cancelByCustomer(userId, orderNo, reason) {
  const order = await getForUser(userId, orderNo);
  if (!CUSTOMER_CAN_CHANGE.includes(order.status)) {
    throw httpError(409, 'This order can no longer be cancelled');
  }
  await inTransaction((client) => cancelInside(client, order, userId, limit(reason || 'Cancelled by customer', 500)));
  const updated = await OrderModel.findByNo(order.order_no);
  OrderTelegram.orderChanged(order.order_no, 'customerCancelled');
  notifyCustomer(updated);
  if (updated.payment_method !== 'COD' && updated.payment_status === 'PAID') {
    // Business logic §7: a paid order that is cancelled is refunded by hand
    sendTelegram(
      process.env.TELEGRAM_ADMIN_CHAT_ID,
      '💸 #' + updated.order_no + ' was cancelled by the customer after paying $' + updated.total.toFixed(2) +
        ' (' + updated.payment_method + '). Please refund and mark it REFUNDED.'
    );
  }
  return updated;
}

// Can the customer still change the delivery address? (business logic §7)
// Only before PACKING, and never once the payment is PAID (a verified KHQR payment).
function checkAddressChange(order) {
  if (!CUSTOMER_CAN_CHANGE.includes(order.status)) {
    throw httpError(409, 'The address can no longer be changed');
  }
  if (order.payment_status === 'PAID') {
    throw httpError(409, 'The address of a paid order can no longer be changed. Please contact the shop.');
  }
}

// PUT /api/orders/:orderNo/address (customer, before PACKING, not paid). Shipping fee follows the new district.
async function changeAddress(userId, orderNo, body) {
  const order = await getForUser(userId, orderNo);
  checkAddressChange(order);

  await inTransaction(async (client) => {
    // Check again on the locked row: the order may have been paid or packed a moment ago
    const { rows: locked } = await client.query(
      'SELECT status, payment_status FROM orders WHERE id = $1 FOR UPDATE',
      [order.id]
    );
    checkAddressChange(locked[0]);

    const a = await readAddress(client, userId, body);
    const { rows } = await client.query('SELECT free_shipping_min_usd::float AS free_min FROM settings WHERE id = 1');
    const shipping = order.subtotal >= rows[0].free_min ? 0 : a.fee;
    await client.query(
      `UPDATE orders SET recipient_name = $2, phone = $3, phone2 = $4, district_id = $5, sangkat = $6,
              street_detail = $7, address_note = $8, latitude = $9, longitude = $10,
              shipping_fee = $11, total = subtotal + $11
       WHERE id = $1`,
      [order.id, a.recipient_name, a.phone, a.phone2, a.district_id, a.sangkat, a.street_detail, a.address_note,
        a.latitude, a.longitude, shipping]
    );
    await OrderModel.addLog(client, order.id, { type: 'DELIVERY', to: order.status, by: userId, note: 'Address changed by customer' });
  });

  OrderTelegram.orderChanged(order.order_no, 'address');
  return OrderModel.findByNo(order.order_no);
}

async function getAny(orderNo) {
  const order = await OrderModel.findByNo(String(orderNo));
  if (!order) throw httpError(404, 'Order not found');
  return order;
}

// Text for the deliverer (business logic §8 step 2): only what is needed to deliver
function deliveryMessage(order) {
  const address = [order.street_detail, order.sangkat, order.district_name_en, 'Phnom Penh'].filter(Boolean).join(', ');
  return [
    '🚚 Order ' + order.order_no,
    'Name: ' + order.recipient_name,
    'Phone: ' + order.phone + (order.phone2 ? ' / ' + order.phone2 : ''),
    'Address: ' + address,
    'Map: ' + order.map_url,
    order.address_note ? 'Note: ' + order.address_note : null,
    order.payment_method === 'COD' && order.payment_status !== 'PAID'
      ? 'Collect (COD): $' + order.total.toFixed(2) + ' / ' + Math.round(order.total * order.khr_rate).toLocaleString('en-US') + '៛'
      : 'Already paid',
  ]
    .filter(Boolean)
    .join('\n');
}

// PUT /api/admin/orders/:orderNo/status { status, note }
async function changeStatus(adminId, orderNo, to, note) {
  const order = await getAny(orderNo);
  const allowed = NEXT[order.status] || [];
  if (!allowed.includes(to)) {
    throw httpError(409, 'Cannot change ' + order.status + ' to ' + to + '. Allowed: ' + (allowed.join(', ') || 'none'));
  }
  if (to === 'SHIPPED' && !order.deliverer_id) {
    throw httpError(409, 'Choose a deliverer before shipping');
  }

  await inTransaction(async (client) => {
    if (to === 'CANCELLED') {
      await cancelInside(client, order, adminId, limit(note || 'Cancelled by admin', 500));
    } else {
      // Cash on delivery: the money is collected when the order is delivered
      // "AND status = $3": if two admins press at the same time, only the first one changes the order
      const { rowCount } = await client.query(
        `UPDATE orders SET status = $2::order_status,
                payment_status = CASE WHEN $2::order_status = 'DELIVERED' AND payment_method = 'COD' THEN 'PAID'::payment_status ELSE payment_status END,
                cod_collected = CASE WHEN $2::order_status = 'DELIVERED' AND payment_method = 'COD' THEN total ELSE cod_collected END
          WHERE id = $1 AND status = $3::order_status`,
        [order.id, to, order.status]
      );
      if (!rowCount) throw httpError(409, CHANGED_MEANWHILE);
      await OrderModel.addLog(client, order.id, { from: order.status, to, by: adminId, note: note ? limit(note, 500) : null });
    }
  });

  const updated = await OrderModel.findByNo(order.order_no);
  const result = { order: updated };

  if (to === 'SHIPPED') {
    const message = deliveryMessage(updated);
    result.delivery_message = message;
    result.telegram_share_url = 'https://t.me/share/url?url=' + encodeURIComponent(updated.map_url) + '&text=' + encodeURIComponent(message);
  }
  // Updates the card in the admin group; on SHIPPED the deliverer gets the job in Telegram
  OrderTelegram.orderChanged(order.order_no, 'status');
  notifyCustomer(updated);
  return result;
}

// PUT /api/admin/orders/:orderNo/deliverer { deliverer_id }
async function assignDeliverer(adminId, orderNo, delivererId) {
  const order = await getAny(orderNo);
  if (!['PLACED', 'CONFIRMED', 'PACKING'].includes(order.status)) {
    throw httpError(409, 'A deliverer can only be chosen before the order is shipped');
  }
  const { rows } = await db.query('SELECT full_name FROM deliverers WHERE id = $1 AND is_active = TRUE', [
    toId(delivererId, 'deliverer_id'),
  ]);
  if (!rows[0]) throw httpError(400, 'Deliverer not found or not active');

  await inTransaction(async (client) => {
    await client.query('UPDATE orders SET deliverer_id = $2 WHERE id = $1', [order.id, delivererId]);
    await OrderModel.addLog(client, order.id, { type: 'DELIVERY', to: order.status, by: adminId, note: 'Deliverer: ' + rows[0].full_name });
  });
  OrderTelegram.orderChanged(order.order_no, 'deliverer');
  return OrderModel.findByNo(order.order_no);
}

// POST /api/admin/orders/:orderNo/delivery-failed { note } (business logic §8: 2nd failure cancels)
async function deliveryFailed(adminId, orderNo, note) {
  const order = await getAny(orderNo);
  if (order.status !== 'SHIPPED') throw httpError(409, 'Only shipped orders can be marked as not delivered');

  const attempts = order.delivery_attempts + 1;
  await inTransaction(async (client) => {
    // A deliverer report (Telegram) is answered by this, so it is cleared for the next try
    // Counted once: a second press for the same attempt changes no row
    const { rowCount } = await client.query(
      `UPDATE orders SET delivery_attempts = $2, delivery_report = NULL, delivery_reported_at = NULL
        WHERE id = $1 AND status = 'SHIPPED' AND delivery_attempts = $3`,
      [order.id, attempts, order.delivery_attempts]
    );
    if (!rowCount) throw httpError(409, CHANGED_MEANWHILE);
    await OrderModel.addLog(client, order.id, {
      type: 'DELIVERY',
      to: 'FAILED_' + attempts,
      by: adminId,
      note: limit(note || 'Not delivered · try again tomorrow', 500),
    });
    if (attempts >= 2) {
      await cancelInside(client, Object.assign({}, order, { status: 'SHIPPED' }), adminId, 'Second delivery attempt failed');
    }
  });

  const updated = await OrderModel.findByNo(order.order_no);
  OrderTelegram.orderChanged(order.order_no, 'failed');
  notifyCustomer(updated, attempts >= 2 ? '' : 'We could not deliver today. We will try again tomorrow.');
  return updated;
}

// PUT /api/admin/orders/:orderNo/proof { proof_photo_url }
async function setProof(adminId, orderNo, url) {
  const order = await getAny(orderNo);
  if (!['SHIPPED', 'DELIVERED'].includes(order.status)) throw httpError(409, 'Proof can be added to shipped orders only');
  if (!isMediaLink(url)) {
    throw httpError(400, 'proof_photo_url must be an http(s) link or an uploaded /api/uploads/ file');
  }
  await db.query('UPDATE orders SET proof_photo_url = $2 WHERE id = $1', [order.id, text(url)]);
  return OrderModel.findByNo(order.order_no);
}

module.exports = {
  createOrder,
  getForUser,
  withLogs,
  cancelByCustomer,
  changeAddress,
  getAny,
  changeStatus,
  assignDeliverer,
  deliveryFailed,
  setProof,
  notifyCustomer,
  NEXT,
};
