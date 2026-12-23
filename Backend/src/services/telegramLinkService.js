const crypto = require('node:crypto');
const db = require('../config/db');
const UserModel = require('../models/userModel');
const tg = require('../utils/telegram');
const OrderTelegram = require('./orderTelegram');

// Codes waiting for "/start <code>" in the bot: code -> { userId } or { delivererId }
const pending = new Map();
const LINK_MS = 15 * 60 * 1000;
let cachedUsername = null;
let lastUpdateId = 0;
let running = false;

function newCode(target) {
  const expires = Date.now() + LINK_MS;
  for (const [code, item] of pending) {
    if (item.expires < Date.now()) pending.delete(code);
    // Same account again (second tab, double click): give the same link, so both tabs work
    else if (target.userId && item.userId === target.userId) {
      item.expires = expires;
      return code;
    }
  }
  const code = crypto.randomBytes(12).toString('hex');
  pending.set(code, Object.assign({ expires }, target));
  return code;
}

// Customer or admin account (Profile → Connect Telegram)
const createLinkCode = (userId) => newCode({ userId });
// Deliverer (admin makes the link and sends it to the deliverer)
const createDelivererLinkCode = (delivererId) => newCode({ delivererId });

async function botUsername() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return null;
  if (cachedUsername) return cachedUsername;
  const me = await tg.call('getMe');
  cachedUsername = me ? me.username : null;
  return cachedUsername;
}

// ---------------------------------------------------------------- link by phone number
// A deliverer opens the bot, presses Start, then "Share my phone number".
// If that number is an active deliverer in Admin → Deliverers, the chat is linked.
// (Admins still link with the link from POST /api/profile/telegram: the users table has no phone.)

const SHARE_PHONE = 'ចែករំលែកលេខទូរស័ព្ទ';
const askPhoneKeyboard = {
  keyboard: [[{ text: '📱 ' + SHARE_PHONE, request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};
const removeKeyboard = { remove_keyboard: true };

// +855 69 543 828, 85569543828 and 069543828 all become 069543828
function normPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('855')) return '0' + d.slice(3);
  return d.startsWith('0') ? d : '0' + d;
}
// The same rule in SQL, for the phone column of a table
const NORM_SQL = (col) =>
  `(CASE WHEN regexp_replace(${col}, '\\D', '', 'g') LIKE '855%' THEN '0' || substr(regexp_replace(${col}, '\\D', '', 'g'), 4)
         WHEN regexp_replace(${col}, '\\D', '', 'g') LIKE '0%' THEN regexp_replace(${col}, '\\D', '', 'g')
         ELSE '0' || regexp_replace(${col}, '\\D', '', 'g') END)`;

// Who this Telegram chat is already linked to (deliverer and/or admin)
async function linkedNames(chatId) {
  const d = await db.query('SELECT full_name FROM deliverers WHERE telegram_chat_id = $1 AND is_active', [chatId]);
  const a = await db.query("SELECT full_name FROM users WHERE role = 'ADMIN' AND telegram_chat_id = $1", [chatId]);
  return [...d.rows.map((r) => r.full_name + ' (អ្នកដឹក)'), ...a.rows.map((r) => r.full_name + ' (Admin)')];
}

async function askPhone(chatId) {
  const names = await linkedNames(chatId);
  if (names.length) {
    return tg.sendTelegram(chatId, '✅ Telegram នេះបានភ្ជាប់រួចហើយ៖ ' + names.join(', '), { replyMarkup: removeKeyboard });
  }
  return tg.sendTelegram(
    chatId,
    'សួស្តី! នេះជា bot របស់ The Little Closet 👗\n\n' +
      'អ្នកដឹក៖ ចុចប៊ូតុង "📱 ' + SHARE_PHONE + '" ខាងក្រោម ដើម្បីភ្ជាប់ដោយស្វ័យប្រវត្តិ។\n' +
      'Customer៖ ភ្ជាប់ Telegram ពីទំព័រ Profile លើវេបសាយ ដើម្បីទទួលដំណឹង Order។',
    { replyMarkup: askPhoneKeyboard }
  );
}

// The user pressed "Share my phone number"
async function handleContact(msg) {
  const chatId = msg.chat.id;
  const c = msg.contact;
  // Only the sender's own number counts (not a contact of someone else forwarded to the bot)
  if (!c.user_id || !msg.from || c.user_id !== msg.from.id) {
    return tg.sendTelegram(chatId, 'សូមចុចប៊ូតុង "📱 ' + SHARE_PHONE + '" ដើម្បីផ្ញើលេខរបស់អ្នកផ្ទាល់។', {
      replyMarkup: askPhoneKeyboard,
    });
  }
  const phone = normPhone(c.phone_number);
  if (phone.length < 9) {
    return tg.sendTelegram(chatId, 'លេខទូរស័ព្ទមិនត្រឹមត្រូវ · សូមទាក់ទង Admin។', { replyMarkup: removeKeyboard });
  }

  const deliverers = await db.query(`SELECT id FROM deliverers WHERE is_active AND ${NORM_SQL('phone')} = $1`, [phone]);
  if (!deliverers.rows.length) {
    return tg.sendTelegram(
      chatId,
      'លេខ ' + phone + ' មិនទាន់មានក្នុងបញ្ជីអ្នកដឹកទេ · សូមឲ្យ Admin បន្ថែមលេខនេះក្នុង Admin → Deliverers ហើយចុច Start ម្តងទៀត។',
      { replyMarkup: removeKeyboard }
    );
  }
  await linkChat({ delivererId: deliverers.rows[0].id }, chatId);
  return null;
}

// leap@gmail.com -> l***@gmail.com
const maskEmail = (email) => String(email || '').replace(/^(.).*@/, '$1***@');

// /stop: the owner of this Telegram disconnects it from the shop account.
// Needed when someone else's link was opened by mistake: that account cannot be opened to disconnect it there.
async function stopUpdates(chatId) {
  const removed = await UserModel.clearTelegramChat(chatId);
  return tg.sendTelegram(
    chatId,
    removed
      ? '✅ បានផ្តាច់ Telegram ហើយ។ គណនីហាងរបស់អ្នកនៅដដែល។\nDisconnected. Your shop account is not deleted.'
      : 'Telegram នេះមិនបានភ្ជាប់ជាមួយគណនីណាទេ។\nThis Telegram is not connected to a shop account.'
  );
}

async function linkChat(item, chatId) {
  if (item.delivererId) {
    // One Telegram account belongs to one deliverer
    await db.query('UPDATE deliverers SET telegram_chat_id = NULL WHERE telegram_chat_id = $1 AND id <> $2', [chatId, item.delivererId]);
    const { rows } = await db.query('UPDATE deliverers SET telegram_chat_id = $2 WHERE id = $1 RETURNING full_name', [
      item.delivererId,
      chatId,
    ]);
    if (!rows[0]) {
      return tg.sendTelegram(chatId, 'រកមិនឃើញអ្នកដឹកនេះទេ · សូមសុំ link ថ្មីពី Admin។', { replyMarkup: removeKeyboard });
    }
    return tg.sendTelegram(
      chatId,
      '✅ សួស្តី ' + rows[0].full_name + '! អ្នកបានភ្ជាប់ជាអ្នកដឹករបស់ The Little Closet ហើយ។\n' +
        'ពេល Admin ប្រគល់ Order ឲ្យអ្នក ព័ត៌មានដឹកនឹងមកទីនេះ។',
      { replyMarkup: removeKeyboard }
    );
  }

  try {
    await UserModel.setTelegramChat(item.userId, chatId);
  } catch (err) {
    if (err.code !== '23505') throw err; // 23505: this Telegram already belongs to another shop account
    return tg.sendTelegram(
      chatId,
      '⚠️ Telegram នេះបានភ្ជាប់ជាមួយគណនីផ្សេងរួចហើយ។ បើចង់ប្តូរ សូមផ្ញើ /stop រួចសុំ link ថ្មីពីទំព័រ Profile។\n' +
        'This Telegram is already connected to another account. To change it, send /stop, then get a new link on your Profile page.'
    );
  }
  const user = await UserModel.findById(item.userId);
  if (user && user.role === 'ADMIN') {
    return tg.sendTelegram(chatId, '✅ Connected as admin! You can now press the buttons on order cards in the admin group.', {
      replyMarkup: removeKeyboard,
    });
  }
  return tg.sendTelegram(
    chatId,
    '✅ បានភ្ជាប់ជាមួយគណនី ' + maskEmail(user && user.email) + '! ដំណឹង Order នឹងមកទីនេះ។ មិនមែនគណនីអ្នក? ផ្ញើ /stop\n' +
      'Connected! Order updates from The Little Closet will arrive here. Not your account? Send /stop'
  );
}

async function handleMessage(msg) {
  const text = msg.text || '';
  const isPrivate = msg.chat && msg.chat.type === 'private';

  // /chatid shows the id to put in TELEGRAM_ADMIN_CHAT_ID (works in groups and topics)
  if (/^\/chatid(@\w+)?$/.test(text)) {
    return tg.sendTelegram(
      msg.chat.id,
      'Chat id: ' + msg.chat.id + (msg.message_thread_id && msg.is_topic_message ? '\nTopic (thread) id: ' + msg.message_thread_id : ''),
      { thread: msg.is_topic_message ? msg.message_thread_id : undefined }
    );
  }
  if (!isPrivate) return null;

  if (/^\/stop$/.test(text)) return stopUpdates(msg.chat.id);

  if (msg.contact) return handleContact(msg);

  const match = text.match(/^\/start\s+([a-f0-9]{24})$/);
  if (match) {
    const item = pending.get(match[1]);
    pending.delete(match[1]);
    if (!item || item.expires < Date.now()) {
      return tg.sendTelegram(msg.chat.id, 'This link has expired. Please ask for a new link on the website.');
    }
    return linkChat(item, msg.chat.id);
  }

  if (msg.photo && msg.photo.length) return OrderTelegram.handlePhoto(msg);

  // /start without a code, or any other text: offer "Share my phone number"
  return askPhone(msg.chat.id);
}

async function handleUpdate(update) {
  if (update.callback_query) return OrderTelegram.handleButton(update.callback_query);
  if (update.message) return handleMessage(update.message);
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Long polling: Telegram holds the request up to 25 s and answers as soon as something happens,
// so a button press is handled in about a second.
async function loop() {
  while (running) {
    const updates = await tg.call('getUpdates', {
      offset: lastUpdateId + 1,
      timeout: 25,
      allowed_updates: ['message', 'callback_query'],
    });
    if (!updates) {
      await sleep(5000); // network problem, or another program is reading this bot's updates
      continue;
    }
    for (const update of updates) {
      lastUpdateId = update.update_id;
      try {
        await handleUpdate(update);
      } catch (err) {
        console.error('Telegram update failed: ' + err.message);
      }
    }
  }
}

// ---------------------------------------------------------------- webhook (online)
// A free host sleeps when nobody visits, and a sleeping server cannot ask Telegram for messages.
// With a webhook, Telegram calls the server instead, and that call wakes it up.
// Render sets RENDER_EXTERNAL_URL by itself; other hosts can set TELEGRAM_WEBHOOK_URL (https address of the shop).
const publicUrl = () => (process.env.TELEGRAM_WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const webhookSecret = () =>
  crypto.createHmac('sha256', process.env.TELEGRAM_BOT_TOKEN).update('tlc-telegram-webhook').digest('hex');

const seenUpdates = []; // the last update ids: Telegram may send the same one again
let queue = Promise.resolve(); // one update at a time, like the polling loop

// POST /api/telegram/webhook
async function telegramWebhook(req, res) {
  const sent = Buffer.from(String(req.get('X-Telegram-Bot-Api-Secret-Token') || ''));
  const right = process.env.TELEGRAM_BOT_TOKEN && publicUrl() ? Buffer.from(webhookSecret()) : null;
  if (!right || sent.length !== right.length || !crypto.timingSafeEqual(sent, right)) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const update = req.body || {};
  if (!seenUpdates.includes(update.update_id)) {
    seenUpdates.push(update.update_id);
    if (seenUpdates.length > 200) seenUpdates.shift();
    queue = queue.then(() => handleUpdate(update)).catch((err) => console.error('Telegram update failed: ' + err.message));
  }
  // Answer after the work is done: if the server stops before that, Telegram sends the update again
  await queue;
  res.json({ ok: true });
}

async function startWebhook() {
  for (let i = 0; i < 5; i++) {
    const ok = await tg.call('setWebhook', {
      url: publicUrl() + '/api/telegram/webhook',
      secret_token: webhookSecret(),
      allowed_updates: ['message', 'callback_query'],
      max_connections: 1,
    });
    if (ok) return console.log('Telegram bot: webhook is on');
    await sleep(15000);
  }
  return console.error('Telegram bot: the webhook could not be set. Check TELEGRAM_BOT_TOKEN.');
}

async function startPolling() {
  // The online shop uses this same bot: leave its messages to the online server
  const info = await tg.call('getWebhookInfo');
  if (info && info.url) {
    running = false;
    console.log('Telegram bot: the online server reads this bot. Here it only sends messages (use another bot to test buttons).');
    return;
  }
  await loop();
}

// Starts reading bot messages and button presses, only when a bot token is set
function startTelegramLinking() {
  if (!process.env.TELEGRAM_BOT_TOKEN || running) return;
  running = true;
  if (publicUrl()) startWebhook();
  else startPolling();
}

function stopTelegramLinking() {
  running = false;
}

module.exports = {
  createLinkCode,
  createDelivererLinkCode,
  botUsername,
  startTelegramLinking,
  stopTelegramLinking,
  handleUpdate,
  telegramWebhook,
};
