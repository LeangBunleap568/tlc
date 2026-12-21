// Bakong KHQR (docs/bakong-api-notes.md)
//  - makes the KHQR string for one order (bakong-khqr SDK, no network)
//  - asks the Bakong Open API whether QR codes were paid (check_transaction_by_md5_list)
//
// BAKONG_MODE in .env:
//   mock  development: nothing is sent to Bakong. Payments are "paid" with the simulate endpoint.
//   sit   Bakong test server (sit-api-bakong.nbc.gov.kh). Needs a SIT token.
//   live  Bakong production server (api-bakong.nbc.gov.kh). Needs a production token.
//
// Bakong allows 100 requests a day, so every real call is counted in the bakong_usage table.

const { BakongKHQR, khqrData, IndividualInfo } = require('bakong-khqr');
const db = require('../config/db');

const URLS = {
  sit: 'https://sit-api-bakong.nbc.gov.kh',
  live: 'https://api-bakong.nbc.gov.kh',
};

const mode = () => {
  const m = String(process.env.BAKONG_MODE || 'mock').toLowerCase();
  return ['mock', 'sit', 'live'].includes(m) ? m : 'mock';
};
const isMock = () => mode() === 'mock';
const accountId = () => String(process.env.BAKONG_ACCOUNT_ID || (isMock() ? 'tlc_shop@devb' : '')).trim();
const merchantName = () => String(process.env.BAKONG_MERCHANT_NAME || 'The Little Closet').slice(0, 25);
const baseUrl = () => (process.env.BAKONG_API_URL || URLS[mode()] || '').replace(/\/+$/, '');
const dailyLimit = () => Number(process.env.BAKONG_DAILY_LIMIT) || 100;

// A token renewed while the server runs (Bakong sends it back in the answer). It is kept in memory only.
let renewedToken = null;
const token = () => renewedToken || process.env.BAKONG_TOKEN || '';

// What is missing before KHQR can be offered (empty list = ready)
function missingSettings() {
  // Mock payments are for development only: with NODE_ENV=production a mock "payment" is never accepted
  if (isMock()) return process.env.NODE_ENV === 'production' ? ['BAKONG_MODE=sit or live (mock is not allowed in production)'] : [];
  const out = [];
  if (!accountId()) out.push('BAKONG_ACCOUNT_ID');
  if (!token()) out.push('BAKONG_TOKEN');
  return out;
}
const isReady = () => missingSettings().length === 0;

// ---------------------------------------------------------------- QR

// Dynamic KHQR in USD with the order number as bill number. Bakong cannot check a QR without an amount.
function makeQr({ amount, orderNo, expiresAt }) {
  const info = new IndividualInfo(accountId(), merchantName(), 'Phnom Penh', {
    currency: khqrData.currency.usd,
    amount: Math.round(Number(amount) * 100) / 100,
    billNumber: String(orderNo).slice(0, 25),
    storeLabel: merchantName(),
    expirationTimestamp: new Date(expiresAt).getTime(),
  });
  const result = new BakongKHQR().generateIndividual(info);
  if (!result.data) {
    throw new Error('KHQR could not be made: ' + ((result.status && result.status.message) || 'unknown error'));
  }
  return { qr: result.data.qr, md5: result.data.md5 };
}

// ---------------------------------------------------------------- daily budget

// Today's date in Phnom Penh (YYYY-MM-DD)
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());

async function usedToday() {
  const { rows } = await db.query('SELECT calls FROM bakong_usage WHERE day = $1', [today()]);
  return rows[0] ? rows[0].calls : 0;
}

// Takes one call from today's budget. Returns false (and takes nothing) when the budget left is too small.
// keep: calls that must stay for later (background checks keep some for "I have paid" and last checks).
async function takeCall(keep = 0) {
  const { rows } = await db.query(
    `INSERT INTO bakong_usage (day, calls) VALUES ($1, 1)
     ON CONFLICT (day) DO UPDATE SET calls = bakong_usage.calls + 1
       WHERE bakong_usage.calls + 1 <= $2
     RETURNING calls`,
    [today(), dailyLimit() - keep]
  );
  return rows.length > 0;
}

// Bakong said "too many requests": nothing more today
async function useUpToday() {
  await db.query(
    `INSERT INTO bakong_usage (day, calls) VALUES ($1, $2)
     ON CONFLICT (day) DO UPDATE SET calls = GREATEST(bakong_usage.calls, $2)`,
    [today(), dailyLimit()]
  );
}

// ---------------------------------------------------------------- mock

// md5 -> transaction, filled by simulatePaid (development only)
const mockPaid = new Map();

function simulatePaid(md5, { amount, currency = 'USD', toAccountId = accountId() }) {
  if (!isMock() || process.env.NODE_ENV === 'production') throw new Error('Simulated payments are for development only');
  const hash = require('node:crypto').randomBytes(32).toString('hex');
  mockPaid.set(md5, {
    hash,
    fromAccountId: 'customer@devb',
    toAccountId,
    currency,
    amount: Number(amount),
    description: 'mock payment',
    createdDateMs: Date.now(),
    acknowledgedDateMs: Date.now(),
  });
}

// ---------------------------------------------------------------- API

async function post(path, body, auth = true) {
  const res = await fetch(baseUrl() + path, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json' }, auth ? { Authorization: 'Bearer ' + token() } : {}),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

const unauthorized = (r) => r.status === 401 || (r.data && r.data.errorCode === 6);

// The token expired: ask Bakong for a new one with BAKONG_EMAIL (it is kept in memory only)
async function renewToken() {
  const email = process.env.BAKONG_EMAIL;
  if (!email || !(await takeCall())) return false;
  const r = await post('/v1/renew_token', { email }, false);
  const fresh = r.data && r.data.responseCode === 0 && r.data.data && r.data.data.token;
  if (!fresh) {
    console.error('Bakong token renew failed: ' + ((r.data && r.data.responseMessage) || 'HTTP ' + r.status));
    return false;
  }
  renewedToken = fresh;
  console.log('Bakong token was renewed. Put the new token from your email into BAKONG_TOKEN in Backend/.env.');
  return true;
}

// Asks Bakong about up to 50 QR codes in ONE request.
// Returns { ok, results: Map(md5 -> { status: 'SUCCESS'|'NOT_FOUND'|'STATIC_QR', data }), reason }
// ok=false means nothing was asked (budget used up, not configured, network…); payments stay as they are.
async function checkMd5List(md5s, { keep = 0 } = {}) {
  const list = [...new Set(md5s)].slice(0, 50);
  const results = new Map();
  if (!list.length) return { ok: true, results };

  if (isMock()) {
    // Never treat a simulated payment as real in production
    if (process.env.NODE_ENV === 'production') return { ok: false, results, reason: 'not_configured' };
    list.forEach((m) => {
      const tx = mockPaid.get(m);
      results.set(m, tx ? { status: 'SUCCESS', data: tx } : { status: 'NOT_FOUND', data: null });
    });
    return { ok: true, results };
  }

  if (!isReady()) return { ok: false, results, reason: 'not_configured' };
  if (!(await takeCall(keep))) return { ok: false, results, reason: 'daily_limit' };

  try {
    let r = await post('/v1/check_transaction_by_md5_list', list);
    if (unauthorized(r) && (await renewToken())) {
      if (!(await takeCall(keep))) return { ok: false, results, reason: 'daily_limit' };
      r = await post('/v1/check_transaction_by_md5_list', list);
    }
    if (r.status === 429) {
      await useUpToday();
      return { ok: false, results, reason: 'daily_limit' };
    }
    if (unauthorized(r)) return { ok: false, results, reason: 'unauthorized' };
    if (!r.data || r.data.responseCode !== 0 || !Array.isArray(r.data.data)) {
      return { ok: false, results, reason: (r.data && r.data.responseMessage) || 'HTTP ' + r.status };
    }
    r.data.data.forEach((item) => results.set(item.md5, { status: item.status, data: item.data || null }));
    return { ok: true, results };
  } catch (err) {
    return { ok: false, results, reason: 'network: ' + err.message };
  }
}

module.exports = {
  mode,
  isMock,
  isReady,
  missingSettings,
  accountId,
  dailyLimit,
  usedToday,
  makeQr,
  checkMd5List,
  simulatePaid,
};
