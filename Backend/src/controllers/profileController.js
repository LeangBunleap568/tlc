const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const { checkPassword } = require('./authController');
const { requireFields, limit, text } = require('../utils/validate');
const { createLinkCode, botUsername } = require('../services/telegramLinkService');

// GET /api/profile
async function getProfile(req, res) {
  res.json(await UserModel.findById(req.user.id));
}

// PUT /api/profile  { name?, language? }
async function updateProfile(req, res) {
  const { name, language } = req.body;

  if (name !== undefined && !text(name)) {
    return res.status(400).json({ message: 'name cannot be empty' });
  }
  if (language !== undefined && !['en', 'km'].includes(language)) {
    return res.status(400).json({ message: 'language must be en or km' });
  }

  const user = await UserModel.updateProfile(req.user.id, {
    name: name === undefined ? undefined : limit(name, 120),
    language,
  });
  res.json(user);
}

// PUT /api/profile/password  { current_password, new_password }
async function changePassword(req, res) {
  requireFields(req.body, ['current_password', 'new_password']);
  const found = await UserModel.findSecretById(req.user.id);

  if (!(await bcrypt.compare(String(req.body.current_password), found.password_hash))) {
    return res.status(400).json({ message: 'Current password is not correct' });
  }
  const pwError = checkPassword(req.body.new_password);
  if (pwError) {
    return res.status(400).json({ message: pwError });
  }

  await UserModel.setPassword(req.user.id, await bcrypt.hash(String(req.body.new_password), 10));
  res.json({ message: 'Password changed' });
}

// POST /api/profile/telegram  -> a link that connects this account to the shop bot
async function telegramLink(req, res) {
  const bot = await botUsername();
  if (!bot) {
    return res.status(503).json({ message: 'Telegram bot is not set up on the server' });
  }
  const code = createLinkCode(req.user.id);
  res.json({ url: 'https://t.me/' + bot + '?start=' + code, expires_in_minutes: 15 });
}

// DELETE /api/profile/telegram
async function telegramUnlink(req, res) {
  await UserModel.setTelegramChat(req.user.id, null);
  res.json({ message: 'Telegram disconnected' });
}

module.exports = { getProfile, updateProfile, changePassword, telegramLink, telegramUnlink };
