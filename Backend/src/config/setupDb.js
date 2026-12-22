require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const DB_NAME = process.env.DB_NAME;
const SCHEMA_FILE = path.join(__dirname, '..', '..', 'database', 'tlc01_schema.sql');

// Same settings as the server: DATABASE_URL on a host (Neon, Render), or DB_HOST... on this computer
const { poolConfig: connection } = require('./db');
const USES_URL = Boolean(connection.connectionString);

// Tables added after the first version of the schema live between markers like
//   -- >>> reels   ...   -- <<< reels
// in tlc01_schema.sql. They use CREATE TABLE IF NOT EXISTS, so running them on a
// database that already has them changes nothing.
const { UPDATES: LATER_TABLES, checkEmailDuplicates } = require('./schemaUpdates');

async function addLaterTables() {
  const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');
  const client = new Client(connection);
  await client.connect();
  // Same check as on server start: stop with a clear message if two emails differ only by case
  await checkEmailDuplicates(client).catch(async (err) => {
    await client.end();
    throw err;
  });

  for (const name of LATER_TABLES) {
    const start = schema.indexOf('-- >>> ' + name);
    const end = schema.indexOf('-- <<< ' + name);
    if (start === -1 || end === -1) {
      console.log('Skipped ' + name + ': its markers are missing from tlc01_schema.sql');
      continue;
    }

    await client.query(schema.slice(start, end));
    console.log('Table ' + name + ' is ready.');
  }

  await client.end();
}

async function createDatabaseIfMissing() {
  // The host already made the database that DATABASE_URL points to
  if (USES_URL) return console.log('Using the database in DATABASE_URL.');

  const client = new Client({ ...connection, database: 'postgres' });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
  if (rowCount === 0) {
    await client.query('CREATE DATABASE "' + DB_NAME.replace(/"/g, '""') + '"');
    console.log('Created database: ' + DB_NAME);
  } else {
    console.log('Database already exists: ' + DB_NAME);
  }
  await client.end();
}

async function createTables() {
  const client = new Client(connection);
  await client.connect();
  const { rows } = await client.query(
    "SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public'"
  );
  if (rows[0].total > 0) {
    console.log('Tables already exist (' + rows[0].total + ' tables). Nothing was changed.');
  } else {
    await client.query(fs.readFileSync(SCHEMA_FILE, 'utf8'));
    const result = await client.query(
      "SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public'"
    );
    console.log('Created ' + result.rows[0].total + ' tables with starter data (settings, 3 categories, 14 districts).');
  }
  await client.end();
}

createDatabaseIfMissing()
  .then(createTables)
  .then(addLaterTables)
  .then(() => console.log('Database is ready. Start the API with: npm run dev'))
  .catch((err) => {
    console.error('Database setup failed: ' + err.message);
    if (/connect|password|authentication|ECONNREFUSED|database/i.test(err.message)) {
      console.error(
        USES_URL
          ? 'Check that DATABASE_URL is complete and correct.'
          : 'Check that PostgreSQL is running and DB_HOST, DB_PORT, DB_USER and DB_PASSWORD in Backend/.env are correct.'
      );
    }
    process.exit(1);
  });
