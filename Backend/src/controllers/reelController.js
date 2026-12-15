const ReelModel = require('../models/reelModel');
const ProductModel = require('../models/productModel');
const { removeUploadedFile } = require('./uploadController');
const { httpError } = require('../utils/httpError');
const { text, limit, toId } = require('../utils/validate');

// A media link must be an http(s) link, an uploaded file (/api/uploads/...) or empty.
// Empty means "remove the current one".
const isLink = (url) => /^(https?:\/\/\S+|\/(?!\/)\S+)$/.test(url);

// Checks a reel body. creating = true means pid and name are required.
// Fields that are not sent come back as undefined, so the model's COALESCE keeps them.
function readReel(body, creating) {
  if (creating && (body.pid === undefined || !text(body.name))) {
    throw httpError(400, 'pid and name are required');
  }
  if (body.name !== undefined && !text(body.name)) throw httpError(400, 'name cannot be empty');
  if (body.dur !== undefined && !(Number.isInteger(Number(body.dur)) && Number(body.dur) > 0 && Number(body.dur) < 600)) {
    throw httpError(400, 'dur must be a whole number of seconds between 1 and 599');
  }
  if (body.order !== undefined && !(Number.isInteger(Number(body.order)) && Number(body.order) >= 0)) {
    throw httpError(400, 'order must be a whole number 0 or more');
  }
  if (body.video !== undefined && text(body.video) && !isLink(text(body.video))) {
    throw httpError(400, 'video must be an http(s) link or an uploaded file path');
  }
  if (body.cover !== undefined && text(body.cover) && !isLink(text(body.cover))) {
    throw httpError(400, 'cover must be an http(s) link or an uploaded file path');
  }

  return {
    pid: body.pid === undefined ? undefined : toId(body.pid, 'pid'),
    name: body.name === undefined ? undefined : limit(body.name, 120),
    name_km: body.name_km === undefined ? undefined : limit(body.name_km, 120),
    caption_en: body.caption_en === undefined ? undefined : limit(body.caption_en, 2000),
    caption_km: body.caption_km === undefined ? undefined : limit(body.caption_km, 2000),
    video: body.video === undefined ? undefined : limit(body.video, 2000),
    cover: body.cover === undefined ? undefined : limit(body.cover, 2000),
    dur: body.dur === undefined ? undefined : Number(body.dur),
    order: body.order === undefined ? undefined : Number(body.order),
    visible: typeof body.visible === 'boolean' ? body.visible : undefined,
  };
}

// GET /api/reels  (public: visible reels on products that are still on sale)
async function getPublicReels(req, res) {
  res.json(await ReelModel.findPublic());
}

// GET /api/admin/reels  (admin: every reel, hidden ones too)
async function getAllReels(req, res) {
  res.json(await ReelModel.findAll());
}

// POST /api/admin/reels
async function createReel(req, res) {
  const data = readReel(req.body, true);

  if (!(await ProductModel.findById(data.pid))) {
    return res.status(400).json({ message: 'Product does not exist' });
  }

  const reel = await ReelModel.create({
    pid: data.pid,
    name: data.name,
    name_km: data.name_km || null,
    caption_en: data.caption_en || null,
    caption_km: data.caption_km || null,
    video: data.video || null,
    cover: data.cover || null,
    dur: data.dur || 15,
    order: data.order || 0,
    visible: data.visible !== false,
  });

  res.status(201).json(reel);
}

// PUT /api/admin/reels/:id
async function updateReel(req, res) {
  const id = toId(req.params.id);
  const current = await ReelModel.findById(id);

  if (!current) {
    return res.status(404).json({ message: 'Reel not found' });
  }

  const data = readReel(req.body, false);
  if (data.pid && !(await ProductModel.findById(data.pid))) {
    return res.status(400).json({ message: 'Product does not exist' });
  }

  // Sending video or cover as '' clears it (see reelModel.update).
  // Either way, a link that is replaced or cleared leaves a file nobody uses.
  const oldVideo = data.video !== undefined && data.video !== current.video ? current.video : null;
  const oldCover = data.cover !== undefined && data.cover !== current.cover ? current.cover : null;

  const updated = await ReelModel.update(id, data);

  if (oldVideo) await removeUploadedFile(oldVideo);
  // The old cover may also be a product photo or another reel's cover: keep it then
  if (oldCover && !(await ReelModel.coverUsedElsewhere(oldCover, id))) {
    await removeUploadedFile(oldCover);
  }

  res.json(updated);
}

// DELETE /api/admin/reels/:id  (the reel row and its uploaded files)
async function deleteReel(req, res) {
  const id = toId(req.params.id);
  const reel = await ReelModel.findById(id);

  if (!reel) {
    return res.status(404).json({ message: 'Reel not found' });
  }

  // The cover may also be a product photo or another reel's cover: keep it then
  const coverShared = reel.cover ? await ReelModel.coverUsedElsewhere(reel.cover, id) : true;

  await ReelModel.remove(id);

  if (reel.video) await removeUploadedFile(reel.video);
  if (reel.cover && !coverShared) await removeUploadedFile(reel.cover);

  res.json({ message: 'Reel deleted' });
}

// PUT /api/admin/reels/order   body: { ids: [3, 1, 2] }
async function setReelOrder(req, res) {
  const ids = req.body.ids;

  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) {
    return res.status(400).json({ message: 'ids must be a list of reel ids' });
  }

  const clean = ids.map((id) => toId(id, 'ids'));
  if (new Set(clean).size !== clean.length) {
    return res.status(400).json({ message: 'ids must not repeat' });
  }

  res.json(await ReelModel.setOrder(clean));
}

module.exports = {
  getPublicReels,
  getAllReels,
  createReel,
  updateReel,
  deleteReel,
  setReelOrder,
};
