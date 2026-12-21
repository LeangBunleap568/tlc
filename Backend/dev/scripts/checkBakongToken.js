// Which Bakong server does BAKONG_TOKEN in .env belong to? (SIT or production)
// Run: npm run bakong:check   — it uses 1 request on each server, and never prints the token.
require('dotenv').config();

const token = String(process.env.BAKONG_TOKEN || '').trim();
const servers = {
  'SIT       ': 'https://sit-api-bakong.nbc.gov.kh',
  'Production': 'https://api-bakong.nbc.gov.kh',
};

async function check(name, url) {
  try {
    const res = await fetch(url + '/v1/check_transaction_by_md5', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ md5: '00000000000000000000000000000000' }),
      signal: AbortSignal.timeout(20000),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 || body.errorCode === 6) return console.log(name, '-> NO  (token is not for this server)');
    if (res.status === 429) return console.log(name, '-> ?   (too many requests today, try tomorrow)');
    if (body.responseCode === 1 && body.errorCode === 1) return console.log(name, '-> YES (token works here)');
    console.log(name, '-> ?   HTTP', res.status, JSON.stringify(body).slice(0, 200));
  } catch (err) {
    console.log(name, '-> ?   could not connect:', err.message);
  }
}

(async () => {
  if (!token) return console.log('BAKONG_TOKEN is empty in Backend/.env');
  for (const [name, url] of Object.entries(servers)) await check(name, url);
})();
