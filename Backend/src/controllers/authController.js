const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const { signToken } = require('../utils/jwt');
const { makeCode, hashCode, sameHash } = require('../utils/codes');
const { sendMail } = require('../utils/mailer');
const { text, isEmail, requireFields, limit } = require('../utils/validate');

const RESET_MINUTES = 10; // the shop screen says "expires in 10 minutes"
const MIN_PASSWORD = 6;

function checkPassword(password) {
  const value = String(password || '');
  if (value.length < MIN_PASSWORD || value.length > 72) {
    return 'Password must be 6 to 72 characters';
  }
  return null;
}

async function sendVerifyCode(user) {
  const code = makeCode();
  await UserModel.setVerifyToken(user.id, hashCode(code));
  await sendMail(
    user.email,
    'Your The Little Closet verification code',
    'Hello ' + user.name + ',\n\nYour verification code is: ' + code + '\n\nEnter it on the website to activate your account.'
  );
}

// POST /api/auth/register
async function register(req, res) {
  requireFields(req.body, ['name', 'email', 'password']);
  const name = limit(req.body.name, 120);
  const email = text(req.body.email).toLowerCase();

  if (!isEmail(email)) {
    return res.status(400).json({ message: 'Email is not valid' });
  }
  const pwError = checkPassword(req.body.password);
  if (pwError) {
    return res.status(400).json({ message: pwError });
  }
  if (await UserModel.findSecretByEmail(email)) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(String(req.body.password), 10);
  const user = await UserModel.create({ name, email, passwordHash });
  await sendVerifyCode(user);

  res.status(201).json({ token: signToken(user), user, message: 'We sent a 6-digit code to your email' });
}

// POST /api/auth/login
async function login(req, res) {
  requireFields(req.body, ['email', 'password']);

  const found = await UserModel.findSecretByEmail(text(req.body.email));
  const passwordOk = found && (await bcrypt.compare(String(req.body.password), found.password_hash));

  // Same answer for "no such email" and "wrong password", so emails cannot be guessed
  if (!passwordOk) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }

  const user = await UserModel.findById(found.id);
  res.json({ token: signToken(user), user });
}

// POST /api/auth/verify-email  { email, code }
async function verifyEmail(req, res) {
  requireFields(req.body, ['email', 'code']);
  const found = await UserModel.findSecretByEmail(text(req.body.email));

  if (found && found.is_verified) {
    return res.json({ message: 'Email already verified', user: await UserModel.findById(found.id) });
  }
  if (!found || !sameHash(found.verify_token, hashCode(text(req.body.code)))) {
    return res.status(400).json({ message: 'The code is not correct' });
  }

  await UserModel.markVerified(found.id);
  res.json({ message: 'Email verified', user: await UserModel.findById(found.id) });
}

// POST /api/auth/resend-verification  { email }
async function resendVerification(req, res) {
  const found = await UserModel.findSecretByEmail(text(req.body.email));
  if (found && !found.is_verified) {
    await sendVerifyCode(found);
  }
  res.json({ message: 'If the account exists and is not verified, a new code was sent' });
}

// POST /api/auth/forgot-password  { email }
// Always answers the same way, so nobody can test which emails have accounts
async function forgotPassword(req, res) {
  const found = await UserModel.findSecretByEmail(text(req.body.email));

  if (found) {
    const code = makeCode();
    const expiresAt = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
    await UserModel.setResetToken(found.id, hashCode(code), expiresAt);
    await sendMail(
      found.email,
      'Reset your The Little Closet password',
      'Your password reset code is: ' + code + '\n\nIt expires in ' + RESET_MINUTES + ' minutes. If you did not ask for this, ignore this email.'
    );
  }

  res.json({ message: 'If the email has an account, a reset code was sent' });
}

async function findValidReset(email, code) {
  const found = await UserModel.findSecretByEmail(text(email));
  const ok =
    found &&
    found.reset_token &&
    new Date(found.reset_expires_at) > new Date() &&
    sameHash(found.reset_token, hashCode(text(code)));
  return ok ? found : null;
}

// POST /api/auth/check-reset-code  { email, code }
async function checkResetCode(req, res) {
  requireFields(req.body, ['email', 'code']);
  if (!(await findValidReset(req.body.email, req.body.code))) {
    return res.status(400).json({ message: 'The code is not correct or has expired' });
  }
  res.json({ message: 'Code is correct' });
}

// POST /api/auth/reset-password  { email, code, password }
async function resetPassword(req, res) {
  requireFields(req.body, ['email', 'code', 'password']);
  const found = await findValidReset(req.body.email, req.body.code);

  if (!found) {
    return res.status(400).json({ message: 'The code is not correct or has expired' });
  }
  const pwError = checkPassword(req.body.password);
  if (pwError) {
    return res.status(400).json({ message: pwError });
  }

  await UserModel.setPassword(found.id, await bcrypt.hash(String(req.body.password), 10));
  res.json({ message: 'Password changed. You can sign in now.' });
}

// GET /api/auth/me
async function me(req, res) {
  const user = await UserModel.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json(user);
}

module.exports = {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  checkResetCode,
  resetPassword,
  me,
  checkPassword,
};
