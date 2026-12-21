// KHQR / Bakong payments (business logic §6, docs/bakong-api-notes.md)
//
//  Order placed with KHQR → PENDING_PAYMENT + payment PENDING with a QR that ends in pay_timeout_min (15) minutes.
//  Paid (Bakong confirms, amount / currency / receiver all match) → order PLACED, payment PAID.
//  Wrong amount, currency or receiver → payment FAILED; the customer may get a new QR until the time ends.
//  Time ended → order CANCELLED, payment EXPIRED, stock goes back.
//  Money that arrives after the order was cancelled → payment PAID (late), order stays CANCELLED, admin decides.
//
// Bakong has no callback, so a small worker in this server asks Bakong about all waiting QR codes in one
// request (md5 list). Bakong allows 100 requests a day, so the background checks keep some calls for the
// customer's "I have paid" button and the last check before an order is cancelled.

const QRCode = require('qrcode');
const { inTransaction } = require('../utils/transaction'); // retries on deadlock (utils/transaction.js)
const db = require('../config/db');
const OrderModel = require('../models/orderModel');
const { httpError } = require('../utils/httpError');
const { limit } = require('../utils/validate');
const tg = require('../utils/telegram');
const bakong = require('./bakongClient');

// orderService and orderTelegram require this file, so they are loaded when needed
const orderService = () => require('./orderService');
const OrderTelegram = () => require('./orderTelegram');

const KEEP_FOR_CUSTOMERS = 10; // calls the background checks leave for "I have paid" and last checks
const CHECK_GAP_MS = 20 * 1000; // "I have paid" asks Bakong at most once per 20 s per order
const LATE_WINDOW_MIN = 60; // cancelled QR codes are still watched this long (in the same request, no extra call)

const pollSeconds = () => Number(process.env.BAKONG_POLL_SECONDS) || (bakong.isMock() ? 3 : 60);
const isProduction = () => process.env.NODE_ENV === 'production';
const canSimulate = () => bakong.isMock() && !isProduction();

const money = (n) => Math.round(Number(n) * 100) / 100;


const notifyAdmin = (text) => tg.notifyAdmin(text, { html: true }).catch(() => null);

// ---------------------------------------------------------------- create

// Is KHQR offered? (admin setting + Bakong settings in .env)
async function khqrAvailable(client = db) {
  const { rows } = await client.query('SELECT pay_methods FROM settings WHERE id = 1');
  const on = String((rows[0] && rows[0].pay_methods) || '').split(',').includes('khqr');
  return on && bakong.isReady();
}

// Makes a payment row with a new QR. Called inside the order transaction (and for "new QR").
async function createPayment(client, { orderId, orderNo, amount, expiresAt }) {
  const { qr, md5 } = bakong.makeQr({ amount, orderNo, expiresAt });
  const { rows } = await client.query(
    `INSERT INTO payments (order_id, method, status, amount, currency, md5, qr, expires_at)
     VALUES ($1, 'KHQR', 'PENDING', $2, 'USD', $3, $4, $5) RETURNING id`,
    [orderId, money(amount), md5, qr, expiresAt]
  );
  return rows[0].id;
}

// ---------------------------------------------------------------- read

async function latestPayment(orderId, client = db) {
  const { rows } = await client.query(
    `SELECT id, order_id, method, status, amount::float AS amount, currency, md5, qr, expires_at,
            checked_at, paid_at, bank_ref, note, created_at
     FROM payments WHERE order_id = $1 ORDER BY id DESC LIMIT 1`,
    [orderId]
  );
  return rows[0] || null;
}

async function orderRow(orderNo, client = db, lock = false) {
  const { rows } = await client.query(
    `SELECT id::int AS id, order_no, user_id::int AS user_id, status, payment_method, payment_status,
            total::float AS total, payment_expires_at
     FROM orders WHERE order_no = $1` + (lock ? ' FOR UPDATE' : ''),
    [String(orderNo)]
  );
  return rows[0] || null;
}

const MESSAGES = {
  PENDING: 'Scan the QR code with any Bakong / KHQR banking app and pay the exact amount.',
  PAID: 'Payment received. Thank you!',
  FAILED: 'The payment did not match this order. Ask for a new QR code or contact the shop.',
  EXPIRED: 'The payment time ended, so the order was cancelled.',
  REFUNDED: 'This payment was refunded.',
};

// What the pay screen needs. The QR image is made here (PNG data URL), so the website needs no QR library.
async function paymentView(order, payment) {
  const now = Date.now();
  const expires = order.payment_expires_at ? new Date(order.payment_expires_at).getTime() : null;
  const waiting = order.status === 'PENDING_PAYMENT';
  const showQr = waiting && payment && payment.status === 'PENDING' && payment.qr;
  const lastCheck = payment && payment.checked_at ? new Date(payment.checked_at).getTime() : 0;

  return {
    order_no: order.order_no,
    order_status: order.status,
    payment_method: order.payment_method,
    payment_status: payment ? payment.status : order.payment_status,
    amount: payment ? payment.amount : order.total,
    currency: 'USD',
    expires_at: order.payment_expires_at,
    seconds_left: waiting && expires ? Math.max(0, Math.floor((expires - now) / 1000)) : 0,
    qr: showQr ? payment.qr : null,
    qr_image: showQr ? await QRCode.toDataURL(payment.qr, { margin: 1, width: 320, errorCorrectionLevel: 'M' }) : null,
    can_check: !!showQr && now - lastCheck >= CHECK_GAP_MS,
    check_again_in: showQr ? Math.max(0, Math.ceil((CHECK_GAP_MS - (now - lastCheck)) / 1000)) : 0,
    can_new_qr: waiting && !!payment && payment.status === 'FAILED' && expires > now,
    paid_at: payment ? payment.paid_at : null,
    message: MESSAGES[payment ? payment.status : 'PENDING'] || '',
    mode: bakong.mode(),
    can_simulate: canSimulate() && !!showQr,
  };
}

async function ownOrder(userId, orderNo) {
  const order = await orderRow(orderNo);
  if (!order || order.user_id !== userId) throw httpError(404, 'Order not found');
  if (order.payment_method !== 'KHQR') throw httpError(400, 'This order is not paid with KHQR');
  return order;
}

// GET /api/orders/:orderNo/payment — reads the database only (no Bakong call), so the pay screen may ask often
async function getForUser(userId, orderNo) {
  const order = await ownOrder(userId, orderNo);
  return paymentView(order, await latestPayment(order.id));
}

// ---------------------------------------------------------------- results from Bakong

const sameAccount = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Why a paid transaction does not fit the payment (null = it fits)
function mismatch(payment, tx) {
  if (!sameAccount(tx.toAccountId, bakong.accountId())) return 'paid to ' + tx.toAccountId + ', not to the shop';
  if (String(tx.currency).toUpperCase() !== 'USD') return 'paid in ' + tx.currency + ', not USD';
  if (Math.abs(Number(tx.amount) - payment.amount) > 0.004) {
    return 'paid $' + Number(tx.amount).toFixed(2) + ' instead of $' + payment.amount.toFixed(2);
  }
  return null;
}

// Saves one SUCCESS answer from Bakong. Safe to call twice (the payment row is locked and checked).
async function applySuccess(paymentId, tx) {
  const outcome = await inTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT id, order_id, status, amount::float AS amount FROM payments WHERE id = $1 FOR UPDATE',
      [paymentId]
    );
    const payment = rows[0];
    if (!payment || !['PENDING', 'EXPIRED'].includes(payment.status)) return null;

    const { rows: orders } = await client.query(
      'SELECT id, order_no, status, payment_status FROM orders WHERE id = $1 FOR UPDATE',
      [payment.order_id]
    );
    const order = orders[0];
    const paidAt = new Date(Number(tx.acknowledgedDateMs || tx.createdDateMs) || Date.now());

    // One bank transaction can only pay one QR
    const { rows: used } = await client.query('SELECT 1 FROM payments WHERE bank_ref = $1', [tx.hash]);
    if (used.length) return null;

    const wrong = mismatch(payment, tx);
    if (wrong) {
      await client.query(
        `UPDATE payments SET status = 'FAILED', bank_ref = $2, checked_at = now(), note = $3 WHERE id = $1`,
        [payment.id, tx.hash, limit('Bakong: ' + wrong, 500)]
      );
      await client.query("UPDATE orders SET payment_status = 'FAILED' WHERE id = $1 AND status = 'PENDING_PAYMENT'", [order.id]);
      await OrderModel.addLog(client, order.id, { type: 'PAYMENT', from: payment.status, to: 'FAILED', note: 'Bakong: ' + wrong });
      return { kind: 'mismatch', order, wrong, tx };
    }

    await client.query(
      `UPDATE payments SET status = 'PAID', bank_ref = $2, paid_at = $3, checked_at = now(), note = $4 WHERE id = $1`,
      [payment.id, tx.hash, paidAt, order.status === 'PENDING_PAYMENT' ? null : 'Paid after the order was ' + order.status]
    );
    await OrderModel.addLog(client, order.id, {
      type: 'PAYMENT',
      from: payment.status,
      to: 'PAID',
      note: 'Bakong ' + String(tx.hash).slice(0, 16) + ' · from ' + (tx.fromAccountId || '?'),
    });

    if (order.status === 'PENDING_PAYMENT') {
      await client.query("UPDATE orders SET status = 'PLACED', payment_status = 'PAID' WHERE id = $1", [order.id]);
      await OrderModel.addLog(client, order.id, { from: 'PENDING_PAYMENT', to: 'PLACED', note: 'Paid with KHQR' });
      return { kind: 'paid', order };
    }

    // Late (order already cancelled) or a second payment: keep the order as it is, the admin decides
    if (order.status === 'CANCELLED') {
      await client.query("UPDATE orders SET payment_status = 'PAID' WHERE id = $1", [order.id]);
    }
    return { kind: 'late', order, tx };
  });

  if (!outcome) return null;
  const { order } = outcome;
  const no = tg.esc(order.order_no);

  if (outcome.kind === 'paid') {
    // The admin card is posted only now: unpaid QR orders never fill the group
    OrderTelegram().orderChanged(order.order_no, 'created');
    const fresh = await OrderModel.findByNo(order.order_no);
    orderService().notifyCustomer(fresh, 'Payment received (KHQR).');
  } else if (outcome.kind === 'mismatch') {
    notifyAdmin('⚠️ <b>KHQR #' + no + '</b> · ' + tg.esc(outcome.wrong) + '\nការបង់មិនត្រូវនឹង Order · សូមពិនិត្យ ហើយទាក់ទង Customer');
  } else {
    notifyAdmin(
      '⚠️ <b>KHQR #' + no + '</b> · ទទួលបានប្រាក់ $' + Number(outcome.tx.amount).toFixed(2) +
        ' ក្រោយ Order ' + tg.esc(order.status) + '\nOrder មិនបើកវិញទេ · សូមសម្រេច (សងប្រាក់វិញ ឬទាក់ទង Customer)'
    );
  }
  return outcome.kind;
}

// Asks Bakong about these payments (one request) and saves what came back
async function checkPayments(payments, opts) {
  if (!payments.length) return { ok: true, paid: 0 };
  const answer = await bakong.checkMd5List(payments.map((p) => p.md5), opts);
  if (!answer.ok) return { ok: false, reason: answer.reason, paid: 0 };

  await db.query('UPDATE payments SET checked_at = now() WHERE id = ANY($1::bigint[])', [payments.map((p) => p.id)]);
  let paid = 0;
  for (const p of payments) {
    const r = answer.results.get(p.md5);
    if (r && r.status === 'SUCCESS' && r.data) {
      if ((await applySuccess(p.id, r.data)) === 'paid') paid++;
    }
  }
  return { ok: true, paid };
}

// QR codes waiting for money (+ recently expired ones, watched for late payments in the same request)
async function waitingPayments(orderIds = null) {
  const { rows } = await db.query(
    `SELECT p.id, p.md5, p.status
     FROM payments p JOIN orders o ON o.id = p.order_id
     WHERE p.method = 'KHQR' AND p.md5 IS NOT NULL
       AND ($1::bigint[] IS NULL OR p.order_id = ANY($1::bigint[]))
       AND ((p.status = 'PENDING' AND o.status = 'PENDING_PAYMENT')
            OR ($1::bigint[] IS NULL AND p.status = 'EXPIRED' AND p.expires_at > now() - make_interval(mins => $2)))
     ORDER BY (p.status = 'PENDING') DESC, p.id DESC
     LIMIT 50`,
    [orderIds, LATE_WINDOW_MIN]
  );
  return rows;
}

// ---------------------------------------------------------------- customer actions

// POST /api/orders/:orderNo/payment/check — the "I have paid" button
async function checkNow(userId, orderNo) {
  const order = await ownOrder(userId, orderNo);
  const payment = await latestPayment(order.id);
  const view = () => getForUser(userId, orderNo);

  if (order.status !== 'PENDING_PAYMENT' || !payment || payment.status !== 'PENDING') return view();
  if (payment.checked_at && Date.now() - new Date(payment.checked_at).getTime() < CHECK_GAP_MS) return view();

  // Claims the check first, so many clicks (or tabs) make one Bakong call
  const { rowCount } = await db.query(
    `UPDATE payments SET checked_at = now()
     WHERE id = $1 AND (checked_at IS NULL OR checked_at < now() - make_interval(secs => $2))`,
    [payment.id, CHECK_GAP_MS / 1000]
  );
  if (!rowCount) return view();

  const result = await checkPayments([payment]);
  if (!result.ok && result.reason === 'daily_limit') await warnLimit();
  return view();
}

// POST /api/orders/:orderNo/payment/new-qr — after a FAILED payment, before the time ends. The end time stays.
async function newQr(userId, orderNo) {
  const order = await ownOrder(userId, orderNo);
  await inTransaction(async (client) => {
    const o = await orderRow(order.order_no, client, true);
    const last = await latestPayment(o.id, client);
    if (o.status !== 'PENDING_PAYMENT') throw httpError(409, 'This order is not waiting for payment');
    if (last && last.status === 'PENDING') return; // already has a QR to pay
    if (new Date(o.payment_expires_at).getTime() <= Date.now()) throw httpError(409, 'The payment time has ended');
    await createPayment(client, { orderId: o.id, orderNo: o.order_no, amount: o.total, expiresAt: o.payment_expires_at });
    await client.query("UPDATE orders SET payment_status = 'PENDING' WHERE id = $1", [o.id]);
    await OrderModel.addLog(client, o.id, { type: 'PAYMENT', from: last ? last.status : null, to: 'PENDING', by: userId, note: 'New KHQR code' });
  });
  return getForUser(userId, orderNo);
}

// POST /api/orders/:orderNo/payment/simulate { result: paid | wrong_amount | expire } — BAKONG_MODE=mock, not production
async function simulate(userId, orderNo, result) {
  if (!canSimulate()) throw httpError(404, 'Route not found');
  const order = await ownOrder(userId, orderNo);
  const payment = await latestPayment(order.id);
  if (order.status !== 'PENDING_PAYMENT' || !payment || payment.status !== 'PENDING') {
    throw httpError(409, 'This order is not waiting for payment');
  }

  if (result === 'paid') bakong.simulatePaid(payment.md5, { amount: payment.amount });
  else if (result === 'wrong_amount') bakong.simulatePaid(payment.md5, { amount: money(payment.amount - 1) });
  else if (result === 'expire') {
    await db.query("UPDATE orders SET payment_expires_at = now() - interval '1 second' WHERE id = $1", [order.id]);
    await expireDue();
    return getForUser(userId, orderNo);
  } else throw httpError(400, 'result must be paid, wrong_amount or expire');

  await checkPayments([payment]);
  return getForUser(userId, orderNo);
}

// ---------------------------------------------------------------- admin actions

// POST /api/admin/orders/:orderNo/payment/confirm { bank_ref, note }
// For when the admin sees the money in the bank app but Bakong could not be asked (daily limit used up…)
async function confirmByAdmin(adminId, orderNo, bankRef, note) {
  const ref = limit(bankRef, 128);
  if (ref.length < 6) throw httpError(400, 'bank_ref (the transaction hash or reference from the bank app) is required');

  await inTransaction(async (client) => {
    const order = await orderRow(orderNo, client, true);
    if (!order) throw httpError(404, 'Order not found');
    if (order.payment_method !== 'KHQR') throw httpError(400, 'This order is not paid with KHQR');
    if (order.payment_status === 'PAID') throw httpError(409, 'This order is already paid');
    if (!['PENDING_PAYMENT', 'CANCELLED'].includes(order.status)) throw httpError(409, 'This order cannot be confirmed now');

    const last = await latestPayment(order.id, client);
    const text = 'Confirmed by admin' + (note ? ': ' + limit(note, 300) : '');
    if (last && ['PENDING', 'FAILED', 'EXPIRED'].includes(last.status)) {
      await client.query(
        `UPDATE payments SET status = 'PAID', bank_ref = $2, paid_at = now(), confirmed_by = $3, note = $4 WHERE id = $1`,
        [last.id, ref, adminId, text]
      );
    } else {
      await client.query(
        `INSERT INTO payments (order_id, method, status, amount, currency, bank_ref, paid_at, confirmed_by, note)
         VALUES ($1, 'KHQR', 'PAID', $2, 'USD', $3, now(), $4, $5)`,
        [order.id, order.total, ref, adminId, text]
      );
    }
    await OrderModel.addLog(client, order.id, { type: 'PAYMENT', from: last ? last.status : null, to: 'PAID', by: adminId, note: text });

    // Same as a Bakong payment: a waiting order is placed, a cancelled one stays cancelled
    if (order.status === 'PENDING_PAYMENT') {
      await client.query("UPDATE orders SET status = 'PLACED', payment_status = 'PAID' WHERE id = $1", [order.id]);
      await OrderModel.addLog(client, order.id, { from: 'PENDING_PAYMENT', to: 'PLACED', by: adminId, note: 'Paid with KHQR' });
    } else {
      await client.query("UPDATE orders SET payment_status = 'PAID' WHERE id = $1", [order.id]);
    }
  });

  const fresh = await OrderModel.findByNo(String(orderNo));
  if (fresh.status === 'PLACED') {
    OrderTelegram().orderChanged(fresh.order_no, 'created');
    orderService().notifyCustomer(fresh, 'Payment received (KHQR).');
  } else {
    OrderTelegram().orderChanged(fresh.order_no, 'refresh');
  }
  return fresh;
}

// POST /api/admin/orders/:orderNo/payment/refund { note } — the money was sent back by hand (business logic §6)
async function refundByAdmin(adminId, orderNo, note) {
  await inTransaction(async (client) => {
    const order = await orderRow(orderNo, client, true);
    if (!order) throw httpError(404, 'Order not found');
    if (order.status !== 'CANCELLED') throw httpError(409, 'Only a cancelled order can be refunded');
    if (order.payment_status !== 'PAID') throw httpError(409, 'This order has no payment to refund');

    const text = 'Refunded by admin' + (note ? ': ' + limit(note, 300) : '');
    await client.query(
      `UPDATE payments SET status = 'REFUNDED', note = $3, confirmed_by = $2
       WHERE id = (SELECT id FROM payments WHERE order_id = $1 AND status = 'PAID' ORDER BY id DESC LIMIT 1)`,
      [order.id, adminId, text]
    );
    await client.query("UPDATE orders SET payment_status = 'REFUNDED' WHERE id = $1", [order.id]);
    await OrderModel.addLog(client, order.id, { type: 'PAYMENT', from: 'PAID', to: 'REFUNDED', by: adminId, note: text });
  });
  const fresh = await OrderModel.findByNo(String(orderNo));
  OrderTelegram().orderChanged(fresh.order_no, 'refresh');
  orderService().notifyCustomer(fresh, 'Your payment was refunded.');
  return fresh;
}

// GET /api/admin/payments/bakong — mode and today's Bakong calls
async function bakongStatus() {
  return {
    mode: bakong.mode(),
    ready: bakong.isReady(),
    missing: bakong.missingSettings(),
    account_id: bakong.accountId(),
    calls_today: bakong.isMock() ? 0 : await bakong.usedToday(),
    daily_limit: bakong.dailyLimit(),
    poll_seconds: pollSeconds(),
  };
}

// ---------------------------------------------------------------- worker

let warnedDay = null;
async function warnLimit() {
  const day = new Date().toDateString();
  if (warnedDay === day) return;
  warnedDay = day;
  console.warn('Bakong daily limit reached: KHQR payments are not checked automatically until tomorrow.');
  notifyAdmin(
    '⚠️ <b>Bakong</b> · ប្រើអស់ ' + bakong.dailyLimit() + ' ដងសម្រាប់ថ្ងៃនេះហើយ\n' +
      'ការបង់ KHQR មិនត្រូវបានពិនិត្យដោយស្វ័យប្រវត្តិទេ រហូតដល់ថ្ងៃស្អែក · សូមពិនិត្យក្នុងកម្មវិធីធនាគារ ហើយបញ្ជាក់ដោយដៃ'
  );
}

// Orders whose payment time ended: one last check, then cancel the ones still unpaid
async function expireDue() {
  const { rows: due } = await db.query(
    `SELECT id::int AS id FROM orders
     WHERE status = 'PENDING_PAYMENT' AND payment_expires_at <= now() ORDER BY id LIMIT 50`
  );
  if (!due.length) return 0;

  const last = await checkPayments(await waitingPayments(due.map((o) => o.id)));
  if (!last.ok && last.reason === 'daily_limit') await warnLimit();

  let cancelled = 0;
  for (const { id } of due) {
    const done = await inTransaction(async (client) => {
      const { rows } = await client.query(
        "SELECT id, order_no, status FROM orders WHERE id = $1 AND status = 'PENDING_PAYMENT' FOR UPDATE",
        [id]
      );
      const order = rows[0];
      if (!order) return null; // paid in the last check, or already handled
      await client.query("UPDATE orders SET status = 'CANCELLED', payment_status = 'EXPIRED' WHERE id = $1", [id]);
      await client.query("UPDATE payments SET status = 'EXPIRED' WHERE order_id = $1 AND status = 'PENDING'", [id]);
      await OrderModel.restock(client, id);
      await OrderModel.addLog(client, id, { type: 'PAYMENT', from: 'PENDING', to: 'EXPIRED', note: 'Payment time ended' });
      await OrderModel.addLog(client, id, { from: 'PENDING_PAYMENT', to: 'CANCELLED', note: 'Not paid in time' });
      return order.order_no;
    });
    if (done) {
      cancelled++;
      const fresh = await OrderModel.findByNo(done);
      orderService().notifyCustomer(fresh, 'The payment time ended, so the order was cancelled.');
    }
  }
  return cancelled;
}

// Background check of all waiting QR codes (only when at least one is still PENDING)
async function pollWaiting() {
  const list = await waitingPayments();
  if (!list.some((p) => p.status === 'PENDING')) return;
  const result = await checkPayments(list, { keep: KEEP_FOR_CUSTOMERS });
  if (!result.ok && result.reason === 'daily_limit') await warnLimit();
  else if (!result.ok && result.reason !== 'not_configured') console.error('Bakong check failed: ' + result.reason);
}

let timer = null;
let running = false;
let lastPoll = 0;

async function tick() {
  if (running) return;
  running = true;
  try {
    await expireDue();
    if (Date.now() - lastPoll >= pollSeconds() * 1000) {
      lastPoll = Date.now();
      await pollWaiting();
    }
  } catch (err) {
    console.error('Payment worker: ' + err.message);
  } finally {
    running = false;
  }
}

// Started by server.js. Expiry is looked at every 5 s; Bakong is asked every BAKONG_POLL_SECONDS.
function startPaymentWorker() {
  if (timer) return;
  const missing = bakong.missingSettings();
  console.log(
    'KHQR payments: BAKONG_MODE=' + bakong.mode() +
      (missing.length ? ' · KHQR is off until ' + missing.join(', ') + ' is set in Backend/.env' : '') +
      (canSimulate() ? ' · payments are simulated (no real money)' : '')
  );
  timer = setInterval(tick, 5000);
  timer.unref();
  tick();
}

function stopPaymentWorker() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = {
  khqrAvailable,
  createPayment,
  getForUser,
  checkNow,
  newQr,
  simulate,
  confirmByAdmin,
  refundByAdmin,
  bakongStatus,
  expireDue,
  pollWaiting,
  startPaymentWorker,
  stopPaymentWorker,
};
