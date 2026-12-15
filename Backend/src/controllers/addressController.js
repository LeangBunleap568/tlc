const AddressModel = require('../models/addressModel');

const REQUIRED_FIELDS = [
  'recipient_name',
  'phone',
  'district_id',
  'sangkat',
  'street_detail',
  'latitude',
  'longitude',
];

// A number that is missing, not a number, or outside the map range
function badCoordinate(value, limit) {
  const number = Number(value);
  return Number.isNaN(number) || number < -limit || number > limit;
}

// Returns an error message, or null when the coordinates are fine.
// Undefined values are skipped so PUT can send only one of them.
function checkCoordinates(body) {
  if (body.latitude !== undefined && badCoordinate(body.latitude, 90)) {
    return 'latitude must be between -90 and 90';
  }
  if (body.longitude !== undefined && badCoordinate(body.longitude, 180)) {
    return 'longitude must be between -180 and 180';
  }
  return null;
}

// GET /api/addresses
async function getAddresses(req, res) {
  const addresses = await AddressModel.findByUser(req.user.id);
  res.json(addresses);
}

// POST /api/addresses
async function createAddress(req, res) {
  const body = req.body;

  const missing = REQUIRED_FIELDS.filter(
    (field) => body[field] === undefined || body[field] === null || body[field] === ''
  );

  if (missing.length > 0) {
    return res.status(400).json({ message: missing.join(', ') + ' is required' });
  }

  const coordinateError = checkCoordinates(body);
  if (coordinateError) {
    return res.status(400).json({ message: coordinateError });
  }

  if (!(await AddressModel.districtIsActive(body.district_id))) {
    return res.status(400).json({ message: 'district_id must be an active district' });
  }

  const newAddress = await AddressModel.create(req.user.id, body);
  res.status(201).json(newAddress);
}

// PUT /api/addresses/:id
async function updateAddress(req, res) {
  const id = req.params.id;
  const body = req.body;

  if (!(await AddressModel.findById(req.user.id, id))) {
    return res.status(404).json({ message: 'Address not found' });
  }

  const coordinateError = checkCoordinates(body);
  if (coordinateError) {
    return res.status(400).json({ message: coordinateError });
  }

  if (body.district_id !== undefined && !(await AddressModel.districtIsActive(body.district_id))) {
    return res.status(400).json({ message: 'district_id must be an active district' });
  }

  const updated = await AddressModel.update(req.user.id, id, body);
  res.json(updated);
}

// DELETE /api/addresses/:id
async function deleteAddress(req, res) {
  const id = req.params.id;

  if (!(await AddressModel.findById(req.user.id, id))) {
    return res.status(404).json({ message: 'Address not found' });
  }

  await AddressModel.remove(req.user.id, id);
  res.json({ message: 'Address deleted' });
}

// PUT /api/addresses/:id/default
async function setDefaultAddress(req, res) {
  const id = req.params.id;

  if (!(await AddressModel.findById(req.user.id, id))) {
    return res.status(404).json({ message: 'Address not found' });
  }

  const updated = await AddressModel.setDefault(req.user.id, id);
  res.json(updated);
}

module.exports = {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
