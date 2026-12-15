// Shared pieces for showing form errors under the field, in red.
//
// A slice keeps its errors as { fieldName: 'translationKey' } and turns each one
// into a small view model with fieldVm(). Components stay dumb: they spread the
// view model onto the input and render <FieldError>.

// Checks used by every form, so one rule is never spelled two different ways
export const okEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || '').trim());

export const okPhone = (v) => /^(\+?855|0)\d{8,9}$/.test(String(v || '').replace(/[\s\-.()]/g, ''));

export const okUrl = (v) => /^https:\/\/\S+$/i.test(String(v || '').trim());

export const filled = (v) => String(v == null ? '' : v).trim().length > 0;

// One field, ready to spread onto an <input>/<select>/<textarea>
export function fieldVm(id, msg) {
  const bad = !!msg;
  return {
    id,
    errId: id + '-err',
    msg: msg || '',
    bad,
    invalid: bad ? 'true' : undefined,
    describedBy: bad ? id + '-err' : undefined,
    cls: bad ? 'input bad' : 'input',
  };
}

// Builds { field: fieldVm } for a whole form.
// ids:  { field: 'dom-id' }          errs: { field: 'translationKey' }
// text: (key) => 'message in the current language'
export function fieldsVm(ids, errs, text) {
  const out = {};
  Object.keys(ids).forEach((k) => {
    const key = errs && errs[k];
    out[k] = fieldVm(ids[k], key ? text(key) : '');
  });
  return out;
}

// Drops one field's error, used while the user types or fixes the value
export function clearField(errs, field) {
  if (!errs || !errs[field]) return errs || {};
  const next = Object.assign({}, errs);
  delete next[field];
  return next;
}

// Moves the cursor to the first field that is wrong, in the order the form shows
// them. Runs after the render that paints the errors.
export function focusFirst(ids, errs, order) {
  if (!errs) return;
  const list = order || Object.keys(ids);
  const field = list.find((k) => errs[k]);
  if (!field || !ids[field]) return;
  setTimeout(() => {
    try {
      const el = document.getElementById(ids[field]);
      if (!el) return;
      if (el.focus) el.focus({ preventScroll: true });
      if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) {}
  }, 30);
}

// Backend 400 answers are plain sentences ({ message: 'email is required' }).
// This reads the field name out of the sentence so the message lands under the
// right input instead of only in a toast. Unknown messages return ''.
const API_FIELD_WORDS = [
  ['email', 'email'],
  ['អ៊ីមែល', 'email'],
  ['password', 'pw'],
  ['ពាក្យសម្ងាត់', 'pw'],
  ['code', 'otp'],
  ['full_name', 'name'],
  ['recipient_name', 'name'],
  ['name', 'name'],
  ['phone2', 'phone2'],
  ['phone', 'phone'],
  ['telegram_url', 'telegram_url'],
  ['messenger_url', 'messenger_url'],
  ['facebook_url', 'facebook_url'],
  ['instagram_url', 'instagram_url'],
  ['tiktok_url', 'tiktok_url'],
  ['stock', 'stock'],
  ['price', 'price'],
  ['sku', 'sku'],
  ['street_detail', 'street'],
  ['sangkat', 'sangkat'],
  ['district_id', 'district'],
  ['district', 'district'],
  ['free_shipping_min_usd', 'freeThr'],
  ['usd_to_khr_rate', 'khrRate'],
  ['low_stock_threshold', 'lowStock'],
  ['delivery_fee_usd', 'fee'],
  ['role', 'role'],
  ['status', 'status'],
  ['image_url', 'image_url'],
  ['title_en', 'title_en'],
  ['caption', 'caption'],
];

export function apiField(message, allowed) {
  const t = String(message || '').toLowerCase();
  if (!t) return '';
  const hit = API_FIELD_WORDS.find(([word]) => t.indexOf(word) >= 0);
  if (!hit) return '';
  if (allowed && allowed.indexOf(hit[1]) < 0) return '';
  return hit[1];
}

// Turns an API error into { errs, rest }: errs goes under a field when the
// message names one, rest is left for the toast / form-wide error line.
export function apiErrors(err, allowed) {
  const message = (err && err.message) || '';
  if (err && err.status === 400) {
    const field = apiField(message, allowed);
    if (field) return { errs: { [field]: message }, rest: '' };
  }
  return { errs: {}, rest: message };
}
