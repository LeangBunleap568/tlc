require('dotenv').config({ quiet: true });

const { checkEnv } = require('./config/env');
const { testConnection } = require('./config/db');
const { ensureDefaultAdmin } = require('./config/defaultAdmin');
const { startTelegramLinking } = require('./services/telegramLinkService');

const PORT = process.env.PORT || 5000;

async function start() {
  checkEnv();

  const info = await testConnection();
  console.log('Connected to PostgreSQL database: ' + info.db);

  await ensureDefaultAdmin();
  startTelegramLinking();

  const app = require('./app');
  app.listen(PORT, () => {
    console.log('Server running at http://localhost:' + PORT);
  });
}

start().catch((err) => {
  console.error('Server could not start: ' + err.message);
  if (/connect|password|database/i.test(err.message)) {
    console.error('Check DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD in Backend/.env');
  }
  process.exit(1);
});
