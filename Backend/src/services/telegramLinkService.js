const crypto = require('node:crypto');
const UserModel = require('../models/userModel');
const { sendTelegram } = require('../utils/telegram');

// Codes waiting for "/start <code>" in the bot: code -> { userId, expires }
const pending = new Map();
let cachedUsername = null;
let lastUpdateId = 0;
let timer = null;

function createLinkCode(userId) {
  const code = crypto.randomBytes(12).toString('hex');
  pending.set(code, { userId, expires: Date.now() + 15 * 60 * 1000 });
  return code;
}

async function telegramApi(method, params = {}) {
  const res = await fetch('https://api.telegram.org/bot' + process.env.TELEGRAM_BOT_TOKEN + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

async function botUsername() {
  if (!process.env.TELEGRAM_BOT_TOKEN) return null;
  if (cachedUsername) return cachedUsername;
  try {
    const data = await telegramApi('getMe');
    cachedUsername = data.ok ? data.result.username : null;
  } catch (err) {
    cachedUsername = null;
  }
  return cachedUsername;
}

// Reads new bot messages. "/start <code>" saves that chat id on the user who asked for the link.
async function checkUpdates() {
  try {
    const data = await telegramApi('getUpdates', { offset: lastUpdateId + 1, timeout: 0 });
    if (!data.ok) return;

    for (const update of data.result) {
      lastUpdateId = update.update_id;
      const msg = update.message;
      const match = msg && msg.text && msg.text.match(/^\/start\s+([a-f0-9]{24})$/);
      if (!match) continue;

      const item = pending.get(match[1]);
      pending.delete(match[1]);
      if (!item || item.expires < Date.now()) {
        await sendTelegram(msg.chat.id, 'This link has expired. Please press "Connect Telegram" on the website again.');
        continue;
      }

      await UserModel.setTelegramChat(item.userId, msg.chat.id);
      await sendTelegram(msg.chat.id, '✅ Connected! You will get order updates from The Little Closet here.');
    }
  } catch (err) {
    console.error('Telegram link check failed: ' + err.message);
  }
}

// Starts checking every 10 seconds, only when a bot token is set
function startTelegramLinking() {
  if (!process.env.TELEGRAM_BOT_TOKEN || timer) return;
  timer = setInterval(checkUpdates, 10 * 1000);
  timer.unref();
}

module.exports = { createLinkCode, botUsername, startTelegramLinking };
