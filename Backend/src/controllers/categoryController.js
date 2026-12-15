const CategoryModel = require('../models/categoryModel');
const ProductModel = require('../models/productModel');
const { text, limit } = require('../utils/validate');

const isAdmin = (req) => req.user && req.user.role === 'ADMIN';

// GET /api/categories
async function getAllCategories(req, res) {
  const categories = await CategoryModel.findAll();
  // Hidden categories are only shown to admins who ask for ?all=1
  res.json(isAdmin(req) && req.query.all === '1' ? categories : categories.filter((c) => c.active));
}

// GET /api/categories/:id
async function getCategoryById(req, res) {
  const category = await CategoryModel.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: 'Category not found' });
  }

  res.json(category);
}

// POST /api/categories
async function createCategory(req, res) {
  const { id, en, km, order, active, img } = req.body;

  if (!id || !text(en) || !text(km)) {
    return res.status(400).json({ message: 'id, en and km are required' });
  }
  if (!/^[a-z0-9-]{1,100}$/.test(String(id))) {
    return res.status(400).json({ message: 'id must use only a-z, 0-9 and -' });
  }

  if (await CategoryModel.findById(id)) {
    return res.status(409).json({ message: 'Category id already exists' });
  }

  const newCategory = await CategoryModel.create({
    id: id,
    en: limit(en, 80),
    km: limit(km, 80),
    order: order || 1,
    active: active !== false,
    img: img || null,
  });

  res.status(201).json(newCategory);
}

// PUT /api/categories/:id
async function updateCategory(req, res) {
  const id = req.params.id;

  if (!(await CategoryModel.findById(id))) {
    return res.status(404).json({ message: 'Category not found' });
  }

  const { en, km, order, active, img } = req.body;
  if ((en !== undefined && !text(en)) || (km !== undefined && !text(km))) {
    return res.status(400).json({ message: 'en and km cannot be empty' });
  }
  const updated = await CategoryModel.update(id, {
    en: en === undefined ? undefined : limit(en, 80),
    km: km === undefined ? undefined : limit(km, 80),
    order: order === undefined ? undefined : Number(order),
    active: typeof active === 'boolean' ? active : undefined,
    img: img === undefined ? undefined : limit(img, 2000),
  });
  res.json(updated);
}

// DELETE /api/categories/:id
async function deleteCategory(req, res) {
  const id = req.params.id;

  if (!(await CategoryModel.findById(id))) {
    return res.status(404).json({ message: 'Category not found' });
  }

  if ((await ProductModel.countByCategory(id)) > 0) {
    return res.status(409).json({ message: 'This category still has products. Delete them first.' });
  }

  await CategoryModel.remove(id);
  res.json({ message: 'Category deleted' });
}

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
