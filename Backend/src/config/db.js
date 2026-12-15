const { Pool } = require('pg');
require('dotenv').config({ quiet: true });

// One shared pool of connections for the whole app
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 10,
});

pool.on('error', (err) => {
  console.error('Unexpected DB error:', err);
});

// Check that we can reach the database (used when the server starts)
async function testConnection() {
  const { rows } = await pool.query('SELECT current_database() AS db, NOW() AS time');
  return rows[0];
}

module.exports = pool;
module.exports.testConnection = testConnection;
