const { Pool } = require('pg');
require('dotenv').config({ quiet: true });

// Two ways to reach PostgreSQL, so the same code runs locally and on a host like Render:
//
//  1. DATABASE_URL  - one connection string, which managed hosts hand you. SSL is ON by
//     default here, because their public addresses refuse a plain connection. If you use
//     an internal address that does not want SSL, set DB_SSL=disable.
//  2. DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD - used when DATABASE_URL is
//     empty. This is the local setup, and it stays exactly as it was: no SSL.
//
// A database name with spaces ("The Little Closet") is fine in form 2. In a DATABASE_URL
// it must be percent-encoded: .../The%20Little%20Closet
const CONNECTION_STRING = (process.env.DATABASE_URL || '').trim();

// Managed databases usually present a certificate signed by a CA this server has no copy
// of, so verification is turned off while encryption stays on. Point DB_CA_CERT at a CA
// file to verify properly.
function sslOption() {
  const mode = (process.env.DB_SSL || '').trim().toLowerCase();
  if (['disable', 'false', 'off', 'no', '0'].includes(mode)) return false;
  if (process.env.DB_CA_CERT) return { ca: process.env.DB_CA_CERT, rejectUnauthorized: true };
  return { rejectUnauthorized: false };
}

const poolConfig = CONNECTION_STRING
  ? { connectionString: CONNECTION_STRING, ssl: sslOption(), max: 10 }
  : {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 10,
    };

// One shared pool of connections for the whole app
const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected DB error:', err);
});

// Check that we can reach the database (used when the server starts)
async function testConnection() {
  const { rows } = await pool.query('SELECT current_database() AS db, NOW() AS time');
  return rows[0];
}

// How we are connecting, for the start-up message (never includes the password)
function describeConnection() {
  if (!CONNECTION_STRING) return 'DB_HOST ' + process.env.DB_HOST + ':' + process.env.DB_PORT + ' (no SSL)';
  let where = 'DATABASE_URL';
  try {
    const u = new URL(CONNECTION_STRING);
    where = 'DATABASE_URL ' + u.hostname + (u.port ? ':' + u.port : '');
  } catch {
    /* an unparsable URL is reported by the connection attempt itself */
  }
  return where + (sslOption() === false ? ' (no SSL)' : ' (SSL)');
}

module.exports = pool;
module.exports.testConnection = testConnection;
module.exports.describeConnection = describeConnection;
module.exports.poolConfig = poolConfig; // setupDb.js connects the same way
