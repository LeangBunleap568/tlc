import { apiRequest, apiUpload, USE_MOCK_API } from './apiClient';

export const API_ON = !USE_MOCK_API;

const toProduct = (p) => ({
  id: p.id,
  code: p.code,
  name: p.name,
  nameKm: p.name_km || '',
  cat: p.cat,
  price: p.price,
  desc: p.desc || '',
  images: p.images || [],
  active: p.active !== false,
  variants: (p.variants || []).map((v) => ({
    sku: v.sku,
    size: v.size,
    color: v.color,
    stock: v.stock,
  })),
});

const toCategory = (c) => ({
  id: c.id,
  en: c.en,
  km: c.km || '',
  order: c.order,
  active: c.active,
  img: c.img || 'Oat',
});

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// all = true: admins also get hidden products and categories
export async function loadCatalog(all = false) {
  const q = all ? '?all=1' : '';
  const [cats, products] = await Promise.all([apiRequest('/categories' + q), apiRequest('/products' + q)]);
  return {
    cats: cats.map(toCategory),
    products: products.map(toProduct),
  };
}

export const loginRequest = (email, password) =>
  apiRequest('/auth/login', { method: 'POST', body: { email, password } });

export const registerRequest = (name, email, password) =>
  apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });

// Photos picked or cropped on this computer (data: or blob: links) are sent to the server first,
// then the product keeps the server links (/api/uploads/products/...)
const isLocalImage = (url) => /^(data:image\/|blob:)/.test(url);

async function uploadLocalImages(images) {
  const local = images.filter(isLocalImage);
  if (local.length === 0) return images;

  const form = new FormData();
  for (let i = 0; i < local.length; i++) {
    const blob = await (await fetch(local[i])).blob();
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    form.append('images', blob, 'photo-' + (i + 1) + '.' + ext);
  }

  const { urls } = await apiUpload('/admin/uploads', form);
  let next = 0;
  return images.map((url) => (isLocalImage(url) ? urls[next++] : url));
}

export async function saveProduct(id, base) {
  const body = {
    name: base.name,
    cat: base.cat,
    price: base.price,
    desc: base.desc,
    images: await uploadLocalImages(base.images),
    variants: base.variants.map((v) => ({ ...v, price: base.price })),
  };

  const saved = id
    ? await apiRequest('/products/' + id, { method: 'PUT', body })
    : await apiRequest('/products', {
        method: 'POST',
        body: { ...body, code: slugify(base.name) + '-' + Date.now().toString(36) },
      });

  return toProduct(saved);
}

export const deleteProduct = (id) => apiRequest('/products/' + id, { method: 'DELETE' });

export async function createCategory(cat) {
  const saved = await apiRequest('/categories', {
    method: 'POST',
    body: { ...cat, id: slugify(cat.en) || 'category-' + Date.now().toString(36) },
  });
  return toCategory(saved);
}

export const updateCategory = (id, patch) => apiRequest('/categories/' + id, { method: 'PUT', body: patch });

export const deleteCategory = (id) => apiRequest('/categories/' + id, { method: 'DELETE' });

// ---------- Account ----------
export const meRequest = () => apiRequest('/auth/me');

export const verifyEmailRequest = (email, code) =>
  apiRequest('/auth/verify-email', { method: 'POST', body: { email, code } });

export const resendVerifyRequest = (email) =>
  apiRequest('/auth/resend-verification', { method: 'POST', body: { email } });

export const forgotRequest = (email) => apiRequest('/auth/forgot-password', { method: 'POST', body: { email } });

export const checkResetRequest = (email, code) =>
  apiRequest('/auth/check-reset-code', { method: 'POST', body: { email, code } });

export const resetPasswordRequest = (email, code, password) =>
  apiRequest('/auth/reset-password', { method: 'POST', body: { email, code, password } });

// ---------- Wishlist ----------
export async function loadWishlist() {
  const rows = await apiRequest('/wishlist');
  return rows.map((r) => Number(r.product_id ?? r.id));
}

export const addWish = (productId) => apiRequest('/wishlist/' + productId, { method: 'POST' });

export const removeWish = (productId) => apiRequest('/wishlist/' + productId, { method: 'DELETE' });

// ---------- Orders ----------
// Frontend district names that are spelled differently in the database
const DISTRICT_ALIAS = {
  'Doun Penh': 'Daun Penh',
  'Prampir Meakkakra': '7 Makara',
  'Pou Senchey': 'Por Senchey',
};
const DISTRICT_BACK = Object.fromEntries(Object.entries(DISTRICT_ALIAS).map(([a, b]) => [b, a]));

let districtCache = null;
async function districtIdOf(name) {
  if (!districtCache) districtCache = await apiRequest('/store/districts');
  const want = String(DISTRICT_ALIAS[name] || name).toLowerCase();
  const hit = districtCache.find((d) => String(d.name_en).toLowerCase() === want);
  if (!hit) throw new Error('We do not deliver to ' + name + ' yet.');
  return hit.id;
}

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const stampOf = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
  ' · ' +
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// Turns an order from the API into the shape the screens already use
export function toOrder(o, mine) {
  const history = (o.logs || [])
    .filter((l) => l.log_type === 'ORDER')
    .map((l) => ({ st: l.to_value, at: stampOf(l.created_at) }));
  return {
    id: o.order_no,
    api: true,
    mine: !!mine,
    customer: o.recipient_name || o.customer_name || '',
    email: o.customer_email || '',
    phone: o.phone || '',
    date: shortDate(o.created_at),
    lines: (o.items || []).map((it) => ({
      sku: it.sku,
      pid: it.product_id,
      size: it.size,
      color: it.color,
      qty: it.quantity,
      price: it.unit_price,
      name: it.product_name,
    })),
    fulfil: 'delivery',
    note: o.address_note || '',
    pay: 'cod',
    paid: o.payment_status === 'PAID',
    dreq: true,
    status: o.status,
    tracking: '',
    reservedUntil: null,
    ship: o.shipping_fee,
    subtotal: o.subtotal,
    total: o.total,
    history: history.length ? history : [{ st: o.status, at: stampOf(o.created_at) }],
    dest: 'pp',
    province: 'Phnom Penh',
    district: DISTRICT_BACK[o.district_name_en] || o.district_name_en,
    pin: o.latitude != null ? o.latitude.toFixed(5) + ', ' + o.longitude.toFixed(5) : '',
    mapUrl: o.map_url || '',
    locSrc: '',
    address: [o.street_detail, o.sangkat].filter(Boolean).join(', '),
    delivererId: o.deliverer_id || null,
    delivererName: o.deliverer_name || '',
    attempts: o.delivery_attempts || 0,
  };
}

// COD order. items: [{ sku, quantity }], where: { name, phone, district, lat, lng, note }
export async function placeOrderRequest(items, where, idempotencyKey) {
  const district_id = await districtIdOf(where.district);
  const note = (where.note || '').trim();
  const saved = await apiRequest('/orders', {
    method: 'POST',
    body: {
      idempotency_key: idempotencyKey,
      payment_method: 'COD',
      items,
      address: {
        recipient_name: where.name,
        phone: where.phone,
        district_id,
        // The checkout only asks for a map pin and a note, so the note is used as the street detail
        sangkat: where.district,
        street_detail: note || 'See map pin',
        note: note || null,
        latitude: where.lat,
        longitude: where.lng,
      },
    },
  });
  return toOrder(saved, true);
}

// Shop settings + delivery fee of each district (keys use the frontend district names)
export async function loadStoreInfo() {
  const [settings, districts] = await Promise.all([apiRequest('/store/settings'), apiRequest('/store/districts')]);
  districtCache = districts;
  const distFees = {};
  districts.forEach((d) => {
    distFees[DISTRICT_BACK[d.name_en] || d.name_en] = Number(d.delivery_fee_usd);
  });
  return { freeThr: Number(settings.free_shipping_min_usd), khrRate: Number(settings.usd_to_khr_rate), distFees };
}

export async function loadMyOrders() {
  const rows = await apiRequest('/orders');
  return rows.map((o) => toOrder(o, true));
}

export async function cancelMyOrder(orderNo) {
  return toOrder(await apiRequest('/orders/' + orderNo + '/cancel', { method: 'POST' }), true);
}

// ---------- Admin: orders and deliverers ----------
export async function loadAdminOrders() {
  const rows = await apiRequest('/admin/orders?limit=200');
  return rows.map((o) => toOrder(o, false));
}

export async function adminSetStatus(orderNo, status) {
  const res = await apiRequest('/admin/orders/' + orderNo + '/status', { method: 'PUT', body: { status } });
  return { order: toOrder(res.order, false), message: res.delivery_message || '' };
}

export async function adminAssignDeliverer(orderNo, delivererId) {
  const o = await apiRequest('/admin/orders/' + orderNo + '/deliverer', {
    method: 'PUT',
    body: { deliverer_id: delivererId },
  });
  return toOrder(o, false);
}

export async function adminDeliveryFailed(orderNo) {
  return toOrder(await apiRequest('/admin/orders/' + orderNo + '/delivery-failed', { method: 'POST' }), false);
}

export const loadDeliverers = () => apiRequest('/admin/deliverers');

export const createDeliverer = (full_name, phone) =>
  apiRequest('/admin/deliverers', { method: 'POST', body: { full_name, phone } });
