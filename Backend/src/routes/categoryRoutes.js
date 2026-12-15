const express = require('express');
const { requireAdmin } = require('../middlewares/auth');

const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const router = express.Router();

router.get('/', getAllCategories);

router.get('/:id', getCategoryById);

router.post('/', requireAdmin, createCategory);

router.put('/:id', requireAdmin, updateCategory);

router.delete('/:id', requireAdmin, deleteCategory);

module.exports = router;
