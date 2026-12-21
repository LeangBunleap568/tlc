import { createContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  COLORS,
  COLOR_NAMES,
  SIZES,
  REELS,
  SHAPES,
  SIZE_GUIDE,
  categories,
  buildProducts,
} from '../data/products';

import { DISTRICTS, profile, addresses, users } from '../data/users';
import { reviews } from '../data/reviews';
import { translations } from '../data/translations';
import { storage, getToken, clearToken } from '../services/apiClient';
import {
  API_ON,
  loadCatalog,
  loadStoreInfo,
  loadContents,
  loadAdminContents,
  meRequest,
  loadWishlist,
  loadMyOrders,
  loadAdminOrders,
  loadDeliverers,
  loadReels,
  loadAdminReels,
  loadAdminUsers,
  loadPayment,
  checkPayment,
  newPaymentQr,
  simulatePayment,
} from '../services/shopApi';
import {
  STAGES,
  ALL_STATUSES,
  NEXT_STATUS,
  NEXT_ACTION_TEXT,
  TODAY,
  seedOrders,
  findVar,
  stockOf,
  restock,
  stamp,
  setStatus,
  qrPath,
} from '../services/orderService';

import {
  THEME_KEY,
  TEMPLATE_KEY,
  SITE_KEY,
  CONTENT_KEY,
  AVATAR_KEY,
  AVATAR_COLORS,
} from '../services/userService';
import {
  pickFiles,
  loadImg,
  urlImg,
  vidMeta,
  cropVideo,
  cropImg,
  fileToImg,
} from '../services/mediaService';

import { HERO_HI, HERO_BACK, HERO_COPY } from '../data/heroCopy';
import { pathFromState, parsePath } from './router';

export const LANG_KEY = 'tlc-lang';
import { uiVals } from './slices/uiVals';
import { shopVals } from './slices/shopVals';
import { cartVals } from './slices/cartVals';
import { accountVals } from './slices/accountVals';
import { adminVals } from './slices/adminVals';

class AppStore {
  constructor() {
    this.listeners = new Set();
    this.version = 0;
    this.C = COLORS;
    this.COLS = COLOR_NAMES;
    this.SIZES = SIZES;
    this.STAGES = STAGES;
    this.DISTRICTS = DISTRICTS;
    this.ALLST = ALL_STATUSES;
    this.NEXT = NEXT_STATUS;
    this.NEXTTXT = NEXT_ACTION_TEXT;
    this.TODAY = TODAY;
    this.REELS = REELS;
    this.SH = SHAPES;
    this.SG = SIZE_GUIDE;
    // Demo data is only for development or when no backend is set (VITE_API_BASE_URL empty).
    // The production build starts empty and shows the real shop once the API answers.
    const useDemo = !(API_ON && import.meta.env.PROD);
    const products = useDemo ? buildProducts() : [];
    const orders = useDemo ? seedOrders(products) : [];
    this.state = {
      role: 'guest',
      lang: 'en',
      cur: 'USD',
      theme: 'light',
      page: 'shop',
      acctTab: 'orders',
      cat: 'All',
      sort: 'featured',
      size: '',
      q: '',
      searchOpen: false,
      cats: categories,
      reels: (useDemo ? REELS : []).map((r) =>
        Object.assign(
          {
            nameKm: '',
            video: '',
            cover: '',
            visible: true,
          },
          r
        )
      ),
      nextReel: 7,
      rf: null,
      site: {
        en: {},
        km: {},
      },
      nextCat: 4,
      products,
      orders,
      reviews,
      banners: [],
      // Built-in policy texts: used in demo mode, or when a page has no text (live pages come from the database)
      policies: {
        shipping: {
          en: 'We deliver only within Phnom Penh, to all 14 khans, with our own deliverers. The delivery fee for your khan is shown at checkout, and delivery is free when your order reaches the free-delivery amount.',
          km: 'យើងដឹកជញ្ជូនតែក្នុងរាជធានីភ្នំពេញប៉ុណ្ណោះ ទៅគ្រប់ខណ្ឌទាំង ១៤ ដោយអ្នកដឹករបស់ហាងផ្ទាល់។ ថ្លៃដឹកជញ្ជូនសម្រាប់ខណ្ឌរបស់អ្នកបង្ហាញនៅពេលទូទាត់ ហើយការដឹកជញ្ជូនឥតគិតថ្លៃ នៅពេលការបញ្ជាទិញរបស់អ្នកដល់ចំនួនទឹកប្រាក់ដែលបានកំណត់។',
          edited: false,
        },
        returns: {
          en: 'We exchange an item free of charge only if we sent the wrong item (wrong size or colour) or the item arrived damaged. Please contact us on Telegram, Messenger or by phone within 2 days of delivery, with your order number and a photo of the item and its tags. Keep the item unworn, with its tags and packaging. Once we confirm the problem, our deliverer brings the correct item and collects the original one, at no cost to you. We cannot accept returns or exchanges for any other reason, including a change of mind or a size you chose that does not fit. If the item is out of stock, we will contact you to agree on a solution.',
          km: 'យើងប្តូរទំនិញជូនដោយឥតគិតថ្លៃ តែក្នុងករណីដែលយើងផ្ញើទំនិញខុស (ខុសទំហំ ឬពណ៌) ឬទំនិញមកដល់ក្នុងស្ថានភាពខូចប៉ុណ្ណោះ។ សូមទាក់ទងមកយើងតាម Telegram, Messenger ឬទូរស័ព្ទ ក្នុងរយៈពេល ២ ថ្ងៃបន្ទាប់ពីទទួលបានទំនិញ ដោយភ្ជាប់លេខបញ្ជាទិញ និងរូបថតទំនិញ និងស្លាក។ សូមរក្សាទំនិញឲ្យនៅថ្មី មិនទាន់ពាក់ ហើយនៅមានស្លាក និងកញ្ចប់។ បន្ទាប់ពីយើងបញ្ជាក់បញ្ហារួច អ្នកដឹករបស់យើងនឹងយកទំនិញត្រឹមត្រូវមកជូន ហើយយកទំនិញដើមត្រឡប់វិញ ដោយអ្នកមិនចាំបាច់បង់ថ្លៃអ្វីទេ។ យើងមិនទទួលការប្តូរ ឬប្រគល់ទំនិញវិញដោយហេតុផលផ្សេងទៀតទេ រួមទាំងការប្តូរចិត្ត ឬទំហំដែលអ្នកបានជ្រើសរើសហើយមិនត្រូវ។ ប្រសិនបើទំនិញនោះអស់ពីស្តុក យើងនឹងទាក់ទងអ្នកដើម្បីរកដំណោះស្រាយជាមួយគ្នា។',
          edited: false,
        },
        privacy: {
          en: 'We only collect the details needed to process your order, such as your name, phone number, email and delivery address. We never sell your data. You can update or remove your saved details at any time from your account.',
          km: 'យើងប្រមូលតែព័ត៌មានចាំបាច់សម្រាប់ដំណើរការការបញ្ជាទិញរបស់អ្នក ដូចជាឈ្មោះ លេខទូរស័ព្ទ អ៊ីមែល និងអាសយដ្ឋានដឹកជញ្ជូន។ យើងមិនលក់ទិន្នន័យរបស់អ្នកទេ។ អ្នកអាចកែប្រែ ឬលុបព័ត៌មានដែលបានរក្សាទុកបានគ្រប់ពេលពីគណនីរបស់អ្នក។',
          edited: false,
        },
      },
      rates: [
        {
          en: 'Phnom Penh',
          km: 'ភ្នំពេញ',
          fee: 1.5,
        },
      ],
      freeThr: 50,
      // Social links (admin sets them in Settings). Empty = icon hidden.
      social: { instagram: '', facebook: '', tiktok: '', telegram: '', youtube: '', x: '' },
      socDraft: null,
      contact: { telegram: '', messenger: '', phone: '' },
      distList: [],
      khrRate: 4100,
      payTimeout: 15,
      // Demo mode follows the shop rules: cash on delivery + KHQR, no ABA PayWay
      payOn: {
        cod: true,
        khqr: true,
        aba: false,
      },
      prof: profile,
      addrs: addresses,
      newAddr: {
        label: '',
        line: '',
        link: '',
      },
      addrErr: '',
      nextAddr: 3,
      wish: [1, 6],
      guestCart: [],
      custCart: [
        {
          sku: 'TLC-BLS-M-IVO',
          qty: 1,
        },
      ],
      notes: [
        {
          id: 1,
          k: 'status',
          oid: '#1048',
          st: 'SHIPPED',
          read: false,
          at: 'Dec 7',
        },
        {
          id: 2,
          k: 'status',
          oid: '#1046',
          st: 'DELIVERED',
          read: true,
          at: 'Dec 5',
        },
      ],
      nextNote: 3,
      notesOpen: false,
      navSetOpen: false,
      auth: null,
      rv: null,
      policyKey: '',
      cartOpen: false,
      step: 'cart',
      payOrderId: '',
      payInfo: null,
      payBusy: false,
      placed: '',
      now: Date.now(),
      co: {
        lat: null,
        lng: null,
        src: '',
        link: '',
        note: '',
        sangkat: '',
        street: '',
        geo: '',
        pay: 'khqr',
        dest: 'pp',
        prov: '',
        branch: '',
      },
      coErr: '',
      ep: null,
      epBack: 'account',
      pid: null,
      selSize: '',
      selColor: '',
      qty: 1,
      sizeErr: false,
      gv: 0,
      sgOpen: false,
      tab: 'overview',
      aq: '',
      ofilter: 'All',
      form: null,
      nextPid: 9,
      nextOrd: 1053,
      ao: null,
      nextRev: 7,
      nextBanner: 3,
      menuOpen: false,
      asideOpen: false,
      reel: null,
      boot: true,
      recent: [],
      cardCol: {},
      tplL: 'crisp',
      tplD: 'obsidian',
      uq: '',
      uView: null,
      users,
      nextUserId: 9,
      slides: [
        {
          id: 1,
          key: 1,
          img: '/api/uploads/products/polka-dot-tie-neck-halter-top.jpg',
          en: '',
          km: '',
          frame: 'arch',
          bg: 'bg1',
          pose: 1,
          visible: true,
        },
        {
          id: 2,
          key: 2,
          img: '/api/uploads/products/mint-crossover-off-shoulder-knit-top.jpg',
          en: '',
          km: '',
          frame: 'circ',
          bg: 'bg2',
          pose: 2,
          visible: true,
        },
        {
          id: 3,
          key: 3,
          img: '/api/uploads/products/polka-dot-satin-halter-mini-dress.jpg',
          en: '',
          km: '',
          frame: 'rnd',
          bg: 'bg3',
          pose: 3,
          visible: true,
        },
        {
          id: 4,
          key: 4,
          img: '/api/uploads/products/black-lace-trim-corset-cami.jpg',
          en: '',
          km: '',
          frame: 'arch',
          bg: 'bg4',
          pose: 4,
          visible: true,
        },
        {
          id: 5,
          key: 5,
          img: '/api/uploads/products/pink-puff-sleeve-milkmaid-top.jpg',
          en: '',
          km: '',
          frame: 'circ',
          bg: 'bg5',
          pose: 5,
          visible: true,
        },
      ],
      nextSlideId: 6,
      ways: [
        {
          id: 1,
          key: 'reels',
          target: 'reels',
          icon: 'play',
          en: '',
          km: '',
          sen: '',
          skm: '',
          visible: true,
        },
        {
          id: 2,
          key: 'shop',
          target: 'shop',
          icon: 'shirt',
          en: '',
          km: '',
          sen: '',
          skm: '',
          visible: true,
        },
        {
          id: 3,
          key: 'info',
          target: 'info',
          icon: 'truck',
          en: '',
          km: '',
          sen: '',
          skm: '',
          visible: true,
        },
        {
          id: 4,
          key: 'top',
          target: 'top',
          icon: 'up',
          en: '',
          km: '',
          sen: '',
          skm: '',
          visible: true,
        },
      ],
      nextWayId: 5,
      pages: [
        {
          id: 1,
          key: 'shipping',
          ten: '',
          tkm: '',
          ben: '',
          bkm: '',
          visible: true,
        },
        {
          id: 2,
          key: 'returns',
          ten: '',
          tkm: '',
          ben: '',
          bkm: '',
          visible: true,
        },
        {
          id: 3,
          key: 'privacy',
          ten: '',
          tkm: '',
          ben: '',
          bkm: '',
          visible: true,
        },
        {
          id: 4,
          key: 'store',
          ten: '',
          tkm: '',
          ben: '',
          bkm: '',
          visible: true,
        },
      ],
      nextPageId: 5,
      ed: null,
      slide: 0,
      prevSlide: -1,
      slideDir: 'next',
      ty: [0, 0, 0, 0],
      tyLine: 0,
      toast: '',
      toastTone: '',
      toastAct: '',
      confirm: null,
    };
  }

  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getVersion = () => this.version;
  setState(update) {
    const patch = typeof update === 'function' ? update(this.state) : update;
    if (!patch) return;
    this.state = Object.assign({}, this.state, patch);
    this.version += 1;
    this.listeners.forEach((fn) => fn());
  }

  setupZoom() {
    try {
      if (
        typeof document === 'undefined' ||
        !window.matchMedia ||
        !window.matchMedia('(hover:hover) and (pointer:fine)').matches
      )
        return;
      this._zm = (e) => {
        const t = e.target && e.target.closest ? e.target.closest('.pimg,.pmstage') : null;
        if (!t) return;
        const r = t.getBoundingClientRect();
        t.style.setProperty(
          '--zx',
          Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)).toFixed(1) + '%'
        );

        t.style.setProperty(
          '--zy',
          Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)).toFixed(1) + '%'
        );
      };

      document.addEventListener('pointermove', this._zm, {
        passive: true,
      });
    } catch (e) {}
  }

  setupReveal() {
    try {
      if (typeof IntersectionObserver === 'undefined' || typeof document === 'undefined') return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const host = document.querySelector('.tlc') || document.body;
      // Two-way scroll reveal (design "F · Gather to centre"):
      //  • comes into view  → data-rvi: slides in from its side (left / right / below) and un-blurs
      //  • leaves the view  → data-rvo: spreads back out to its side and blurs
      //  • scroll back      → it gathers in again
      // data-rvside = l | c | r, from where the element sits across the screen.
      // rootMargin pulls the edges in by 12%, so the blur happens while you can still see it.
      this._rvIO = new IntersectionObserver(
        (ents) => {
          let n = 0;
          ents
            .slice()
            .sort(
              (a, b) =>
                a.boundingClientRect.top - b.boundingClientRect.top ||
                a.boundingClientRect.left - b.boundingClientRect.left
            )
            .forEach((e) => {
              const el = e.target;
              const r = e.boundingClientRect;
              const mid = (r.left + r.width / 2) / (window.innerWidth || 1);
              const side = r.width > window.innerWidth * 0.6 ? 'c' : mid < 0.38 ? 'l' : mid > 0.62 ? 'r' : 'c';
              el.setAttribute('data-rvside', side);
              if (e.isIntersecting) {
                el.style.setProperty('--rvd', Math.min(n++, 6) * 70 + 'ms');
                el.removeAttribute('data-rvo');
                el.setAttribute('data-rvi', '1');
              } else if (el.hasAttribute('data-rvi')) {
                el.removeAttribute('data-rvi');
                el.setAttribute('data-rvo', '1');
              }
            });
        },
        {
          threshold: 0,
          rootMargin: '-12% 0px -12% 0px',
        }
      );

      const scan = () => {
        host.querySelectorAll('[data-rv]:not([data-rvs])').forEach((el) => {
          el.setAttribute('data-rvs', '1');
          el.setAttribute('data-rvh', '1');
          this._rvIO.observe(el);
        });
      };

      scan();
      this._rvMO = new MutationObserver(() => {
        if (this._rvRaf) return;
        this._rvRaf = requestAnimationFrame(() => {
          this._rvRaf = 0;
          scan();
        });
      });

      this._rvMO.observe(host, {
        childList: true,
        subtree: true,
      });
    } catch (e) {}
  }

  loadFromApi() {
    if (!API_ON) return;
    loadCatalog()
      .then(({ cats, products }) => {
        this.apiOn = true;
        // With the real backend, the demo orders and wishlist are not shown
        this.setState((st) => ({
          cats,
          products,
          orders: [],
          wish: [],
          // No demo reviews in the live shop (reviews are out of scope for the MVP)
          reviews: [],
          nextPid: Math.max(st.nextPid, ...products.map((p) => p.id + 1)),
        }));
        loadStoreInfo()
          .then((info) => this.setState(info))
          .catch(() => {});
        // Banners and policy pages come from the database (admins edit them in the dashboard)
        loadContents()
          .then(({ pages, banners }) => this.setState({ pages, banners }))
          .catch(() => {});
        // Style Reels come from the database too. If this fails the demo reels stay.
        loadReels()
          .then((reels) => this.setState({ reels }))
          .catch(() => {});
        return this.restoreSession();
      })
      .catch((err) => {
        console.warn('[API] Backend not reachable, showing demo data: ' + err.message);
        this.flash(
          import.meta.env.PROD
            ? 'The shop cannot be reached right now. Please try again in a moment.'
            : 'Backend is offline. Showing demo data.',
          'warn',
          '',
          5000
        );
      });
  }

  // After a page reload: if a login token is saved, ask the backend who it belongs to
  async restoreSession() {
    if (!getToken()) return;
    try {
      const user = await meRequest();
      if (user.role === 'ADMIN') {
        // An admin can also shop: open the dashboard only when the link is /admin
        const inAdmin = /^\/admin(\/|$)/.test(window.location.pathname);
        this.setState({ role: inAdmin ? 'admin' : 'customer', adminAuthed: true, adminName: user.name });
        await this.loadUserData(user, !inAdmin);
      } else {
        this.setState({ role: 'customer' });
        await this.loadUserData(user);
      }
    } catch (e) {
      // The token expired or is not valid any more
      clearToken();
    }
    this.finishPendingRoute();
  }

  // Loads the signed-in user's own data from the backend.
  // asShopper: an admin who is using the shop as a customer gets the customer data.
  async loadUserData(user, asShopper = false) {
    this.me = user;
    if (!this.apiOn) return;
    try {
      if (user.role === 'ADMIN' && !asShopper) {
        const [{ cats, products }, orders, deliverers, reels, users, contents] = await Promise.all([
          loadCatalog(true),
          loadAdminOrders(),
          loadDeliverers(),
          loadAdminReels(),
          loadAdminUsers(),
          // Hidden banners and pages too, so the admin can switch them back on
          loadAdminContents(),
        ]);
        this.setState({ cats, products, orders, deliverers, reels, users, pages: contents.pages, banners: contents.banners });
        return;
      }
      const [wish, orders, catalog] = await Promise.all([
        loadWishlist(),
        loadMyOrders(),
        // The admin view loaded hidden products too: show the shop's own list again
        user.role === 'ADMIN' ? loadCatalog() : null,
      ]);
      this.setState((st) => ({
        ...(catalog || {}),
        wish,
        orders,
        prof: Object.assign({}, st.prof, {
          name: user.name,
          email: user.email,
          phone: user.phone || '',
          note: '',
          loc: null,
        }),
        verified: !!user.is_verified,
      }));
    } catch (e) {
      this.flash(e.message, 'warn');
    }
  }

  // An ADMIN account can switch between the dashboard and shopping as a customer
  switchMode(mode) {
    const close = { cartOpen: false, pid: null, reel: null, notesOpen: false, navSetOpen: false, auth: null, rv: null, policyKey: '' };
    if (mode === 'admin') {
      this.setState({ ...close, role: 'admin' });
      if (this.me) this.loadUserData(this.me);
      return;
    }
    this.setState({ ...close, role: 'customer', page: 'shop' });
    if (this.me) this.loadUserData(this.me, true);
    this.startTyping();
  }

  // Sign-out with the real backend: forget the user's data on this screen
  forgetUserData() {
    if (!this.apiOn) return;
    this.setState({ orders: [], wish: [], custCart: [], deliverers: [] });
  }
  mount() {
    this._hover = false;
    try {
      const lg = storage.read(LANG_KEY);
      if (lg === 'en' || lg === 'km') this.setState({ lang: lg });
    } catch (e) {}
    try {
      const th = storage.read(THEME_KEY);
      if (th === 'dark' || th === 'light')
        this.setState({
          theme: th,
        });
    } catch (e) {}
    try {
      const av = storage.read(AVATAR_KEY);
      if (AVATAR_COLORS.indexOf(av) >= 0)
        this.setState((st) => ({
          prof: Object.assign({}, st.prof, { avatar: av }),
        }));
    } catch (e) {}
    try {
      const rt = JSON.parse(storage.read(TEMPLATE_KEY) || 'null');
      if (rt && rt.l && rt.d)
        this.setState({
          tplL: rt.l,
          tplD: rt.d,
        });
    } catch (e) {}
    try {
      // Live shop: pages and banners come from the API, and slides, shortcuts and site texts use
      // the built-in defaults, so an old copy saved in this browser must not be shown
      const rc = API_ON ? null : storage.read(CONTENT_KEY);
      if (rc) {
        const co = JSON.parse(rc);
        const pk = {};
        ['slides', 'ways', 'pages'].forEach((k) => {
          if (Array.isArray(co[k])) pk[k] = co[k];
        });

        ['nextSlideId', 'nextWayId', 'nextPageId'].forEach((k) => {
          if (typeof co[k] === 'number') pk[k] = co[k];
        });

        this.setState(pk);
      }
    } catch (e) {}
    try {
      const rs = API_ON ? null : storage.read(SITE_KEY);
      if (rs) {
        const so = JSON.parse(rs);
        if (so && typeof so === 'object')
          this.setState({
            site: {
              en: so.en || {},
              km: so.km || {},
            },
          });
      }
    } catch (e) {}
    // Reels used to be kept in this browser (localStorage + IndexedDB). They now
    // come from the backend in loadFromApi(), so every visitor sees the same ones.
    this.loadFromApi();
    this.setupRouter();
    this.setupReveal();
    this.setupZoom();
    // ← → switch product while the product popup is open (not while typing)
    this._pmKeys = (e) => {
      if (!this.state.pid || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' && this._pmPrev) {
        e.preventDefault();
        this._pmPrev();
      } else if (e.key === 'ArrowRight' && this._pmNext) {
        e.preventDefault();
        this._pmNext();
      }
    };
    window.addEventListener('keydown', this._pmKeys);
    setTimeout(
      () =>
        this.setState({
          boot: false,
        }),
      1300
    );

    try {
      // Run the scroll work at most once per frame (reading scrollHeight on
      // every scroll event forced the browser to re-measure the page and caused jank)
      let scRaf = 0;
      const onSc = () => {
        if (scRaf) return;
        scRaf = requestAnimationFrame(() => {
          scRaf = 0;
          onScNow();
        });
      };
      const onScNow = () => {
        const h = document.documentElement,
          max = Math.max(1, h.scrollHeight - innerHeight),
          p = Math.min(1, (scrollY || h.scrollTop) / max);
        const bar = document.querySelector('.scrollprog > span');
        if (bar) bar.style.transform = 'scaleX(' + p + ')';
        const tt = document.querySelector('.totop');
        if (tt) tt.classList.toggle('show', (scrollY || h.scrollTop) > 700);
      };

      window.addEventListener('scroll', onSc, {
        passive: true,
      });

      this._onSc = onSc;
    } catch (e) {}
    try {
      this._mq = window.matchMedia('(max-width:767px)');
      this._mqf = () => {
        if (this._mq.matches && this.state.role === 'admin')
          this.setState({
            role: 'customer',
            page: 'shop',
          });
      };

      this._mqf();
      if (this._mq.addEventListener) this._mq.addEventListener('change', this._mqf);
    } catch (e) {}
    this.startTyping();
    this._timer = setInterval(() => {
      if (this._hover || this.state.role === 'admin' || this.state.page !== 'shop') return;
      this.setState((st) => ({
        prevSlide: st.slide,
        slide: (st.slide + 1) % (this._ns || 5),
        slideDir: 'next',
      }));

      this.startTyping();
    }, 6500);
    this._rt = setInterval(() => {
      const r = this.state.reel;
      if (!r || !r.playing) return;
      this.setState((st) => {
        const cur = st.reel;
        if (!cur || !cur.playing) return null;
        const list = st.reels.filter((x) => x.visible !== false && st.products.some((p) => p.id === x.pid));
        const i = list.findIndex((x) => x.id === cur.id);
        if (i < 0)
          return {
            reel: null,
          };
        const nt = cur.t + 0.2;
        if (nt >= list[i].dur) {
          const nx = list[(i + 1) % list.length];
          return {
            reel: Object.assign({}, cur, {
              id: nx.id,
              t: 0,
            }),
          };
        }

        return {
          reel: Object.assign({}, cur, {
            t: nt,
          }),
        };
      });
    }, 200);
    this._tick = setInterval(() => {
      const st = this.state,
        now = Date.now();
      // KHQR pay screen with the backend: ask the server every 4 s (it reads the database only)
      if (this.apiOn && st.cartOpen && st.step === 'pay' && st.payOrderId && now - (this._payAt || 0) >= 4000) {
        this._payAt = now;
        this.payAction('load');
      }
      // Backend orders are cancelled by the server when their time ends, not here
      const exp = st.orders
        .filter((o) => !o.api && o.status === 'PENDING_PAYMENT' && o.reservedUntil && o.reservedUntil <= now)
        .map((o) => o.id);
      if (exp.length) {
        this.expire(exp);
        return;
      }

      const hasPend = st.orders.some((o) => o.status === 'PENDING_PAYMENT');
      if (
        hasPend &&
        ((st.cartOpen && st.step === 'pay') ||
          (st.role === 'customer' && st.page === 'account' && st.acctTab === 'orders'))
      )
        this.setState({
          now,
        });
    }, 1000);
  }

  // ---- URL routing -------------------------------------------------------
  setupRouter() {
    if (typeof window === 'undefined') return;
    this._lastLang = this.state.lang;
    this.applyRoute(window.location.pathname);
    this._onPop = () => this.applyRoute(window.location.pathname);
    window.addEventListener('popstate', this._onPop);
    // Keep the address bar (and the saved language) in step with the state
    this._unRoute = this.subscribe(() => {
      const s = this.state;
      if (s.lang !== this._lastLang) {
        this._lastLang = s.lang;
        storage.write(LANG_KEY, s.lang);
      }
      if (this._routePending) return;
      if (this._wantTab && s.role === 'admin') {
        const tab = this._wantTab;
        this._wantTab = null;
        this.setState({ tab });
        return;
      }
      if (this._wantTab && !s.auth) this._wantTab = null;
      const want = pathFromState(s);
      if (window.location.pathname !== want) window.history.pushState(null, '', want);
    });
  }

  applyRoute(pathname) {
    const r = parsePath(pathname);
    const s = this.state;
    if (r.admin) {
      if (s.adminAuthed) {
        if (s.role !== 'admin') this.switchMode('admin');
        this.setState({ tab: r.tab });
        return;
      }
      // A saved login may still be checked by the backend (restoreSession)
      this._routePending = r;
      if (getToken() && API_ON && !this._sessionChecked) {
        setTimeout(() => this.finishPendingRoute(), 4000);
        return;
      }
      this.finishPendingRoute();
      return;
    }
    this._routePending = null;
    if (s.role === 'admin') {
      // Leaving /admin with Back: show the store as a customer, still signed in
      if (this.me && s.adminAuthed) this.switchMode('customer');
      else this.setState({ role: 'guest', page: 'shop' });
      return;
    }
    if (r.page !== 'shop' && s.role !== 'customer') {
      // Customer pages need a signed-in customer; wait for the session check
      if (getToken() && API_ON && !this._sessionChecked) {
        this._routePending = r;
        setTimeout(() => this.finishPendingRoute(), 4000);
        return;
      }
      this.setState({ page: 'shop' });
      window.history.replaceState(null, '', '/');
      return;
    }
    this.setState({ page: r.page });
  }

  finishPendingRoute() {
    this._sessionChecked = true;
    const r = this._routePending;
    if (!r) return;
    this._routePending = null;
    const s = this.state;
    if (r.admin) {
      if (s.adminAuthed) {
        this.setState({ role: 'admin', tab: r.tab });
        return;
      }
      // Not signed in as admin yet: show the store with the admin sign-in box
      this._wantTab = r.tab;
      window.history.replaceState(null, '', '/');
      this.renderVals().toAdmin();
      return;
    }
    if (s.role === 'customer') this.setState({ page: r.page });
    else window.history.replaceState(null, '', '/');
  }

  unmount() {
    try {
      if (this._onPop) window.removeEventListener('popstate', this._onPop);
      if (this._unRoute) this._unRoute();
    } catch (e) {}
    try {
      if (this._zm) document.removeEventListener('pointermove', this._zm);
    } catch (e) {}
    try {
      if (this._mq && this._mq.removeEventListener) this._mq.removeEventListener('change', this._mqf);
    } catch (e) {}
    if (this._rvIO) this._rvIO.disconnect();
    if (this._rvMO) this._rvMO.disconnect();
    if (this._rvRaf) cancelAnimationFrame(this._rvRaf);
    clearInterval(this._timer);
    clearInterval(this._tick);
    clearInterval(this._rt);
    clearTimeout(this._ty);
    clearTimeout(this._t);
  }

  seg(str) {
    return str.match(/[ក-ឳ](?:្[ក-ឳ])*[ា-៑៓៝]*|[឴-឵][ា-៑៓]*|[^]/g) || [];
  }

  heroCopyIdx() {
    const st = this.state;
    const list = (st.slides || []).filter((x) => x.visible);
    if (!list.length) return 0;
    const pos = (st.slide || 0) % list.length;
    const sl = list[pos];
    const base = sl && sl.key ? sl.key - 1 : pos;
    return ((base % HERO_COPY.en.length) + HERO_COPY.en.length) % HERO_COPY.en.length;
  }

  heroTexts(lang) {
    lang = lang || this.state.lang;
    const o = (this.state.site && this.state.site[lang]) || {};
    const C = HERO_COPY[lang === 'km' ? 'km' : 'en'];
    const hr = new Date().getHours(),
      hi = HERO_HI[lang === 'km' ? 'km' : 'en'][hr < 12 ? 0 : hr < 18 ? 1 : 2];
    const pn = this.state.prof && this.state.prof.name ? String(this.state.prof.name).trim() : '';
    const nm = this.state.role === 'customer' && pn ? pn.split(/\s+/).pop() : '';
    const idx = this.heroCopyIdx();
    let arr;
    if (idx === 0) {
      const sep = lang === 'km' ? ' ' : ', ';
      const b = HERO_BACK[lang === 'km' ? 'km' : 'en'];
      const ws = nm ? [b[0], b[1], b[2](nm)] : [C[0].l1, C[0].l2, C[0].sub];
      const d = [nm ? hi + sep + nm : hi, ws[0], ws[1], ws[2]];
      arr = [o.eyebrow || d[0], o.l1 || d[1], o.l2 || d[2], o.sub || d[3]];
    } else {
      const c = C[idx];
      arr = [c.eyebrow, c.l1, c.l2, c.sub];
    }

    const key = lang + '|' + arr.join('\u0001');
    this._TXC = this._TXC || {};
    if (!this._TXC[key]) this._TXC[key] = arr.map((t) => this.seg(t));
    return this._TXC[key];
  }

  // "A · Lock unlocks": short intro played once right after an admin signs in.
  // Skipped for people who turn animations off. Ends by itself after 1.5 s.
  playAdminIntro() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch (e) {}
    clearTimeout(this._introT);
    this.setState({ adminIntro: true });
    this._introT = setTimeout(() => this.setState({ adminIntro: false }), 1500);
  }

  skipAdminIntro() {
    clearTimeout(this._introT);
    this.setState({ adminIntro: false });
  }

  startTyping(lang) {
    clearTimeout(this._ty);
    this.setState({
      ty: [9999, 9999, 9999, 9999],
      tyLine: -1,
    });
  }

  // Asks the shopper or the admin to confirm before something important happens.
  // ask({ title, message, danger, okLabel, onOk }) — onOk may return a promise;
  // the buttons stay disabled until it settles, so nothing is sent twice.
  ask(opts) {
    this.setState({
      confirm: Object.assign({ danger: false, busy: false }, opts),
    });
  }

  closeAsk() {
    const c = this.state.confirm;
    if (!c || c.busy) return;
    this.setState({ confirm: null });
    if (typeof c.onCancel === 'function') c.onCancel();
  }

  runAsk() {
    const c = this.state.confirm;
    if (!c || c.busy || typeof c.onOk !== 'function') return;
    let out;
    try {
      out = c.onOk();
    } catch (e) {
      this.setState({ confirm: null });
      throw e;
    }

    if (!out || typeof out.then !== 'function') {
      this.setState({ confirm: null });
      return;
    }

    this.setState({ confirm: Object.assign({}, c, { busy: true }) });
    out.then(
      () => this.setState({ confirm: null }),
      () => this.setState({ confirm: null })
    );
  }

  flash(msg, tone, act, ms) {
    this.setState({
      toast: msg,
      toastTone: tone || '',
      toastAct: act || '',
    });

    clearTimeout(this._t);
    this._t = setTimeout(
      () =>
        this.setState({
          toast: '',
          toastTone: '',
          toastAct: '',
        }),
      ms || 2600
    );
  }

  findVar(sku, products) {
    return findVar(sku, products || this.state.products);
  }

  stockOf(p) {
    return stockOf(p);
  }

  restock(products, lines) {
    return restock(products, lines);
  }

  pickFiles(accept, multi, cb) {
    pickFiles(accept, multi, cb);
  }

  loadImg(file, max) {
    return loadImg(file, max);
  }

  urlImg(url) {
    return urlImg(url);
  }

  vidMeta(url) {
    return vidMeta(url);
  }

  cropVideo(mx, onProg) {
    return cropVideo(mx, onProg);
  }

  cropImg(mx) {
    return cropImg(mx);
  }

  fileToImg(file, max) {
    return fileToImg(file, max);
  }

  stamp() {
    return stamp();
  }

  setStatus(orders, oid, status, extra) {
    return setStatus(orders, oid, status, extra);
  }

  qrPath(seedStr) {
    return qrPath(seedStr);
  }

  dict() {
    return translations;
  }

  flyToCart() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const src =
        document.activeElement && document.activeElement.getBoundingClientRect
          ? document.activeElement
          : null;
      const cart = document.querySelector('.nav .cartbtn');
      if (!cart) return;
      const a = src
          ? src.getBoundingClientRect()
          : {
              left: innerWidth / 2,
              top: innerHeight / 2,
              width: 0,
              height: 0,
            },
        b = cart.getBoundingClientRect();
      const d = document.createElement('div');
      d.className = 'flydot';
      d.style.left = a.left + a.width / 2 - 14 + 'px';
      d.style.top = a.top + a.height / 2 - 14 + 'px';
      document.body.appendChild(d);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2),
        dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const an = d.animate(
        [
          {
            transform: 'translate(0,0) scale(1)',
            opacity: 1,
          },
          {
            transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 120) + 'px) scale(1.15)',
            opacity: 1,
            offset: 0.5,
          },
          {
            transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.35)',
            opacity: 0.6,
          },
        ],
        {
          duration: 750,
          easing: 'cubic-bezier(.5,0,.3,1)',
        }
      );

      an.onfinish = () => {
        d.remove();
        cart.classList.remove('bump');
        void cart.offsetWidth;
        cart.classList.add('bump');
        setTimeout(() => cart.classList.remove('bump'), 650);
      };
    } catch (e) {}
  }

  confetti() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const cols = ['#F2C6D4', '#B0204E', '#1C1B1B', '#F5C27A', '#8FE3B0', '#A9C1F5'];
      for (let i = 0; i < 70; i++) {
        const p = document.createElement('i');
        p.className = 'confetti';
        p.style.left = Math.random() * 100 + 'vw';
        p.style.background = cols[i % cols.length];
        p.style.width = 6 + Math.random() * 6 + 'px';
        p.style.height = 8 + Math.random() * 10 + 'px';
        document.body.appendChild(p);
        const x = (Math.random() - 0.5) * 240,
          r = Math.random() * 720 - 360;
        const an = p.animate(
          [
            {
              transform: 'translate(0,-20px) rotate(0)',
              opacity: 1,
            },
            {
              transform: 'translate(' + x + 'px,' + (innerHeight + 40) + 'px) rotate(' + r + 'deg)',
              opacity: 0.9,
            },
          ],
          {
            duration: 1800 + Math.random() * 1400,
            delay: Math.random() * 400,
            easing: 'cubic-bezier(.2,.6,.4,1)',
          }
        );

        an.onfinish = () => p.remove();
      }
    } catch (e) {}
  }

  note(st, k, oid, stt) {
    return {
      id: st.nextNote,
      k,
      oid,
      st: stt || '',
      read: false,
      at: 'Dec 8',
    };
  }

  // KHQR payment of the order on the pay screen (backend mode).
  // kind: 'load' | 'check' ("I have paid") | 'new' (new QR) | 'sim:paid' | 'sim:wrong_amount' | 'sim:expire'
  payAction(kind) {
    const no = this.state.payOrderId;
    if (!no || !this.apiOn) return Promise.resolve();
    const quiet = kind === 'load';
    const call =
      kind === 'check'
        ? checkPayment(no)
        : kind === 'new'
          ? newPaymentQr(no)
          : kind.indexOf('sim:') === 0
            ? simulatePayment(no, kind.slice(4))
            : loadPayment(no);
    if (!quiet) this.setState({ payBusy: true });
    return call
      .then((info) => this.applyPayment(no, info))
      .catch((err) => {
        if (!quiet) this.flash(err.message, 'warn');
      })
      .finally(() => {
        if (!quiet) this.setState({ payBusy: false });
      });
  }

  // Puts what the server said into the order list and moves the screen on (paid → done, time over → expired)
  applyPayment(no, info) {
    let reload = false;
    this.setState((st) => {
      const o = st.orders.find((x) => x.id === no);
      const out = { payInfo: info };
      if (!o) return out;
      const paid = info.payment_status === 'PAID';
      if (info.order_status !== o.status || paid !== o.paid || info.payment_status !== o.payStatus) {
        const extra = {
          paid,
          payStatus: info.payment_status,
          reservedUntil: info.order_status === 'PENDING_PAYMENT' ? o.reservedUntil : null,
        };
        out.orders =
          info.order_status !== o.status
            ? this.setStatus(st.orders, no, info.order_status, extra)
            : st.orders.map((x) => (x.id === no ? Object.assign({}, x, extra) : x));
      }
      if (o.status === 'PENDING_PAYMENT' && info.order_status === 'PLACED') {
        out.notes = [{ id: st.nextNote, k: 'paid', oid: no, st: '', read: false, at: this.stamp() }].concat(st.notes);
        out.nextNote = st.nextNote + 1;
        if (st.step === 'pay' && st.payOrderId === no) {
          Object.assign(out, { step: 'done', placed: no, confettiAt: Date.now() });
        }
      }
      if (o.status === 'PENDING_PAYMENT' && info.order_status === 'CANCELLED') {
        reload = true;
        out.notes = [{ id: st.nextNote, k: 'timeout', oid: no, st: '', read: false, at: this.stamp() }].concat(st.notes);
        out.nextNote = st.nextNote + 1;
      }
      return out;
    });
    // The reserved items went back into stock
    if (reload) {
      loadCatalog()
        .then(({ products }) => this.setState({ products }))
        .catch(() => {});
    }
  }

  expire(ids) {
    this.setState((st) => {
      let orders = st.orders,
        products = st.products,
        notes = st.notes,
        nn = st.nextNote;
      ids.forEach((id) => {
        const o = orders.find((x) => x.id === id);
        if (!o || o.status !== 'PENDING_PAYMENT') return;
        products = this.restock(products, o.lines);
        orders = this.setStatus(orders, id, 'CANCELLED', {
          reservedUntil: null,
        });

        if (o.mine) {
          notes = [
            {
              id: nn,
              k: 'timeout',
              oid: id,
              st: '',
              read: false,
              at: 'Dec 8',
            },
          ].concat(notes);
          nn++;
        }
      });

      return {
        orders,
        products,
        notes,
        nextNote: nn,
        now: Date.now(),
      };
    });
  }

  renderVals() {
    const s = this.state;

    const set = (o) => {
      this.setState(o);
      if (o && (o.tplL || o.tplD)) {
        try {
          storage.write(
            TEMPLATE_KEY,
            JSON.stringify({
              l: this.state.tplL,
              d: this.state.tplD,
            })
          );
        } catch (e) {}
      }

      // Demo mode only: the live shop saves pages and banners to the database instead
      if (!API_ON && o && (o.slides || o.ways || o.pages)) {
        try {
          const st = this.state;
          storage.write(
            CONTENT_KEY,
            JSON.stringify({
              slides: st.slides,
              nextSlideId: st.nextSlideId,
              ways: st.ways,
              nextWayId: st.nextWayId,
              pages: st.pages,
              nextPageId: st.nextPageId,
            })
          );
        } catch (e) {}
      }

      if (!API_ON && o && o.site) {
        try {
          storage.write(SITE_KEY, JSON.stringify(o.site));
        } catch (e) {}
      }

    };

    const shared = {};
    return Object.assign(
      {},
      uiVals(this, s, set, shared),
      shopVals(this, s, set, shared),
      cartVals(this, s, set, shared),
      accountVals(this, s, set, shared),
      adminVals(this, s, set, shared)
    );
  }
}

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  const storeRef = useRef(null);
  if (!storeRef.current) storeRef.current = new AppStore();
  const store = storeRef.current;
  const version = useSyncExternalStore(store.subscribe, store.getVersion);

  useEffect(() => {
    store.mount();
    return () => store.unmount();
  }, [store]);
  const view = useMemo(() => store.renderVals(), [store, version]);
  return <AppContext.Provider value={view}>{children}</AppContext.Provider>;
}
