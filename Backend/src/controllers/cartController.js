const CartModel = require('../models/cartModel');
const { toId } = require('../utils/validate');
const { httpError } = require('../utils/httpError');

const GUEST_TOKEN = /^[a-f0-9]{32,64}$/;

// Signed-in user, or a guest identified by the X-Guest-Token header (random hex made by the browser)
function ownerOf(req) {
  if (req.user) return { userId: req.user.id };
  const token = String(req.headers['x-guest-token'] || '');
  if (!GUEST_TOKEN.test(token)) {
    throw httpError(400, 'Sign in, or send an X-Guest-Token header (32-64 hex characters)');
  }
  return { guestToken: token };
}

async function cartView(owner) {
  const items = await CartModel.findItems(owner);
  const subtotal = items
    .filter((i) => i.available && i.stock > 0)
    .reduce((sum, i) => sum + i.price * Math.min(i.quantity, i.stock), 0);
  return { items, subtotal: Math.round(subtotal * 100) / 100 };
}

async function variantIdFrom(body) {
  if (body.variant_id !== undefined) return toId(body.variant_id, 'variant_id');
  if (body.sku) return CartModel.findVariantIdBySku(String(body.sku));
  throw httpError(400, 'variant_id or sku is required');
}

function quantityFrom(value) {
  const q = Number(value === undefined ? 1 : value);
  if (!Number.isInteger(q) || q < 1 || q > 99) {
    throw httpError(400, 'quantity must be a whole number from 1 to 99');
  }
  return q;
}

// Adds quantity to the line (or makes a new line), never above stock
async function addToOwner(owner, variantId, quantity) {
  const variant = await CartModel.findVariant(variantId);
  if (!variant || !variant.available) throw httpError(404, 'This item is not for sale');
  if (variant.stock < 1) throw httpError(409, 'This item is out of stock');

  const line = await CartModel.findLine(owner, variantId);
  const wanted = (line ? line.quantity : 0) + quantity;
  const qty = Math.min(wanted, variant.stock);

  if (line) await CartModel.setQuantity(line.id, qty);
  else await CartModel.insertLine(owner, variantId, qty);

  return qty < wanted ? 'Only ' + variant.stock + ' left in stock, so the quantity was limited' : null;
}

// GET /api/cart
async function getCart(req, res) {
  res.json(await cartView(ownerOf(req)));
}

// POST /api/cart  { variant_id | sku, quantity }
async function addItem(req, res) {
  const owner = ownerOf(req);
  const variantId = await variantIdFrom(req.body);
  if (!variantId) return res.status(404).json({ message: 'Item not found' });

  const note = await addToOwner(owner, variantId, quantityFrom(req.body.quantity));
  res.status(201).json({ ...(await cartView(owner)), note });
}

// PUT /api/cart/:itemId  { quantity }
async function updateItem(req, res) {
  const owner = ownerOf(req);
  const line = await CartModel.findLineById(owner, toId(req.params.itemId, 'itemId'));
  if (!line) return res.status(404).json({ message: 'Cart item not found' });

  const quantity = quantityFrom(req.body.quantity);
  const variant = await CartModel.findVariant(line.variant_id);
  if (quantity > variant.stock) {
    return res.status(409).json({ message: 'Only ' + variant.stock + ' left in stock' });
  }

  await CartModel.setQuantity(line.id, quantity);
  res.json(await cartView(owner));
}

// DELETE /api/cart/:itemId
async function removeItem(req, res) {
  const owner = ownerOf(req);
  if ((await CartModel.removeLine(owner, toId(req.params.itemId, 'itemId'))) === 0) {
    return res.status(404).json({ message: 'Cart item not found' });
  }
  res.json(await cartView(owner));
}

// DELETE /api/cart
async function clearCart(req, res) {
  const owner = ownerOf(req);
  await CartModel.clear(owner);
  res.json(await cartView(owner));
}

// POST /api/cart/merge  { guest_token }  (after login: move the guest cart into the user's cart)
async function mergeCart(req, res) {
  const token = String(req.body.guest_token || '');
  if (!GUEST_TOKEN.test(token)) return res.status(400).json({ message: 'guest_token is not valid' });

  const guest = { guestToken: token };
  const user = { userId: req.user.id };
  const notes = [];

  for (const item of await CartModel.findItems(guest)) {
    try {
      const note = await addToOwner(user, item.variant_id, item.quantity);
      if (note) notes.push(item.name_en + ': ' + note);
    } catch (err) {
      notes.push(item.name_en + ': ' + err.message);
    }
  }
  await CartModel.clear(guest);

  res.json({ ...(await cartView(user)), notes });
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, mergeCart, cartView };
