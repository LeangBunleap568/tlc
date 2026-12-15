const express = require('express');
const { requireAdmin } = require('../middlewares/auth');

const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

router.get('/', getAllProducts);

router.get('/:id', getProductById);

router.post('/', requireAdmin, createProduct);

router.put('/:id', requireAdmin, updateProduct);

router.delete('/:id', requireAdmin, deleteProduct);

module.exports = router;
