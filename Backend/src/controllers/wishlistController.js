const WishlistModel = require('../models/wishlistModel');

// GET /api/wishlist
async function getWishlist(req, res) {
  const products = await WishlistModel.findByUser(req.user.id);
  res.json(products);
}

// POST /api/wishlist/:productId
async function addToWishlist(req, res) {
  const productId = req.params.productId;

  if (!(await WishlistModel.productExists(productId))) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const item = await WishlistModel.add(req.user.id, productId);
  res.status(201).json(item);
}

// DELETE /api/wishlist/:productId
async function removeFromWishlist(req, res) {
  const removed = await WishlistModel.remove(req.user.id, req.params.productId);

  if (removed === 0) {
    return res.status(404).json({ message: 'Product not in wishlist' });
  }

  res.json({ message: 'Product removed from wishlist' });
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
