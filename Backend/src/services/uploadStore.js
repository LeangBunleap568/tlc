const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/db');

// Uploaded files live in UPLOAD_DIR: products/ (photos), reels/ (videos), proofs/ (delivery photos).
// A free host (Render) empties its disk on every restart. There, each new file is also kept in the
// database, and is put back on the disk the first time somebody asks for it again.
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', '..', 'uploads');

// UPLOADS_IN_DB=1 / 0 decides it. Without it: on for Render when no lasting disk (UPLOAD_DIR) is set.
const keepInDb = () =>
  process.env.UPLOADS_IN_DB ? process.env.UPLOADS_IN_DB === '1' : !!process.env.RENDER && !process.env.UPLOAD_DIR;

const SAFE = /^(products|reels|proofs)\/([A-Za-z0-9_-][A-Za-z0-9._-]*)$/;

async function writeToDisk(name, buffer) {
  const file = path.join(UPLOAD_DIR, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  // Write under another name first, so nobody gets half a file
  const temp = file + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  await fs.writeFile(temp, buffer);
  await fs.rename(temp, file);
}

// name: 'products/abc.jpg'
async function saveUpload(name, buffer) {
  if (!SAFE.test(name)) throw new Error('Bad upload name');
  if (keepInDb()) {
    await db.query('INSERT INTO upload_files (name, data) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET data = $2', [name, buffer]);
  }
  await writeToDisk(name, buffer);
}

// Puts the file back on the disk when only the database still has it
async function restoreUpload(name) {
  if (!keepInDb() || !SAFE.test(name)) return;
  try {
    await fs.access(path.join(UPLOAD_DIR, name));
  } catch {
    const { rows } = await db.query('SELECT data FROM upload_files WHERE name = $1', [name]);
    if (rows[0]) await writeToDisk(name, rows[0].data);
  }
}

async function removeUpload(name) {
  if (!SAFE.test(name)) return;
  if (keepInDb()) await db.query('DELETE FROM upload_files WHERE name = $1', [name]);
  await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
}

// Express: runs before express.static on /api/uploads
async function restoreMiddleware(req, res, next) {
  await restoreUpload(req.path.slice(1));
  next();
}

module.exports = { UPLOAD_DIR, saveUpload, restoreUpload, removeUpload, restoreMiddleware };
