const ProductModel = require('../models/productModel');
const CategoryModel = require('../models/categoryModel');
const { httpError } = require('../utils/httpError');
const { text, limit, toId } = require('../utils/validate');

const isAdmin = (req) => req.user && req.user.role === 'ADMIN';

// Checks a product body. creating = true means code, name, cat and price are required.
function readProduct(body, creating) {
  if (creating && (!body.code || !body.name || !body.cat || body.price === undefined)) {
    throw httpError(400, 'code, name, cat and price are required');
  }
  if (body.code !== undefined && !/^[a-z0-9-]{1,220}$/.test(String(body.code))) {
    throw httpError(400, 'code must use only a-z, 0-9 and -');
  }
  if (body.name !== undefined && !text(body.name)) throw httpError(400, 'name cannot be empty');
  if (body.price !== undefined && !(Number(body.price) > 0 && Number(body.price) < 100000)) {
    throw httpError(400, 'price must be more than 0');
  }
  if (body.images !== undefined) {
    if (!Array.isArray(body.images) || body.images.length > 12) throw httpError(400, 'images must be a list of up to 12');
    if (body.images.some((u) => typeof u !== 'string' || !/^(https?:\/\/|data:image\/|\/(?!\/))/.test(u))) {
      throw httpError(400, 'each image must be an http(s) link, a /path or an uploaded image');
    }
  }
  if (body.variants !== undefined) {
    if (!Array.isArray(body.variants) || body.variants.length === 0 || body.variants.length > 100) {
      throw httpError(400, 'variants must be a list with 1 to 100 items');
    }
    for (const v of body.variants) {
      if (!v || !text(v.sku) || !text(v.size) || !text(v.color)) throw httpError(400, 'each variant needs sku, size and color');
      if (v.stock !== undefined && !(Number.isInteger(Number(v.stock)) && Number(v.stock) >= 0)) {
        throw httpError(400, 'stock must be a whole number 0 or more');
      }
      if (v.stock_was != null && !(Number.isInteger(Number(v.stock_was)) && Number(v.stock_was) >= 0)) {
        throw httpError(400, 'stock_was must be a whole number 0 or more');
      }
    }
  }
  return {
    code: body.code,
    name: body.name === undefined ? undefined : limit(body.name, 200),
    name_km: body.name_km === undefined ? undefined : limit(body.name_km, 200),
    cat: body.cat,
    price: body.price === undefined ? undefined : Number(body.price),
    desc: body.desc === undefined ? undefined : limit(body.desc, 5000),
    desc_km: body.desc_km === undefined ? undefined : limit(body.desc_km, 5000),
    images: body.images,
    active: typeof body.active === 'boolean' ? body.active : undefined,
    variants: body.variants
      ? body.variants.map((v) => ({
          sku: limit(v.sku, 64),
          size: limit(v.size, 20),
          color: limit(v.color, 40),
          price: v.price === undefined ? undefined : Number(v.price),
          sale_price: v.sale_price === undefined || v.sale_price === null ? undefined : Number(v.sale_price),
          stock: v.stock === undefined ? 0 : Number(v.stock),
          // The stock the admin form showed when it was opened. With it, the server adds only the
          // admin's change, so orders placed while the form was open are not overwritten.
          stock_was: v.stock_was == null ? undefined : Number(v.stock_was),
        }))
      : undefined,
  };
}

// GET /api/products?cat=&size=&color=&min=&max=&q=  (admins with ?all=1 also see hidden products)
async function getAllProducts(req, res) {
  const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v));

  // Optional paging: ?limit=1..100&offset=0.. → the total is sent in the X-Total-Count header.
  // Without limit the whole list comes back, as before.
  let page = { limit: null, offset: 0 };
  if (req.query.limit !== undefined) {
    const lim = Number(req.query.limit);
    const off = req.query.offset === undefined ? 0 : Number(req.query.offset);
    if (!Number.isInteger(lim) || lim < 1 || lim > 100) throw httpError(400, 'limit must be 1 to 100');
    if (!Number.isInteger(off) || off < 0) throw httpError(400, 'offset must be 0 or more');
    page = { limit: lim, offset: off };
  }

  const { rows, total } = await ProductModel.findAll({
    publicOnly: !(isAdmin(req) && req.query.all === '1'),
    cat: limit(req.query.cat, 100) || undefined,
    size: limit(req.query.size, 20) || undefined,
    color: limit(req.query.color, 40) || undefined,
    min: num(req.query.min),
    max: num(req.query.max),
    q: limit(req.query.q, 100) || undefined,
    ...page,
  });
  res.set('X-Total-Count', String(total));
  res.json(rows);
}

// GET /api/products/:id
async function getProductById(req, res) {
  const product = await ProductModel.findById(toId(req.params.id), { publicOnly: !isAdmin(req) });

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  res.json(product);
}

// POST /api/products
// code = product slug (unique), cat = category id ('tops'), price = default price for variants
async function createProduct(req, res) {
  const { code, name, name_km, cat, price, desc, desc_km, images, variants } = readProduct(req.body, true);

  if (!(await CategoryModel.findById(cat))) {
    return res.status(400).json({ message: 'Category does not exist' });
  }

  const newProduct = await ProductModel.create({
    code: code,
    name: name,
    name_km: name_km,
    cat: cat,
    price: price,
    desc: desc || '',
    desc_km: desc_km,
    images: images || [],
    variants: variants || [],
  });

  res.status(201).json(newProduct);
}

// PUT /api/products/:id
async function updateProduct(req, res) {
  const id = toId(req.params.id);

  if (!(await ProductModel.findById(id))) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const data = readProduct(req.body, false);
  if (data.cat && !(await CategoryModel.findById(data.cat))) {
    return res.status(400).json({ message: 'Category does not exist' });
  }

  const updated = await ProductModel.update(id, data);
  res.json(updated);
}

// DELETE /api/products/:id
async function deleteProduct(req, res) {
  const id = toId(req.params.id);

  if (!(await ProductModel.findById(id))) {
    return res.status(404).json({ message: 'Product not found' });
  }

  await ProductModel.remove(id);
  res.json({ message: 'Product deleted' });
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
