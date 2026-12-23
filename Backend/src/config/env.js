// Checks .env when the server starts
function checkEnv() {
  // The database is reached either by one DATABASE_URL (managed hosts give this)
  // or by the five discrete DB_* settings (the local setup). Only one is required.
  if (!(process.env.DATABASE_URL || "").trim()) {
    const missing = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD"].filter((k) => !process.env[k]);
    if (missing.length) {
      throw new Error(
        "Missing in Backend/.env: " + missing.join(", ") +
          " (or set DATABASE_URL instead of all five)"
      );
    }
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const secret = process.env.JWT_SECRET || '';

  if (isProduction && secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }
  if (isProduction && !process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_PASSWORD in production (the default admin123 is not allowed)');
  }
  const { BREVO_API_KEY, MAIL_FROM, MAIL_USER, MAIL_PASS, MAIL_SCRIPT_URL, MAIL_SCRIPT_SECRET } = process.env;
  if (BREVO_API_KEY && MAIL_FROM) {
    console.log('Emails are sent with Brevo from ' + MAIL_FROM);
  } else if (MAIL_SCRIPT_URL && MAIL_SCRIPT_SECRET) {
    console.log('Emails are sent with the Google script');
  } else if (BREVO_API_KEY || MAIL_FROM) {
    console.log('Brevo needs both BREVO_API_KEY and MAIL_FROM: one of them is empty.');
  } else if (!MAIL_USER || !MAIL_PASS) {
    console.log('MAIL_USER/MAIL_PASS empty: verification and reset codes are printed here instead of emailed.');
  }
}

// Frontend addresses allowed to call the API from a browser (comma separated in CLIENT_URL)
const allowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

module.exports = { checkEnv, allowedOrigins };
