const db = require('../config/db');
const { httpError } = require('./httpError');

// Postgres gives up on one of two transactions that wait for each other (deadlock) or that
// cannot be put in order (serialization). Both are safe to run again from the start.
const RETRY_CODES = ['40P01', '40001'];
const MAX_TRIES = 3; // first try + 2 retries
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs work(client) between BEGIN and COMMIT; ROLLBACK on any error.
// work must only touch the database (send Telegram/email after this returns), because a
// deadlocked try is rolled back and run again.
async function inTransaction(work) {
  for (let attempt = 1; ; attempt++) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => null);
      if (!RETRY_CODES.includes(err.code)) throw err;
      if (attempt >= MAX_TRIES) {
        console.error('Transaction gave up after ' + attempt + ' tries: ' + err.code + ' ' + err.message);
        throw httpError(409, 'The shop is busy right now. Please try again.');
      }
      await sleep(20 * attempt + Math.floor(Math.random() * 30));
    } finally {
      client.release();
    }
  }
}

module.exports = { inTransaction };
