// Small URL router for the app. The app keeps its "page" in the store state;
// this file keeps the browser address bar in step with that state, so that
// every screen has its own link and Back / Forward / reload work.
//
//   /                 shop (home)
//   /account          customer: my orders / account
//   /profile          customer: profile
//   /profile/edit     customer: edit profile
//   /admin            admin dashboard (overview)
//   /admin/<tab>      admin dashboard tab, e.g. /admin/orders

export const ADMIN_TABS = [
  'overview',
  'orders',
  'deliverers',
  'reports',
  'products',
  'cats',
  'site',
  'reels',
  'storefront',
  'users',
  'settings',
  'appearance',
];

const CUSTOMER_PAGES = { account: '/account', profile: '/profile', editprofile: '/profile/edit' };

export function pathFromState(s) {
  if (s.role === 'admin') return s.tab && s.tab !== 'overview' ? '/admin/' + s.tab : '/admin';
  if (s.role === 'customer' && CUSTOMER_PAGES[s.page]) return CUSTOMER_PAGES[s.page];
  return '/';
}

export function parsePath(pathname) {
  const parts = (pathname || '/').replace(/\/+$/, '').split('/').filter(Boolean);
  if (parts[0] === 'admin') {
    const tab = ADMIN_TABS.indexOf(parts[1]) >= 0 ? parts[1] : 'overview';
    return { admin: true, tab };
  }
  if (parts[0] === 'account') return { page: 'account' };
  if (parts[0] === 'profile') return { page: parts[1] === 'edit' ? 'editprofile' : 'profile' };
  return { page: 'shop' };
}
