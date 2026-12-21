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

// ── Avatar colour ──────────────────────────────────────────────────
// The customer picks the colour of their initial badge. It is a local
// preference, kept the same way as the theme, so it survives a reload
// even though the demo profile itself lives in app state.
export const AVATAR_KEY = 'tlc-avatar';

export const AVATAR_COLORS = ['rose', 'plum', 'gold', 'sage', 'ocean', 'slate'];

export const DEFAULT_AVATAR = 'rose';

export function avatarColor(key) {
  return AVATAR_COLORS.indexOf(key) >= 0 ? key : DEFAULT_AVATAR;
}

export function avatarClass(key) {
  return 'av-' + avatarColor(key);
}
