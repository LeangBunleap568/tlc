// P1 business rules (run: node --test Backend/tests)
// No PostgreSQL, Telegram or Bakong is used: the database and the notifiers are replaced by small fakes
// in memory, so these tests can never change real data.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const SRC = path.join(__dirname, '..', '..', 'src');
const stub = (rel, exports) => {
  const file = require.resolve(path.join(SRC, rel));
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
  return exports;
};

// ---------------------------------------------------------------- fakes
const state = { orders: new Map(), restocks: 0, logs: [], stale: new Map(), sql: [] };
const reset = () => {
  state.orders.clear();
  state.stale.clear();
  state.restocks = 0;
  state.logs = [];
  state.sql = [];
};
const order = (o) => {
  const row = Object.assign(
    { id: 1, order_no: 'TLC000001', user_id: 7, status: 'PLACED', payment_method: 'COD', payment_status: 'PENDING',
      delivery_attempts: 0, subtotal: 20, shipping_fee: 1.5, total: 21.5 },
    o
  );
  state.orders.set(row.id, row);
  state.stale.set(row.order_no, Object.assign({}, row)); // what a request read before it started its transaction
  return row;
};

function fakeQuery(sql, params = []) {
  state.sql.push(sql);
  const o = state.orders.get(params[0]);
  if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [], rowCount: 0 };
  if (/SELECT status, payment_status FROM orders WHERE id = \$1 FOR UPDATE/.test(sql)) {
    return { rows: [{ status: o.status, payment_status: o.payment_status }], rowCount: 1 };
  }
  if (/UPDATE orders SET status = 'CANCELLED' WHERE id = \$1 AND status = \$2/.test(sql)) {
    if (o.status !== params[1]) return { rows: [], rowCount: 0 };
    o.status = 'CANCELLED';
    return { rows: [], rowCount: 1 };
  }
  if (/UPDATE orders SET status = \$2::order_status/.test(sql)) {
    if (!/AND status = \$3/.test(sql) || o.status === params[2]) {
      o.status = params[1];
      return { rows: [], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }
  if (/UPDATE orders SET delivery_attempts/.test(sql)) {
    if (o.status !== 'SHIPPED' || o.delivery_attempts !== params[2]) return { rows: [], rowCount: 0 };
    o.delivery_attempts = params[1];
    return { rows: [], rowCount: 1 };
  }
  if (/FROM districts/.test(sql)) return { rows: [{ id: 3, fee: 2.5 }], rowCount: 1 };
  if (/free_shipping_min_usd::float AS free_min/.test(sql)) return { rows: [{ free_min: 50 }], rowCount: 1 };
  if (/UPDATE orders SET recipient_name/.test(sql)) {
    o.shipping_fee = params[10];
    return { rows: [], rowCount: 1 };
  }
  if (/FROM settings/.test(sql)) return { rows: [state.settings], rowCount: 1 };
  throw new Error('Unexpected SQL in test: ' + sql.slice(0, 80));
}
const fakeDb = stub('config/db.js', {
  query: async (sql, params) => fakeQuery(sql, params),
  connect: async () => ({ query: async (sql, params) => fakeQuery(sql, params), release() {} }),
});

stub('models/orderModel.js', {
  findByNo: async (no) => {
    const s = state.stale.get(String(no));
    return s ? Object.assign({}, s) : null;
  },
  restock: async () => {
    state.restocks++;
  },
  addLog: async (client, id, log) => {
    state.logs.push(log);
  },
  logsFor: async () => [],
  findByUserAndKey: async () => null,
  keyExists: async () => false,
});
stub('models/userModel.js', { findById: async () => ({ id: 7, is_verified: true, telegram_chat_id: null, language: 'en' }) });
stub('services/orderTelegram.js', { orderChanged: async () => {} });
stub('services/paymentService.js', { khqrAvailable: async () => true, createPayment: async () => 1 });
stub('utils/telegram.js', { sendTelegram: async () => null, notifyAdmin: async () => null });
stub('services/telegramLinkService.js', { botUsername: async () => null, createDelivererLinkCode: () => 'x' });
const adminModel = stub('models/adminModel.js', { updateSettings: async (s) => (adminModel.saved = s) });

const OrderService = require(path.join(SRC, 'services/orderService.js'));

const ADDRESS = {
  address: {
    recipient_name: 'Dara', phone: '012345678', district_id: 3, sangkat: 'Boeung Keng Kang 1',
    street_detail: 'St 57, #12', latitude: 11.55, longitude: 104.92,
  },
};
const rejects409 = (promise, re) =>
  assert.rejects(promise, (err) => err.status === 409 && (!re || re.test(err.message)));

// ---------------------------------------------------------------- Task 1: address lock
test('address change is refused once the KHQR payment is PAID', async () => {
  reset();
  order({ payment_method: 'KHQR', payment_status: 'PAID', status: 'PLACED' });
  await rejects409(OrderService.changeAddress(7, 'TLC000001', ADDRESS), /paid order/);
  assert.ok(!state.sql.some((s) => /UPDATE orders SET recipient_name/.test(s)), 'no address was written');
});

test('address change is refused when the order became PAID after it was read (checked again on the locked row)', async () => {
  reset();
  const row = order({ payment_method: 'KHQR', payment_status: 'PENDING', status: 'PLACED' });
  row.payment_status = 'PAID'; // paid between the first read and the transaction
  await rejects409(OrderService.changeAddress(7, 'TLC000001', ADDRESS), /paid order/);
  assert.ok(state.sql.includes('ROLLBACK'));
  assert.ok(!state.sql.some((s) => /UPDATE orders SET recipient_name/.test(s)));
});

test('an unpaid COD order before PACKING can still change its address; the fee follows the new district', async () => {
  reset();
  const row = order({ payment_method: 'COD', payment_status: 'PENDING', status: 'CONFIRMED', shipping_fee: 1.5 });
  await OrderService.changeAddress(7, 'TLC000001', ADDRESS);
  assert.equal(row.shipping_fee, 2.5); // district fee, not the old fee (the "keep old fee" rule is removed)
  assert.ok(state.sql.includes('COMMIT'));
});

test('address change after PACKING is still refused (existing rule kept)', async () => {
  reset();
  order({ status: 'PACKING' });
  await rejects409(OrderService.changeAddress(7, 'TLC000001', ADDRESS), /no longer be changed/);
});

// ---------------------------------------------------------------- Task 5: stock is put back once
test('two cancels of the same order put the stock back only once', async () => {
  reset();
  order({ status: 'PLACED' });
  await OrderService.cancelByCustomer(7, 'TLC000001', 'changed my mind');
  // The second request read the order before the first one finished, so it still sees PLACED
  await rejects409(OrderService.changeStatus(99, 'TLC000001', 'CANCELLED', 'admin cancel'), /changed by someone else/);
  assert.equal(state.restocks, 1);
  assert.equal(state.orders.get(1).status, 'CANCELLED');
  assert.equal(state.logs.filter((l) => l.to === 'CANCELLED').length, 1);
});

test('the same admin status step pressed twice changes the order once', async () => {
  reset();
  order({ status: 'PLACED' });
  await OrderService.changeStatus(99, 'TLC000001', 'CONFIRMED');
  await rejects409(OrderService.changeStatus(99, 'TLC000001', 'CONFIRMED'), /changed by someone else/);
  assert.equal(state.logs.filter((l) => l.to === 'CONFIRMED').length, 1);
});

test('a failed delivery pressed twice counts once (no early cancel, no double restock)', async () => {
  reset();
  order({ status: 'SHIPPED', delivery_attempts: 0 });
  await OrderService.deliveryFailed(99, 'TLC000001');
  await rejects409(OrderService.deliveryFailed(99, 'TLC000001'), /changed by someone else/);
  assert.equal(state.orders.get(1).delivery_attempts, 1);
  assert.equal(state.orders.get(1).status, 'SHIPPED');
  assert.equal(state.restocks, 0);
});

test('second failed delivery still cancels and puts the stock back once (existing rule kept)', async () => {
  reset();
  order({ status: 'SHIPPED', delivery_attempts: 1 });
  await OrderService.deliveryFailed(99, 'TLC000001');
  assert.equal(state.orders.get(1).status, 'CANCELLED');
  assert.equal(state.restocks, 1);
});

// ---------------------------------------------------------------- Task 2: ABA
test('an ABA order is refused by the backend', async () => {
  reset();
  for (const m of ['ABA', 'ABA_PAYWAY', 'aba']) {
    await assert.rejects(OrderService.createOrder(7, { payment_method: m }), (e) => e.status === 400 && /ABA/.test(e.message));
  }
});

test('admin settings refuse "aba" in pay_methods and ignore province_fee_usd', async () => {
  const admin = require(path.join(SRC, 'controllers/adminController.js'));
  const res = { json() {} };
  await assert.rejects(admin.updateSettings({ body: { pay_methods: 'cod,aba' } }, res), (e) => e.status === 400 && /ABA/.test(e.message));
  await assert.rejects(admin.updateSettings({ body: { pay_methods: 'cod,paypal' } }, res), (e) => e.status === 400);

  stub('models/storeModel.js', { getSettings: async () => ({}) });
  delete require.cache[require.resolve(path.join(SRC, 'controllers/adminController.js'))];
  const admin2 = require(path.join(SRC, 'controllers/adminController.js'));
  await admin2.updateSettings({ body: { pay_methods: 'cod,khqr', province_fee_usd: 9 } }, res);
  assert.equal(adminModel.saved.pay_methods, 'cod,khqr');
  assert.ok(!('province_fee_usd' in adminModel.saved));
  delete require.cache[require.resolve(path.join(SRC, 'models/storeModel.js'))];
});

test('shop settings never offer ABA or a province fee, even if the database still says "khqr,aba"', async () => {
  delete require.cache[require.resolve(path.join(SRC, 'models/storeModel.js'))];
  const store = require(path.join(SRC, 'models/storeModel.js'));
  state.settings = { id: 1, pay_methods: 'khqr,aba', pp_fee_usd: 1.5 };
  const s = await store.getSettings();
  assert.equal(s.pay_methods, 'khqr');
  assert.ok(!('province_fee_usd' in s));
  assert.ok(!state.sql.some((q) => /province_fee_usd/.test(q)));
});

// ---------------------------------------------------------------- Task 4: mock payments
test('mock (simulated) payments are never accepted with NODE_ENV=production', async () => {
  const bakong = require(path.join(SRC, 'services/bakongClient.js'));
  const env = { mode: process.env.BAKONG_MODE, node: process.env.NODE_ENV };
  try {
    process.env.BAKONG_MODE = 'mock';
    process.env.NODE_ENV = 'production';
    assert.equal(bakong.isReady(), false, 'KHQR is not offered with mock in production');
    assert.throws(() => bakong.simulatePaid('abc', { amount: 1 }));
    const r = await bakong.checkMd5List(['abc']);
    assert.equal(r.ok, false);

    process.env.NODE_ENV = 'development';
    assert.equal(bakong.isReady(), true, 'mock still works for development');
  } finally {
    if (env.mode === undefined) delete process.env.BAKONG_MODE; else process.env.BAKONG_MODE = env.mode;
    if (env.node === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = env.node;
  }
});
void fakeDb;
