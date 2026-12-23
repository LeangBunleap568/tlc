const nodemailer = require('nodemailer');

let transporter = null;

// The text holds the customer's own name, so HTML signs in it are made harmless
const toHtml = (body) =>
  '<p>' + body.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>') + '</p>';

// Brevo sends over HTTPS, so it also works on hosts that block the Gmail (SMTP) ports, like free Render.
async function sendWithBrevo(to, subject, body) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY.trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'The Little Closet', email: process.env.MAIL_FROM.trim() },
      to: [{ email: to }],
      subject,
      textContent: body,
      htmlContent: toHtml(body), // Brevo asks for the HTML version
    }),
    signal: AbortSignal.timeout(10000), // do not keep the customer waiting if Brevo is slow
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error('Brevo ' + res.status + ' ' + (data.message || ''));
  }
}

// Your own Gmail through a small Google Apps Script (see docs/email-google-script.md). Also HTTPS.
async function sendWithScript(to, subject, body) {
  const res = await fetch(process.env.MAIL_SCRIPT_URL.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: process.env.MAIL_SCRIPT_SECRET.trim(), to, subject, body }),
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error('Google script ' + res.status + ' ' + (data.error || 'gave no answer'));
}

// 1. BREVO_API_KEY + MAIL_FROM: Brevo (online)
//    or MAIL_SCRIPT_URL + MAIL_SCRIPT_SECRET: Google script (online)
// 2. MAIL_USER + MAIL_PASS: Gmail (this computer)
// 3. Nothing set: the email is printed in the terminal (development)
async function sendMail(to, subject, body) {
  const { MAIL_USER, MAIL_PASS, BREVO_API_KEY, MAIL_FROM, MAIL_SCRIPT_URL, MAIL_SCRIPT_SECRET } = process.env;
  const online =
    BREVO_API_KEY && MAIL_FROM ? sendWithBrevo : MAIL_SCRIPT_URL && MAIL_SCRIPT_SECRET ? sendWithScript : null;

  if (online) {
    try {
      await online(to, subject, body);
      return true;
    } catch (err) {
      console.error('Email to ' + to + ' failed: ' + err.message);
      return false;
    }
  }

  if (!MAIL_USER || !MAIL_PASS) {
    console.log('\n[email not sent: MAIL_USER/MAIL_PASS empty]\nTo: ' + to + '\nSubject: ' + subject + '\n' + body + '\n');
    return false;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: MAIL_USER, pass: MAIL_PASS } });
  }

  try {
    await transporter.sendMail({ from: '"The Little Closet" <' + MAIL_USER + '>', to, subject, text: body });
    return true;
  } catch (err) {
    console.error('Email to ' + to + ' failed: ' + err.message);
    return false;
  }
}

module.exports = { sendMail };
