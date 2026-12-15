export const THEME_KEY = 'tlc-theme';

export const TEMPLATE_KEY = 'tlc-tpl';

export const SITE_KEY = 'tlc-site';

export const CONTENT_KEY = 'tlc-content';

export function isValidCambodianPhone(phone) {
  return /^(\+?855|0)\d{8,9}$/.test((phone || '').replace(/[\s\-.()]/g, ''));
}

export function firstName(fullName) {
  const name = String(fullName || '').trim();
  return name ? name.split(/\s+/).pop() : '';
}
