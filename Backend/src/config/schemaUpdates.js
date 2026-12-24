const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

// Tables and columns added after the first version of the schema live between markers like
//   -- >>> social   ...   -- <<< social
// in tlc01_schema.sql. They only use "IF NOT EXISTS", so running them again changes nothing.
// The server runs them on every start, so a database made with an older schema gets
// the new columns by itself (no manual SQL needed after an update).
const UPDATES = ['reels', 'social', 'shopsettings', 'telegrambot', 'khqr', 'otp', 'emailci', 'perf', 'contentkey', 'uploadfiles', 'kandal'];
const SCHEMA_FILE = path.join(__dirname, '..', '..', 'database', 'tlc01_schema.sql');

// "emailci" makes emails unique without caring about upper/lower case. If two accounts
// differ only by case, the index cannot be made: stop with a clear message instead.
async function checkEmailDuplicates(client = db) {
  const { rows } = await client.query(
    `SELECT lower(trim(email)) AS email, string_agg(id::text, ', ' ORDER BY id) AS ids
     FROM users GROUP BY lower(trim(email)) HAVING count(*) > 1`
  );
  if (rows.length) {
    throw new Error(
      'These emails are used by more than one account (only upper/lower case differs): ' +
        rows.map((r) => r.email + ' (user ids ' + r.ids + ')').join('; ') +
        '. Merge or rename them, then start the server again.'
    );
  }
}

async function applySchemaUpdates() {
  // Before any schema change, so nothing is half-applied when two accounts clash
  await checkEmailDuplicates();
  const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');
  for (const name of UPDATES) {
    const start = schema.indexOf('-- >>> ' + name);
    const end = schema.indexOf('-- <<< ' + name);
    if (start === -1 || end === -1) throw new Error('Schema update "' + name + '" is missing in tlc01_schema.sql');
    await db.query(schema.slice(start, end));
  }
}

module.exports = { applySchemaUpdates, checkEmailDuplicates, UPDATES };
