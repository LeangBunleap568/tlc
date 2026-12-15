require('dotenv').config({ quiet: true });

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

if (!token || !chatId) {
  console.log('Fill TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID in Backend/.env first.');
  process.exit(1);
}

// Sends one test message to the admin chat
async function sendTest() {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: '✅ The Little Closet bot is working' }),
  });
  const data = await res.json();
  console.log(data.ok ? 'Sent! Check your Telegram.' : 'Telegram said: ' + data.description);
}

sendTest().catch((err) => console.log('Could not reach Telegram: ' + err.message));
