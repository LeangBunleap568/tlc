// Sends a Telegram message. Does nothing when the bot token or chat id is missing,
// and never throws: a Telegram problem must not break an order.
async function sendTelegram(chatId, message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return false;

  try {
    const res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: message, disable_web_page_preview: true }),
    });
    const data = await res.json();
    if (!data.ok) console.error('Telegram: ' + data.description);
    return data.ok;
  } catch (err) {
    console.error('Telegram not reachable: ' + err.message);
    return false;
  }
}

const notifyAdmin = (message) => sendTelegram(process.env.TELEGRAM_ADMIN_CHAT_ID, message);

module.exports = { sendTelegram, notifyAdmin };
