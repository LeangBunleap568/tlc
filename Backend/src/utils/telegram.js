// Small Telegram Bot API helpers.
// None of them throw: a Telegram problem must never break an order. They return the
// API "result" (for example the sent message) or null when something went wrong.

const API = 'https://api.telegram.org';

const token = () => process.env.TELEGRAM_BOT_TOKEN;
const adminChat = () => process.env.TELEGRAM_ADMIN_CHAT_ID;
// Optional: a topic id when the admin group uses Topics
const adminThread = () => (process.env.TELEGRAM_ADMIN_THREAD_ID ? Number(process.env.TELEGRAM_ADMIN_THREAD_ID) : undefined);

// Text for parse_mode HTML: customer names and notes can contain < > &
const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Calls one Bot API method with a JSON body (or a FormData body for file uploads)
async function call(method, params = {}, { quietErrors = [] } = {}) {
  if (!token()) return null;
  try {
    const isForm = typeof FormData !== 'undefined' && params instanceof FormData;
    const res = await fetch(API + '/bot' + token() + '/' + method, {
      method: 'POST',
      headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? params : JSON.stringify(params),
    });
    const data = await res.json();
    if (!data.ok) {
      const desc = String(data.description || '');
      if (!quietErrors.some((q) => desc.includes(q))) console.error('Telegram ' + method + ': ' + desc);
      return null;
    }
    return data.result;
  } catch (err) {
    console.error('Telegram not reachable (' + method + '): ' + err.message);
    return null;
  }
}

// buttons: rows of { text, data } (callback) or { text, url } (link)
function keyboard(buttons) {
  if (!buttons) return undefined;
  return {
    inline_keyboard: buttons.map((row) =>
      row.map((b) => (b.url ? { text: b.text, url: b.url } : { text: b.text, callback_data: b.data }))
    ),
  };
}

function extras(opts = {}) {
  const out = {};
  if (opts.html) out.parse_mode = 'HTML';
  if (opts.buttons !== undefined) out.reply_markup = keyboard(opts.buttons) || { inline_keyboard: [] };
  // A ready reply_markup, for example the "share my phone number" keyboard
  if (opts.replyMarkup) out.reply_markup = opts.replyMarkup;
  if (opts.silent) out.disable_notification = true;
  if (opts.thread) out.message_thread_id = opts.thread;
  if (opts.replyTo) out.reply_parameters = { message_id: opts.replyTo, allow_sending_without_reply: true };
  return out;
}

// Sends a text message. Returns true/false like before (old callers), or the message with { full: true }.
async function sendTelegram(chatId, message, opts = {}) {
  if (!chatId) return opts.full ? null : false;
  const msg = await call('sendMessage', {
    chat_id: chatId,
    text: message,
    link_preview_options: { is_disabled: true },
    ...extras(opts),
  });
  return opts.full ? msg : !!msg;
}

// photo: { buffer, name } for a local file, or { url } / { fileId }
async function sendPhoto(chatId, photo, caption, opts = {}) {
  if (!chatId || !photo) return null;
  if (photo.buffer) {
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('photo', new Blob([photo.buffer]), photo.name || 'photo.jpg');
    if (caption) form.append('caption', caption);
    for (const [k, v] of Object.entries(extras(opts))) {
      form.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
    }
    return call('sendPhoto', form);
  }
  return call('sendPhoto', { chat_id: chatId, photo: photo.fileId || photo.url, caption, ...extras(opts) });
}

// Sends 2–10 photos as one album. photos: [{ buffer, name } | { url } | { fileId }, with an optional caption]
async function sendAlbum(chatId, photos, opts = {}) {
  const list = (photos || []).filter(Boolean).slice(0, 10);
  if (!chatId || list.length < 2) return null;
  const form = new FormData();
  form.append('chat_id', String(chatId));
  const media = list.map((p, i) => {
    let ref = p.fileId || p.url;
    if (p.buffer) {
      ref = 'attach://photo' + i;
      form.append('photo' + i, new Blob([p.buffer]), p.name || 'photo' + i + '.jpg');
    }
    return { type: 'photo', media: ref, caption: p.caption ? String(p.caption).slice(0, 1024) : undefined };
  });
  form.append('media', JSON.stringify(media));
  if (opts.thread) form.append('message_thread_id', String(opts.thread));
  if (opts.replyTo) form.append('reply_parameters', JSON.stringify({ message_id: opts.replyTo, allow_sending_without_reply: true }));
  if (opts.silent) form.append('disable_notification', 'true');
  return call('sendMediaGroup', form);
}

// Changes the text (or the caption of a photo) and the buttons of a message we sent
async function editMessage(chatId, messageId, text, { isPhoto = false, ...opts } = {}) {
  const params = { chat_id: chatId, message_id: messageId, ...extras(opts) };
  if (isPhoto) params.caption = text;
  else {
    params.text = text;
    params.link_preview_options = { is_disabled: true };
  }
  return call(isPhoto ? 'editMessageCaption' : 'editMessageText', params, { quietErrors: ['message is not modified'] });
}

// Puts another photo (by Telegram file id) in a photo message, with a new caption and buttons
async function editPhoto(chatId, messageId, fileId, caption, opts = {}) {
  const { reply_markup, parse_mode } = extras(opts);
  return call(
    'editMessageMedia',
    { chat_id: chatId, message_id: messageId, media: { type: 'photo', media: fileId, caption, parse_mode }, reply_markup },
    { quietErrors: ['message is not modified'] }
  );
}

// Answers a button press. With alert=true the text shows in a popup the user must close.
const answerButton = (id, text, alert = false) =>
  call('answerCallbackQuery', { callback_query_id: id, text: text ? String(text).slice(0, 190) : undefined, show_alert: alert });

// Downloads a file the user sent to the bot (for example a proof photo). Returns a Buffer or null.
async function downloadFile(fileId) {
  const file = await call('getFile', { file_id: fileId });
  if (!file || !file.file_path) return null;
  try {
    const res = await fetch(API + '/file/bot' + token() + '/' + file.file_path);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    console.error('Telegram file download failed: ' + err.message);
    return null;
  }
}

// Message to the admin group (in its topic when TELEGRAM_ADMIN_THREAD_ID is set)
const notifyAdmin = (message, opts = {}) => sendTelegram(adminChat(), message, { thread: adminThread(), ...opts });

module.exports = {
  call,
  esc,
  keyboard,
  sendTelegram,
  sendPhoto,
  sendAlbum,
  editMessage,
  editPhoto,
  answerButton,
  downloadFile,
  notifyAdmin,
  adminChat,
  adminThread,
};
