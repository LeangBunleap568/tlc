const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');

// When the database has no admin yet, create one.
// Set ADMIN_EMAIL / ADMIN_PASSWORD in .env to choose your own; change the password before going live.
async function ensureDefaultAdmin() {
  if ((await UserModel.countAdmins()) > 0) return;

  const email = process.env.ADMIN_EMAIL || 'admin@gmail.com';
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  if (await UserModel.findSecretByEmail(email)) {
    console.log('ADMIN_EMAIL ' + email + ' already belongs to a customer account. No admin was created.');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await UserModel.create({ name: 'Store Admin', email, passwordHash, role: 'ADMIN', isVerified: true });
  console.log('Created default admin: ' + email);
}

module.exports = { ensureDefaultAdmin };
