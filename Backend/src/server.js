require('dotenv').config({ quiet: true });

const { checkEnv } = require('./config/env');
const { testConnection } = require('./config/db');
const { ensureDefaultAdmin } = require('./config/defaultAdmin');
const { applySchemaUpdates } = require('./config/schemaUpdates');
const { startTelegramLinking } = require('./services/telegramLinkService');
const { startPaymentWorker } = require('./services/paymentService');

const PORT = process.env.PORT || 5000;

async function start() {
  checkEnv();

  const info = await testConnection();
  console.log('Connected to PostgreSQL database: ' + info.db);

  // Adds tables/columns from newer versions of the schema (safe to run every time)
  await applySchemaUpdates();

  await ensureDefaultAdmin();
  startTelegramLinking();

  const app = require('./app');
  // Express 5 calls this callback with an error when the port can't be used,
  // so check it: otherwise "Server running" is printed and the process just exits.
  app.listen(PORT, (err) => {
    if (err) {
      console.error('Server could not start on port ' + PORT + ': ' + err.code + ' ' + err.message);
      if (err.code === 'EADDRINUSE') console.error('Another program already uses port ' + PORT + '. Close it or set another PORT in Backend/.env');
      if (err.code === 'EACCES') console.error('Windows does not allow port ' + PORT + '. Set another PORT in Backend/.env (for example 5050)');
      process.exit(1);
    }
    console.log('Server running at http://localhost:' + PORT);
    // KHQR: asks Bakong about waiting payments and cancels orders whose payment time ended
    startPaymentWorker();
  });
}

start().catch((err) => {
  console.error('Server could not start: ' + err.message);
  if (/connect|password|database/i.test(err.message)) {
    console.error('Check DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD in Backend/.env');
  }
  process.exit(1);
});
