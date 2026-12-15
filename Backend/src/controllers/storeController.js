const StoreModel = require('../models/storeModel');

const CONTENT_TYPES = ['BANNER', 'POLICY'];

// GET /api/store/settings
async function getSettings(req, res) {
  const settings = await StoreModel.getSettings();

  if (!settings) {
    return res.status(404).json({ message: 'Settings not found' });
  }

  res.json(settings);
}

// GET /api/store/districts
async function getDistricts(req, res) {
  const districts = await StoreModel.findDistricts();
  res.json(districts);
}

// GET /api/store/contents?type=BANNER|POLICY
async function getContents(req, res) {
  const type = req.query.type;

  if (type && !CONTENT_TYPES.includes(type)) {
    return res.status(400).json({ message: 'type must be BANNER or POLICY' });
  }

  const contents = await StoreModel.findContents(type);
  res.json(contents);
}

module.exports = {
  getSettings,
  getDistricts,
  getContents,
};
