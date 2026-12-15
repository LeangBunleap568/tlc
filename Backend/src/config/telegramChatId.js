require('dotenv').config({ quiet: true });

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.log('TELEGRAM_BOT_TOKEN is empty. Paste the token from @BotFather into Backend/.env first.');
  process.exit(1);
}

// Reads the latest messages sent to the bot and lists who sent them
async function findChatIds() {
  const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
  const data = await res.json();

  if (!data.ok) {
    console.log('Telegram said: ' + data.description + '. Check that the token is correct.');
    return;
  }

  const chats = new Map();
  for (const update of data.result) {
    const msg = update.message || update.my_chat_member || update.channel_post;
    if (msg && msg.chat) chats.set(msg.chat.id, msg.chat.title || msg.chat.first_name || msg.chat.username);
  }

  if (chats.size === 0) {
    console.log('No messages yet. Open your bot in Telegram, press Start, send "hello", then run this again.');
    return;
  }

  console.log('Chats found (put one id in TELEGRAM_ADMIN_CHAT_ID in .env):');
  for (const [id, name] of chats) console.log('  ' + id + '  ->  ' + name);
}

findChatIds().catch((err) => console.log('Could not reach Telegram: ' + err.message));
