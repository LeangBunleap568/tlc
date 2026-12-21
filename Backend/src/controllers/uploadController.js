const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { httpError } = require('../utils/httpError');

// Photos are saved here and served at /api/uploads/products/<name>
// Reel videos are saved here and served at /api/uploads/reels/<name>
// UPLOAD_DIR in .env lets production keep uploads on a disk that survives redeploys
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', '..', 'uploads');
const PRODUCT_DIR = path.join(UPLOAD_DIR, 'products');
const REEL_DIR = path.join(UPLOAD_DIR, 'reels');

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per photo
const MAX_FILES = 12;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB per video

// Keep files in memory first, so we can check them before saving to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: MAX_FILES },
});

const uploadVideoFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_SIZE, files: 1 },
});

// Checks the first bytes of the file: the file name or type sent by the browser can lie
function imageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 6 && /^GIF8[79]a$/.test(buf.toString('ascii', 0, 6))) return 'gif';
  return null;
}

// Same idea for videos: only the real first bytes decide what the file is
function videoType(buf) {
  // MP4 / MOV family: bytes 4-8 are "ftyp"
  if (buf.length > 12 && buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (/^(isom|iso2|iso4|iso5|iso6|mp41|mp42|avc1|M4V |mmp4|dash)$/.test(brand)) return 'mp4';
    return null;
  }

  // WebM / Matroska: starts with the EBML marker 1A 45 DF A3
  if (buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  return null;
}

// Runs multer and turns its errors into clear messages
function receivePhotos(req, res, next) {
  upload.array('images', MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(httpError(413, 'Each photo must be 5 MB or smaller'));
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(httpError(400, 'Send up to ' + MAX_FILES + ' photos in the field "images"'));
    }
    next(httpError(400, 'Upload failed: ' + err.message));
  });
}

// POST /api/admin/uploads  (form-data, field "images")
async function uploadPhotos(req, res) {
  const files = req.files || [];
  if (files.length === 0) throw httpError(400, 'Choose at least one photo');

  // Check every file before saving any of them
  const types = files.map((f) => imageType(f.buffer));
  if (types.some((t) => !t)) throw httpError(400, 'Only JPG, PNG, WEBP or GIF photos are allowed');

  await fs.mkdir(PRODUCT_DIR, { recursive: true });
  const urls = [];
  for (let i = 0; i < files.length; i++) {
    // Random name: nobody can guess other files or overwrite one
    const name = crypto.randomBytes(16).toString('hex') + '.' + types[i];
    await fs.writeFile(path.join(PRODUCT_DIR, name), files[i].buffer);
    urls.push('/api/uploads/products/' + name);
  }

  res.status(201).json({ urls });
}

// Runs multer for one video and turns its errors into clear messages
function receiveVideo(req, res, next) {
  uploadVideoFile.single('video')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(httpError(413, 'The video must be 50 MB or smaller'));
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(httpError(400, 'Send one video in the field "video"'));
    }
    next(httpError(400, 'Upload failed: ' + err.message));
  });
}

// POST /api/admin/uploads/video  (form-data, field "video")
async function uploadVideo(req, res) {
  if (!req.file) throw httpError(400, 'Choose a video');

  const type = videoType(req.file.buffer);
  if (!type) throw httpError(400, 'Only MP4 or WebM videos are allowed');

  await fs.mkdir(REEL_DIR, { recursive: true });
  // Random name: nobody can guess other files or overwrite one
  const name = crypto.randomBytes(16).toString('hex') + '.' + type;
  await fs.writeFile(path.join(REEL_DIR, name), req.file.buffer);

  res.status(201).json({ url: '/api/uploads/reels/' + name });
}

// Deletes one file we uploaded earlier, from its /api/uploads/... link.
// Anything that is not such a link (an http link, a data: link) is ignored,
// and a file that is already gone is not an error.
async function removeUploadedFile(url) {
  const match = /^\/api\/uploads\/(products|reels)\/([A-Za-z0-9._-]+)$/.exec(String(url || ''));
  if (!match) return false;

  await fs.rm(path.join(UPLOAD_DIR, match[1], match[2]), { force: true });
  return true;
}

module.exports = {
  UPLOAD_DIR,
  receivePhotos,
  uploadPhotos,
  receiveVideo,
  uploadVideo,
  removeUploadedFile,
};
