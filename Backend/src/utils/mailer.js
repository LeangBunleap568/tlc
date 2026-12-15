const nodemailer = require('nodemailer');

let transporter = null;

// Uses Gmail when MAIL_USER and MAIL_PASS are set. Otherwise the email is printed in the terminal (development).
async function sendMail(to, subject, body) {
  const { MAIL_USER, MAIL_PASS } = process.env;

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
