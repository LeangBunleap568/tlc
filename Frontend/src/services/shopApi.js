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
    // Each size/colour can have its own price and sale price in the database.
    // price = what the customer pays (the backend charges the same), base/sale = as stored.
    price: v.sale_price ?? v.price ?? p.price,
    base: v.price ?? null,
    sale: v.sale_price ?? null,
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
    // The admin form has one price. If the admin did not change it, every variant keeps
    // its own price and sale price; if they did, all variants get the new price.
    variants: base.variants.map((v) => {
      const keep = base.origPrice !== undefined && base.price === base.origPrice && v.base != null;
      const out = { sku: v.sku, size: v.size, color: v.color, stock: v.stock };
      // Lets the server keep stock sold while the form was open (see productModel.saveVariants)
      if (typeof v.stockWas === 'number') out.stock_was = v.stockWas;
      return keep ? { ...out, price: v.base, sale_price: v.sale } : { ...out, price: base.price };
    }),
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

// ---------- Style Reels ----------
// The backend does not store the decorative placeholder (the drawing shown behind a
// reel that has no cover yet). Those five values stay in the frontend and repeat
// down the list, so a row of reels still looks varied.
const REEL_LOOKS = [
  { bg: 'bg1', w: 120, l: -10, t: 26.8, f: -1 },
  { bg: 'bg3', w: 170, l: -63.9, t: 18.6, f: 1 },
  { bg: 'bg2', w: 200, l: -70, t: -74, f: -1 },
  { bg: 'bg4', w: 100, l: 0, t: 51.8, f: 1 },
  { bg: 'bg5', w: 150, l: -2, t: 16, f: -1 },
];

const toReel = (r, i) => ({
  id: r.id,
  pid: r.pid,
  name: r.name || '',
  nameKm: r.name_km || '',
  en: r.caption_en || '',
  km: r.caption_km || '',
  video: r.video || '',
  cover: r.cover || '',
  dur: r.dur || 15,
  order: r.order || 0,
  visible: r.visible !== false,
  ...REEL_LOOKS[i % REEL_LOOKS.length],
});

export async function loadReels() {
  const rows = await apiRequest('/reels');
  return rows.map(toReel);
}

// Admins also get the hidden reels
export async function loadAdminReels() {
  const rows = await apiRequest('/admin/reels');
  return rows.map(toReel);
}

// A video picked or trimmed on this computer (blob: or data: link) is sent to the
// server first, then the reel keeps the server link (/api/uploads/reels/...)
const isLocalVideo = (url) => /^(data:video\/|blob:)/.test(url);

async function uploadLocalVideo(url) {
  if (!url || !isLocalVideo(url)) return url;

  const blob = await (await fetch(url)).blob();
  const form = new FormData();
  form.append('video', blob, 'reel.' + (blob.type.indexOf('webm') >= 0 ? 'webm' : 'mp4'));
  const saved = await apiUpload('/admin/uploads/video', form);
  return saved.url;
}

// id = null creates a new reel, otherwise the reel with that id is updated.
// Returns the whole admin list, so the decorative looks stay in step with the order.
export async function saveReel(id, reel) {
  const [video, covers] = await Promise.all([
    uploadLocalVideo(reel.video),
    uploadLocalImages(reel.cover ? [reel.cover] : []),
  ]);

  const body = {
    pid: reel.pid,
    name: reel.name,
    name_km: reel.nameKm || '',
    caption_en: reel.en || '',
    caption_km: reel.km || '',
    video: video || '',
    cover: covers[0] || '',
    dur: reel.dur,
    visible: reel.visible !== false,
  };

  if (id) await apiRequest('/admin/reels/' + id, { method: 'PUT', body });
  else await apiRequest('/admin/reels', { method: 'POST', body });

  return loadAdminReels();
}

export const updateReel = (id, patch) => apiRequest('/admin/reels/' + id, { method: 'PUT', body: patch });

export const deleteReel = (id) => apiRequest('/admin/reels/' + id, { method: 'DELETE' });

// ids in the new order; the backend turns that into sort_order 1, 2, 3, ...
export async function saveReelOrder(ids) {
  const rows = await apiRequest('/admin/reels/order', { method: 'PUT', body: { ids } });
  return rows.map(toReel);
}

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

export const loadProfile = () => apiRequest('/profile');

// A t.me link (valid 15 minutes) that connects this account to the shop bot
export const profileTelegramLink = () => apiRequest('/profile/telegram', { method: 'POST' });

export const unlinkProfileTelegram = () => apiRequest('/profile/telegram', { method: 'DELETE' });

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
    pay: o.payment_method === 'KHQR' ? 'khqr' : o.payment_method === 'ABA_PAYWAY' ? 'aba' : 'cod',
    paid: o.payment_status === 'PAID',
    payStatus: o.payment_status || '',
    dreq: true,
    status: o.status,
    tracking: '',
    // KHQR: the order waits for the money until this time (ms), then the server cancels it
    reservedUntil: o.status === 'PENDING_PAYMENT' && o.payment_expires_at ? Date.parse(o.payment_expires_at) : null,
    ship: o.shipping_fee,
    subtotal: o.subtotal,
    total: o.total,
    history: history.length ? history : [{ st: o.status, at: stampOf(o.created_at) }],
    dest: 'pp',
    province: o.district_province || 'Phnom Penh',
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

// New order. items: [{ sku, quantity }], where: { name, phone, district, sangkat, street, lat, lng, note }
// method: 'COD' or 'KHQR' (KHQR orders come back as PENDING_PAYMENT with a QR to pay)
export async function placeOrderRequest(items, where, idempotencyKey, method = 'COD') {
  const district_id = await districtIdOf(where.district);
  const note = (where.note || '').trim();
  const saved = await apiRequest('/orders', {
    method: 'POST',
    body: {
      idempotency_key: idempotencyKey,
      payment_method: method,
      items,
      address: {
        recipient_name: where.name,
        phone: where.phone,
        district_id,
        // Typed by the customer at checkout (required there), so the rider gets a real address
        sangkat: (where.sangkat || '').trim(),
        street_detail: (where.street || '').trim(),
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
  // Only cash on delivery and KHQR are offered (ABA PayWay is not built yet)
  const methods = String(settings.pay_methods || 'cod,khqr').split(',');
  // KHQR is offered only when the server's Bakong settings are complete (khqr_ready)
  const khqrOn = methods.includes('khqr') && settings.khqr_ready !== false;
  return {
    freeThr: Number(settings.free_shipping_min_usd),
    khrRate: Number(settings.usd_to_khr_rate),
    distFees,
    // Admin Settings page: every district with its id, so its fee can be saved
    distList: districts.map((d) => ({
      id: d.id,
      key: DISTRICT_BACK[d.name_en] || d.name_en,
      en: d.name_en,
      km: d.name_km,
      prov: d.province,
      fee: Number(d.delivery_fee_usd),
    })),
    rates: [
      { en: 'Phnom Penh', km: 'ភ្នំពេញ', fee: Number(settings.pp_fee_usd ?? 1.5) },
    ],
    payTimeout: Number(settings.pay_timeout_min ?? 15),
    payOn: { cod: true, khqr: khqrOn, aba: false },
    khqrMode: settings.khqr_mode || '',
    social: toSocial(settings),
    contact: {
      telegram: settings.telegram_url || '',
      messenger: settings.messenger_url || '',
      phone: settings.phone || '',
    },
  };
}

// Social media links: key in the app -> column in the settings table
export const SOCIAL_KEYS = ['instagram', 'facebook', 'tiktok', 'telegram', 'youtube', 'x'];
const toSocial = (settings) =>
  Object.fromEntries(SOCIAL_KEYS.map((k) => [k, settings[k + '_url'] || '']));

// Admin: save shop settings (only the fields sent change)
export const saveShopSettings = (body) => apiRequest('/admin/settings', { method: 'PUT', body });

// Admin: change one district's delivery fee
export const saveDistrictFee = (id, fee) =>
  apiRequest('/admin/districts/' + id, { method: 'PUT', body: { delivery_fee_usd: fee } }).then((d) => {
    districtCache = null; // checkout reads the new fee next time
    return d;
  });

// Admin: save the social links ('' hides that icon)
export async function saveSocialLinks(links) {
  const body = Object.fromEntries(SOCIAL_KEYS.map((k) => [k + '_url', (links[k] || '').trim()]));
  return toSocial(await apiRequest('/admin/settings', { method: 'PUT', body }));
}

export async function loadMyOrders() {
  const rows = await apiRequest('/orders');
  return rows.map((o) => toOrder(o, true));
}

// ---------- KHQR payment of one order ----------
// { order_status, payment_status, qr_image, seconds_left, can_check, check_again_in, can_new_qr, can_simulate, message }
export const loadPayment = (orderNo) => apiRequest('/orders/' + orderNo + '/payment');
// "I have paid": the server asks Bakong now (at most once every 20 seconds)
export const checkPayment = (orderNo) => apiRequest('/orders/' + orderNo + '/payment/check', { method: 'POST' });
// A new QR after a payment that did not match the order
export const newPaymentQr = (orderNo) => apiRequest('/orders/' + orderNo + '/payment/new-qr', { method: 'POST' });
// Development only (BAKONG_MODE=mock): result = 'paid' | 'wrong_amount' | 'expire'
export const simulatePayment = (orderNo, result) =>
  apiRequest('/orders/' + orderNo + '/payment/simulate', { method: 'POST', body: { result } });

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

// A one-time link (15 min) the deliverer opens to connect the shop bot: { url }
export const delivererTelegramLink = (id) => apiRequest('/admin/deliverers/' + id + '/telegram', { method: 'POST' });
export const unlinkDelivererTelegram = (id) => apiRequest('/admin/deliverers/' + id + '/telegram', { method: 'DELETE' });
// body: { full_name?, phone?, is_active? }
export const updateDeliverer = (id, body) => apiRequest('/admin/deliverers/' + id, { method: 'PUT', body });
export const deleteDeliverer = (id) => apiRequest('/admin/deliverers/' + id, { method: 'DELETE' });

// Admin: every user in the database, in the shape the Users page uses
export async function loadAdminUsers() {
  const list = await apiRequest('/admin/users');
  return list.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: '',
    role: u.role === 'ADMIN' ? 'admin' : 'customer',
    status: 'active',
    joined: u.created_at
      ? new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : '',
  }));
}

export const deleteUser = (id) => apiRequest('/admin/users/' + id, { method: 'DELETE' });

export const createDeliverer = (full_name, phone) =>
  apiRequest('/admin/deliverers', { method: 'POST', body: { full_name, phone } });

// ---------- Banners and policy pages (contents table) ----------
// The shop keeps them in the shape it already used for its built-in pages and banners.
// dbId = the row id in the database (every page/banner from the API has one).
const toPage = (c) => ({
  id: c.id,
  dbId: c.id,
  key: c.slug || null,
  ten: c.title_en || '',
  tkm: c.title_km || '',
  ben: c.body_en || '',
  bkm: c.body_km || '',
  visible: c.is_active !== false,
});
const toBanner = (c) => ({
  id: c.id,
  dbId: c.id,
  en: c.title_en || '',
  km: c.title_km || '',
  active: c.is_active !== false,
});
const splitContents = (list) => ({
  pages: list.filter((c) => c.type === 'POLICY').map(toPage),
  banners: list.filter((c) => c.type === 'BANNER').map(toBanner),
});

// Shop: active pages and banners only
export const loadContents = async () => splitContents(await apiRequest('/store/contents'));

// Admin: hidden ones too
export const loadAdminContents = async () => splitContents(await apiRequest('/admin/contents'));

// Create (no dbId yet) or update one policy page. sort = its place in the list (1, 2, …)
export async function savePageContent(page, sort) {
  const body = {
    title_en: page.ten,
    title_km: page.tkm,
    body_en: page.ben,
    body_km: page.bkm,
    is_active: page.visible !== false,
  };
  if (sort !== undefined) body.sort_order = sort;
  const saved = page.dbId
    ? await apiRequest('/admin/contents/' + page.dbId, { method: 'PUT', body })
    : await apiRequest('/admin/contents', { method: 'POST', body: { ...body, type: 'POLICY', slug: page.key || null } });
  return toPage(saved);
}

export async function saveBannerContent(banner) {
  const body = { title_en: banner.en, title_km: banner.km, is_active: !!banner.active };
  const saved = banner.dbId
    ? await apiRequest('/admin/contents/' + banner.dbId, { method: 'PUT', body })
    : await apiRequest('/admin/contents', { method: 'POST', body: { ...body, type: 'BANNER' } });
  return toBanner(saved);
}

export const deleteContentItem = (dbId) => apiRequest('/admin/contents/' + dbId, { method: 'DELETE' });
