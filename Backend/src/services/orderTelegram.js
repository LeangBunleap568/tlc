// Orders in Telegram (business logic §7–§8):
//  - every order has ONE card in the admin group: a photo of the first item, the details and buttons.
//    The card is edited when the order changes, so the group shows one message per order.
//  - admins press buttons on the card: Confirm, Packing, choose a deliverer (→ SHIPPED), Cancel.
//  - the chosen deliverer gets the job in a private chat with the bot and reports
//    "delivered" (+ proof photo) or "not delivered". A report only waits for an admin:
//    the deliverer never changes the order status. An admin confirms it on the card.
// Nothing here throws into the order flow: Telegram problems are logged only.

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const db = require('../config/db');
const OrderModel = require('../models/orderModel');
const tg = require('../utils/telegram');
const { UPLOAD_DIR, saveUpload, restoreUpload } = require('./uploadStore');

const esc = tg.esc;

// orderService requires this file, so load it only when a button needs it
const orderService = () => require('./orderService');

// ---------------------------------------------------------------- data

// The order (same shape as the API) plus the Telegram columns
async function load(orderNo) {
  const order = await OrderModel.findByNo(String(orderNo));
  if (!order) return null;
  const { rows } = await db.query(
    `SELECT o.tg_admin_msg_id::text AS tg_admin_msg_id, o.tg_admin_is_photo, o.tg_deliverer_msg_id::text AS tg_deliverer_msg_id,
            o.delivery_report, o.delivery_reported_at, o.tg_proof_file_id,
            dl.telegram_chat_id::text AS deliverer_chat_id
     FROM orders o LEFT JOIN deliverers dl ON dl.id = o.deliverer_id WHERE o.id = $1`,
    [order.id]
  );
  const last = await db.query(
    `SELECT u.full_name AS by_name, l.created_at, l.note
     FROM order_logs l LEFT JOIN users u ON u.id = l.changed_by
     WHERE l.order_id = $1 AND l.log_type = 'ORDER' ORDER BY l.id DESC LIMIT 1`,
    [order.id]
  );
  return Object.assign(order, rows[0], { last: last.rows[0] || null });
}

const TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Phnom_Penh',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const when = (d) => (d ? TIME.format(new Date(d)).replace(',', '') : '');
const usd = (n) => '$' + Number(n || 0).toFixed(2);
const khr = (o) => Math.round(Number(o.total) * Number(o.khr_rate || 0)).toLocaleString('en-US') + '៛';
const codDue = (o) => o.payment_method === 'COD' && o.payment_status !== 'PAID';
const province = (o) => (o.district_province === 'Kandal' ? 'ខេត្តកណ្តាល' : '');
const address = (o) =>
  [o.street_detail, o.sangkat, o.district_name_km || o.district_name_en, province(o)].filter(Boolean).join(', ');
// The address as a link that opens Google Maps (HTML)
const addressLink = (o) => (o.map_url ? '<a href="' + esc(o.map_url) + '">' + esc(address(o)) + '</a> 🗺' : esc(address(o)));
// How many pieces the order has (so the deliverer knows what to bring)
const itemCount = (o) => o.items.reduce((n, i) => n + Number(i.quantity || 0), 0);
const by = (o) => (o.last ? ' · ' + esc(o.last.by_name || 'ប្រព័ន្ធ') + ' · ' + when(o.last.created_at) : '');

// ---------------------------------------------------------------- admin card

function statusLines(o) {
  const dl = esc(o.deliverer_name || '');
  switch (o.status) {
    case 'PENDING_PAYMENT':
      return ['⏳ <b>PENDING PAYMENT</b> · រង់ចាំការបង់ប្រាក់'];
    case 'PLACED':
      return o.payment_method === 'COD'
        ? ['🟡 <b>PLACED</b> · សូមទូរស័ព្ទបញ្ជាក់ជាមួយ Customer']
        : ['🟡 <b>PLACED</b> · ✅ បានបង់រួចតាម ' + esc(o.payment_method)];
    case 'CONFIRMED':
      return ['🔵 <b>CONFIRMED</b>' + by(o)];
    case 'PACKING':
      return ['📦 <b>PACKING</b>' + by(o) + (o.deliverer_name ? '\n🛵 អ្នកដឹក៖ ' + dl : '')];
    case 'SHIPPED': {
      const out = ['🚚 <b>SHIPPED</b> · អ្នកដឹក៖ ' + dl];
      if (!o.deliverer_chat_id) out.push('⚠️ ' + dl + ' មិនទាន់ភ្ជាប់ Telegram');
      if (o.delivery_attempts > 0) out.push('🔁 ដឹកមិនដល់រួច ' + o.delivery_attempts + ' ដង');
      if (o.delivery_report === 'DELIVERED') {
        out.push('<b>📷 ' + dl + ' ថាដឹកដល់ហើយ</b> · ' + when(o.delivery_reported_at));
        if (codDue(o)) out.push('💵 COD ត្រូវប្រគល់៖ <b>' + usd(o.total) + ' / ' + khr(o) + '</b>');
      } else if (o.delivery_report === 'FAILED') {
        out.push('<b>🔁 ' + dl + ' ថាដឹកមិនដល់</b> · ' + when(o.delivery_reported_at));
        out.push(o.delivery_attempts + 1 >= 2 ? '⚠️ លើកទី ២៖ បញ្ជាក់ → Order ត្រូវ Cancel' : 'បញ្ជាក់ → ដឹកម្តងទៀតថ្ងៃស្អែក');
      } else {
        out.push('⏳ រង់ចាំអ្នកដឹករាយការណ៍');
      }
      return out;
    }
    case 'DELIVERED':
      return ['🟢 <b>DELIVERED</b>' + by(o) + (o.deliverer_name ? '\n🛵 ' + dl : '')];
    case 'CANCELLED':
      return ['⛔ <b>CANCELLED</b>' + by(o) + (o.last && o.last.note ? '\n' + esc(o.last.note) : '')];
    default:
      return [esc(o.status)];
  }
}

// HTML text of the card. Photo captions are limited to 1024 characters, so long item lists are cut.
function cardText(o) {
  const build = (maxItems) => {
    const items = o.items.slice(0, maxItems).map(
      (i) =>
        '• ' + esc(i.product_name) + ' · ' + esc([i.size, i.color].filter(Boolean).join(' / ')) + ' × ' + i.quantity +
        ' — ' + usd(i.unit_price * i.quantity)
    );
    if (o.items.length > maxItems) items.push('… +' + (o.items.length - maxItems) + ' មុខទៀត');
    const pay =
      o.payment_method === 'COD'
        ? 'COD' + (o.payment_status === 'PAID' ? ' · ✅ បានទទួលលុយ' : '')
        : esc(o.payment_method) + ' · ' + esc(o.payment_status);
    return [
      '🛍 <b>#' + esc(o.order_no) + '</b> · ' + when(o.created_at),
      ...statusLines(o),
      '',
      '👤 ' + esc(o.recipient_name) + ' · ' + esc(o.phone) + (o.phone2 ? ' / ' + esc(o.phone2) : ''),
      '📍 ' + addressLink(o),
      o.address_note ? '📝 ' + esc(o.address_note) : null,
      '',
      ...items,
      '🚚 ថ្លៃដឹក ' + usd(o.shipping_fee),
      '💰 <b>' + usd(o.total) + ' / ' + khr(o) + '</b> · ' + pay,
    ]
      .filter((l) => l !== null)
      .join('\n');
  };
  let n = Math.min(o.items.length, 8);
  let text = build(n);
  while (text.length > 1000 && n > 1) text = build(--n);
  return text.slice(0, 1024);
}

const mapBtn = (o) => ({ text: '🗺 Map', url: o.map_url });
const A = (act, o, arg) => 'a:' + act + ':' + o.order_no + (arg !== undefined ? ':' + arg : '');

// Buttons on the card. mode: null, 'pick' (deliverer list), or an action waiting for "yes"
async function cardButtons(o, mode) {
  if (mode === 'pick') {
    const { rows } = await db.query(
      'SELECT id, full_name, telegram_chat_id IS NOT NULL AS linked FROM deliverers WHERE is_active ORDER BY full_name LIMIT 20'
    );
    const btns = rows.map((d) => ({ text: (d.linked ? '🛵 ' : '📵 ') + d.full_name, data: A('pick', o, d.id) }));
    const out = [];
    for (let i = 0; i < btns.length; i += 2) out.push(btns.slice(i, i + 2));
    out.push([{ text: '↩️ ត្រឡប់', data: A('back', o) }]);
    return out;
  }
  const ask = {
    cxl: '⚠️ បាទ Cancel Order',
    dlv: '⚠️ បាទ ដឹកដល់ហើយ',
    fail: '⚠️ បាទ ដឹកមិនដល់',
  }[mode];
  if (ask) return [[{ text: ask, data: A(mode + 'Y', o) }, { text: '↩️ ទេ', data: A('back', o) }]];

  switch (o.status) {
    case 'PLACED':
      return [[{ text: '✅ Confirm', data: A('conf', o) }, { text: '❌ Cancel', data: A('cxl', o) }], [mapBtn(o)]];
    case 'CONFIRMED':
      return [[{ text: '📦 Packing', data: A('pack', o) }, { text: '❌ Cancel', data: A('cxl', o) }], [mapBtn(o)]];
    case 'PACKING':
      return [[{ text: '🚚 ជ្រើសអ្នកដឹក', data: A('ship', o) }], [mapBtn(o)]];
    case 'SHIPPED':
      if (o.delivery_report === 'DELIVERED') {
        return [[{ text: '✅ បញ្ជាក់ DELIVERED', data: A('dlvY', o) }, { text: '↩️ មិនទាន់', data: A('rej', o) }]];
      }
      if (o.delivery_report === 'FAILED') {
        return [[{ text: '✅ បញ្ជាក់ដឹកមិនដល់', data: A('failY', o) }, { text: '↩️ មិនទាន់', data: A('rej', o) }]];
      }
      // Admin can still finish it here (for a deliverer who is not on Telegram)
      return [[{ text: '✅ ដឹកដល់', data: A('dlv', o) }, { text: '🔁 ដឹកមិនដល់', data: A('fail', o) }], [mapBtn(o)]];
    default:
      return [];
  }
}

// The first photo of one product that we can read (a file, a data URL or an https link), or null
async function photoOfProduct(productId) {
  if (!productId) return null;
  const { rows } = await db.query('SELECT images FROM products WHERE id = $1', [productId]);
  const src = rows[0] && rows[0].images && rows[0].images[0];
  if (!src) return null;
  const local = /^\/api\/uploads\/(products)\/([A-Za-z0-9._-]+)$/.exec(src);
  if (local) {
    try {
      await restoreUpload(local[1] + '/' + local[2]);
      return { buffer: await fs.readFile(path.join(UPLOAD_DIR, local[1], local[2])), name: local[2] };
    } catch {
      return null;
    }
  }
  const data = /^data:image\/(png|jpe?g|webp);base64,(.+)$/.exec(src);
  if (data) return { buffer: Buffer.from(data[2], 'base64'), name: 'photo.' + data[1].replace('jpeg', 'jpg') };
  if (/^https:\/\//i.test(src)) return { url: src };
  return null;
}

// The product photo for a new card: first item photo that we can read
async function productPhoto(o) {
  for (const item of o.items) {
    const photo = await photoOfProduct(item.product_id);
    if (photo) return photo;
  }
  return null;
}

// With 2 or more items: one album under the card with a photo of every item, so admins see all of them
async function postItemPhotos(o) {
  if (o.items.length < 2 || !o.tg_admin_msg_id) return;
  const photos = [];
  for (const item of o.items.slice(0, 10)) {
    const photo = await photoOfProduct(item.product_id).catch(() => null);
    if (!photo) continue;
    photo.caption = item.product_name + ' · ' + [item.size, item.color].filter(Boolean).join(' / ') + ' × ' + item.quantity;
    photos.push(photo);
  }
  await tg.sendAlbum(tg.adminChat(), photos, { thread: tg.adminThread(), replyTo: Number(o.tg_admin_msg_id), silent: true });
}

// Posts the card in the admin group and remembers its message id
async function postCard(o) {
  const chat = tg.adminChat();
  if (!chat || !process.env.TELEGRAM_BOT_TOKEN) return;
  const text = cardText(o);
  const opts = { html: true, buttons: await cardButtons(o), thread: tg.adminThread() };
  let isPhoto = false;
  let msg = null;
  const photo = await productPhoto(o).catch(() => null);
  if (photo) {
    msg = await tg.sendPhoto(chat, photo, text, opts);
    isPhoto = !!msg;
  }
  if (!msg) msg = await tg.sendTelegram(chat, text, { ...opts, full: true });
  if (!msg) return;
  await db.query('UPDATE orders SET tg_admin_msg_id = $2, tg_admin_is_photo = $3 WHERE id = $1', [o.id, msg.message_id, isPhoto]);
  o.tg_admin_msg_id = String(msg.message_id);
  o.tg_admin_is_photo = isPhoto;
  await postItemPhotos(o).catch((err) => console.error('Telegram item photos: ' + err.message));
}

// Edits the card to match the order. Orders without a card (made before this feature,
// or when Telegram was down) get a new card while they are still open.
async function refreshCard(o, mode = null) {
  if (!o.tg_admin_msg_id) {
    if (!['DELIVERED', 'CANCELLED'].includes(o.status)) await postCard(o);
    return;
  }
  const chat = tg.adminChat();
  const text = cardText(o);
  const opts = { html: true, buttons: await cardButtons(o, mode) };
  if (o.tg_admin_is_photo && o.tg_proof_file_id) {
    await tg.editPhoto(chat, o.tg_admin_msg_id, o.tg_proof_file_id, text, opts);
  } else {
    await tg.editMessage(chat, o.tg_admin_msg_id, text, { isPhoto: o.tg_admin_is_photo, ...opts });
  }
}

// A short message under the card, so admins' phones ring for things they did not do themselves
function adminNotice(o, text, extra = {}) {
  return tg.notifyAdmin(text, { html: true, replyTo: o.tg_admin_msg_id ? Number(o.tg_admin_msg_id) : undefined, ...extra });
}

// ---------------------------------------------------------------- deliverer chat

const waitingPhoto = new Map(); // deliverer chat id -> order no (after "delivered" was pressed)
const D = (act, o) => 'd:' + act + ':' + o.order_no;

function jobText(o, chatId) {
  const lines = [
    '🚚 <b>Order #' + esc(o.order_no) + '</b>',
    '👤 ' + esc(o.recipient_name) + ' · ' + esc(o.phone) + (o.phone2 ? ' / ' + esc(o.phone2) : ''),
    '📍 ' + addressLink(o),
    '📦 ' + itemCount(o) + ' មុខ',
    o.address_note ? '📝 ' + esc(o.address_note) : null,
    codDue(o) ? '💵 ប្រមូល COD៖ <b>' + usd(o.total) + ' / ' + khr(o) + '</b>' : '✅ បានបង់រួច (មិនបាច់ប្រមូលលុយ)',
    o.delivery_attempts > 0 ? '🔁 ដឹកមិនដល់រួច ' + o.delivery_attempts + ' ដង' : null,
    '',
  ];
  if (o.status === 'DELIVERED') lines.push('🟢 Admin បានបញ្ជាក់ថាដឹកដល់ · អរគុណ!');
  else if (o.status === 'CANCELLED') lines.push('⛔ Order ត្រូវបាន Cancel · សូមយកទំនិញត្រឡប់មកហាងវិញ');
  else if (o.status !== 'SHIPPED') lines.push('↩️ Order នេះលែងស្ថិតក្នុងការដឹកហើយ');
  else if (o.delivery_report) lines.push('⏳ បានរាយការណ៍ (' + (o.delivery_report === 'DELIVERED' ? 'ដឹកដល់' : 'ដឹកមិនដល់') + ') · រង់ចាំ Admin បញ្ជាក់');
  else if (waitingPhoto.get(String(chatId)) === o.order_no) lines.push('📷 <b>សូមផ្ញើរូបថតភស្តុតាងមកទីនេះ</b>');
  else lines.push('ពេលដឹករួច ចុចប៊ូតុងខាងក្រោម 👇');
  return lines.filter((l) => l !== null).join('\n');
}

function jobButtons(o, chatId, mode) {
  if (o.status !== 'SHIPPED' || o.delivery_report) return [];
  if (mode === 'fail') return [[{ text: '⚠️ បាទ ដឹកមិនដល់', data: D('failY', o) }, { text: '↩️ ទេ', data: D('back', o) }]];
  if (waitingPhoto.get(String(chatId)) === o.order_no) return [[{ text: '❌ បោះបង់', data: D('back', o) }]];
  return [[{ text: '✅ ដឹកដល់ហើយ', data: D('done', o) }, { text: '🔁 ដឹកមិនដល់', data: D('fail', o) }], [mapBtn(o)]];
}

async function sendJob(o) {
  const msg = await tg.sendTelegram(o.deliverer_chat_id, jobText(o, o.deliverer_chat_id), {
    html: true,
    buttons: jobButtons(o, o.deliverer_chat_id),
    full: true,
  });
  if (msg) {
    await db.query('UPDATE orders SET tg_deliverer_msg_id = $2 WHERE id = $1', [o.id, msg.message_id]);
    o.tg_deliverer_msg_id = String(msg.message_id);
  }
  return msg;
}

async function refreshJob(o, mode = null) {
  if (!o.tg_deliverer_msg_id || !o.deliverer_chat_id) return;
  await tg.editMessage(o.deliverer_chat_id, o.tg_deliverer_msg_id, jobText(o, o.deliverer_chat_id), {
    html: true,
    buttons: jobButtons(o, o.deliverer_chat_id, mode),
  });
}

// ---------------------------------------------------------------- called by orderService

// One change at a time per order, so a card is never posted twice
const queues = new Map();
function serial(orderNo, work) {
  const prev = queues.get(orderNo) || Promise.resolve();
  const next = prev.then(work).catch((err) => console.error('Telegram order ' + orderNo + ': ' + err.message));
  queues.set(orderNo, next);
  next.finally(() => {
    if (queues.get(orderNo) === next) queues.delete(orderNo);
  });
  return next;
}

// event: created | status | deliverer | failed | customerCancelled | address
function orderChanged(orderNo, event) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return Promise.resolve();
  return serial(String(orderNo), async () => {
    const o = await load(orderNo);
    if (!o) return;

    if (event === 'created') {
      if (!o.tg_admin_msg_id) await postCard(o);
      return;
    }
    await refreshCard(o);

    if (event === 'status' && o.status === 'SHIPPED' && !o.tg_deliverer_msg_id) {
      if (o.deliverer_chat_id) await sendJob(o);
    } else {
      if (o.status !== 'SHIPPED' && o.deliverer_chat_id) waitingPhoto.delete(String(o.deliverer_chat_id));
      await refreshJob(o);
    }

    // Tell the deliverer how the delivery ended
    let endText = null;
    if (event === 'status' && o.status === 'DELIVERED') endText = '🟢 Admin បានបញ្ជាក់ #' + o.order_no + ' ថាដឹកដល់ · អរគុណ!';
    else if (event === 'failed') {
      endText =
        o.status === 'CANCELLED'
          ? '⛔ #' + o.order_no + ' ត្រូវ Cancel (ដឹកមិនដល់លើកទី ២) · សូមយកទំនិញត្រឡប់មកហាងវិញ'
          : '🔁 #' + o.order_no + ' កត់ត្រាថាដឹកមិនដល់ · សូមដឹកម្តងទៀតថ្ងៃស្អែក';
    } else if (o.status === 'CANCELLED') endText = '⛔ #' + o.order_no + ' ត្រូវ Cancel · សូមយកទំនិញត្រឡប់មកហាងវិញ';

    if (endText && o.tg_deliverer_msg_id && o.deliverer_chat_id) {
      await tg.sendTelegram(o.deliverer_chat_id, endText);
    }

    if (event === 'customerCancelled') await adminNotice(o, '❌ Customer បាន Cancel <b>#' + esc(o.order_no) + '</b>');
    if (event === 'address') await adminNotice(o, '📍 Customer បានប្តូរអាសយដ្ឋាន <b>#' + esc(o.order_no) + '</b>');
  });
}

// ---------------------------------------------------------------- buttons

async function adminByTelegram(telegramUserId) {
  const { rows } = await db.query(
    "SELECT id::int AS id, full_name FROM users WHERE role = 'ADMIN' AND telegram_chat_id = $1",
    [telegramUserId]
  );
  return rows[0];
}

async function delivererByTelegram(telegramUserId) {
  const { rows } = await db.query('SELECT id, full_name FROM deliverers WHERE telegram_chat_id = $1 AND is_active', [
    telegramUserId,
  ]);
  return rows[0];
}

// Saves a deliverer report on the order (does not change the status) and writes the log
async function saveReport(o, kind, delivererName, proof) {
  await db.query(
    `UPDATE orders SET delivery_report = $2, delivery_reported_at = now(),
            tg_proof_file_id = COALESCE($3, tg_proof_file_id), proof_photo_url = COALESCE($4, proof_photo_url)
     WHERE id = $1 AND status = 'SHIPPED'`,
    [o.id, kind, proof ? proof.fileId : null, proof ? proof.url : null]
  );
  await OrderModel.addLog(db, o.id, {
    type: 'DELIVERY',
    to: 'REPORT_' + kind,
    note: (kind === 'DELIVERED' ? 'Delivered' : 'Not delivered') + ' — reported by ' + delivererName + ' on Telegram',
  });
}

async function handleAdminButton(cq, act, o, arg) {
  const admin = await adminByTelegram(cq.from.id);
  if (!admin) {
    return tg.answerButton(cq.id, 'មានតែ Admin ទេដែលចុចបាន។ Admin ត្រូវភ្ជាប់ Telegram ក្នុង Profile ជាមុនសិន។', true);
  }
  const svc = orderService();
  const note = 'Telegram · ' + admin.full_name;

  switch (act) {
    case 'conf':
      await svc.changeStatus(admin.id, o.order_no, 'CONFIRMED', note);
      return tg.answerButton(cq.id, '✅ Confirmed');
    case 'pack':
      await svc.changeStatus(admin.id, o.order_no, 'PACKING', note);
      return tg.answerButton(cq.id, '📦 Packing');
    case 'ship':
      if (o.status !== 'PACKING') throw Object.assign(new Error('Order នេះមិនមែន PACKING ទេ'), { status: 409 });
      await refreshCard(o, 'pick');
      return tg.answerButton(cq.id, 'ជ្រើសអ្នកដឹក');
    case 'pick':
      await svc.assignDeliverer(admin.id, o.order_no, Number(arg));
      await svc.changeStatus(admin.id, o.order_no, 'SHIPPED', note);
      return tg.answerButton(cq.id, '🚚 Shipped');
    case 'cxl':
    case 'dlv':
    case 'fail':
      await refreshCard(o, act);
      return tg.answerButton(cq.id);
    case 'back':
      await refreshCard(o);
      return tg.answerButton(cq.id);
    case 'cxlY':
      await svc.changeStatus(admin.id, o.order_no, 'CANCELLED', 'Cancelled on Telegram by ' + admin.full_name);
      return tg.answerButton(cq.id, '⛔ Cancelled');
    case 'dlvY':
      await svc.changeStatus(admin.id, o.order_no, 'DELIVERED', note);
      return tg.answerButton(cq.id, '🟢 Delivered');
    case 'failY':
      await svc.deliveryFailed(admin.id, o.order_no, 'Not delivered · confirmed on Telegram by ' + admin.full_name);
      return tg.answerButton(cq.id, '🔁 កត់ត្រារួច');
    case 'rej':
      if (o.status === 'SHIPPED' && o.delivery_report) {
        await db.query('UPDATE orders SET delivery_report = NULL, delivery_reported_at = NULL WHERE id = $1', [o.id]);
        await OrderModel.addLog(db, o.id, { type: 'DELIVERY', to: 'REPORT_REJECTED', by: admin.id, note });
        if (o.deliverer_chat_id) {
          await tg.sendTelegram(o.deliverer_chat_id, '↩️ Admin មិនទាន់បញ្ជាក់ #' + o.order_no + ' · សូមទាក់ទង Admin');
        }
      }
      await orderChanged(o.order_no, 'report');
      return tg.answerButton(cq.id, '↩️');
    default:
      return tg.answerButton(cq.id);
  }
}

async function handleDelivererButton(cq, act, o) {
  const me = await delivererByTelegram(cq.from.id);
  if (!me || me.id !== o.deliverer_id) return tg.answerButton(cq.id, 'Order នេះមិនមែនរបស់អ្នកទេ', true);
  if (o.status !== 'SHIPPED') {
    await refreshJob(o);
    return tg.answerButton(cq.id, 'Order នេះលែងស្ថិតក្នុងការដឹកហើយ', true);
  }
  if (o.delivery_report) {
    await refreshJob(o);
    return tg.answerButton(cq.id, 'បានរាយការណ៍រួចហើយ · រង់ចាំ Admin', true);
  }
  const chatId = String(cq.message.chat.id);

  switch (act) {
    case 'done':
      waitingPhoto.set(chatId, o.order_no);
      await refreshJob(o);
      return tg.answerButton(cq.id, '📷 សូមផ្ញើរូបថតភស្តុតាង', true);
    case 'fail':
      await refreshJob(o, 'fail');
      return tg.answerButton(cq.id);
    case 'back':
      if (waitingPhoto.get(chatId) === o.order_no) waitingPhoto.delete(chatId);
      await refreshJob(o);
      return tg.answerButton(cq.id);
    case 'failY':
      await saveReport(o, 'FAILED', me.full_name, null);
      await tg.answerButton(cq.id, 'បានផ្ញើទៅ Admin');
      await orderChanged(o.order_no, 'report');
      await adminNotice(o, '🔁 <b>' + esc(me.full_name) + '</b> ថាដឹកមិនដល់ <b>#' + esc(o.order_no) + '</b> · សូមពិនិត្យ');
      return null;
    default:
      return tg.answerButton(cq.id);
  }
}

// Every button press from Telegram comes here (from the bot's update loop)
async function handleButton(cq) {
  const m = /^([ad]):([A-Za-z]+):([A-Za-z0-9-]+)(?::(\d+))?$/.exec(cq.data || '');
  if (!m) return tg.answerButton(cq.id);
  const [, who, act, orderNo, arg] = m;
  const o = await load(orderNo);
  if (!o) return tg.answerButton(cq.id, 'រកមិនឃើញ Order', true);

  try {
    if (who === 'a') return await handleAdminButton(cq, act, o, arg);
    return await handleDelivererButton(cq, act, o);
  } catch (err) {
    // Expected refusals (wrong step, already changed by another admin…) show in a popup
    const known = err.status && err.status < 500;
    if (!known) console.error('Telegram button ' + cq.data + ': ' + err.message);
    await tg.answerButton(cq.id, known ? err.message : 'មានបញ្ហា · សូមសាកម្តងទៀត', true);
    await orderChanged(orderNo, 'refresh');
    return null;
  }
}

// A photo sent to the bot in a private chat: the proof for the order the deliverer marked as delivered
async function handlePhoto(msg) {
  const chatId = String(msg.chat.id);
  const me = await delivererByTelegram(msg.from.id);
  if (!me) return tg.sendTelegram(chatId, 'សូមអភ័យទោស · bot នេះទទួលរូបថតតែពីអ្នកដឹករបស់ហាងប៉ុណ្ណោះ។');

  const orderNo = waitingPhoto.get(chatId);
  const o = orderNo ? await load(orderNo) : null;
  if (!o || o.deliverer_id !== me.id || o.status !== 'SHIPPED' || o.delivery_report) {
    waitingPhoto.delete(chatId);
    return tg.sendTelegram(chatId, 'សូមចុច "✅ ដឹកដល់ហើយ" លើ Order ជាមុនសិន រួចផ្ញើរូបថត។');
  }

  const best = msg.photo[msg.photo.length - 1];
  let url = null;
  const buf = await tg.downloadFile(best.file_id);
  if (buf) {
    try {
      const name = o.order_no + '-' + crypto.randomBytes(6).toString('hex') + '.jpg';
      await saveUpload('proofs/' + name, buf);
      url = '/api/uploads/proofs/' + name;
    } catch (err) {
      console.error('Could not save proof photo: ' + err.message);
    }
  }

  waitingPhoto.delete(chatId);
  await saveReport(o, 'DELIVERED', me.full_name, { fileId: best.file_id, url });
  await tg.sendTelegram(chatId, '✅ បានផ្ញើទៅ Admin · រង់ចាំបញ្ជាក់');
  await orderChanged(o.order_no, 'report');

  const fresh = await load(o.order_no);
  const text = '📷 <b>' + esc(me.full_name) + '</b> ថាដឹកដល់ <b>#' + esc(o.order_no) + '</b> · សូមពិនិត្យរូបថត និងបញ្ជាក់';
  if (fresh.tg_admin_is_photo) await adminNotice(fresh, text);
  else await tg.sendPhoto(tg.adminChat(), { fileId: best.file_id }, text, { html: true, thread: tg.adminThread(), replyTo: fresh.tg_admin_msg_id ? Number(fresh.tg_admin_msg_id) : undefined });
  return null;
}

module.exports = { orderChanged, handleButton, handlePhoto, cardText };
