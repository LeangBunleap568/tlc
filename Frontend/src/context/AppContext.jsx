import { createContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import heroModel from '../assets/images/hero-model.jpg';
import promoSample from '../assets/videos/promo-sample.mp4';
import {
  COLORS,
  COLOR_NAMES,
  SIZES,
  REELS,
  SHAPES,
  SIZE_GUIDE,
  PRODUCT_PHOTOS,
  categories,
  buildProducts,
} from '../data/products';
import { DISTRICTS, profile, addresses, users } from '../data/users';
import { reviews } from '../data/reviews';
import { translations } from '../data/translations';
import { storage } from '../services/apiClient';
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
import { formatKhr, formatUsd, formatPrice } from '../utils/formatPrice';
import { DEMO_ACCOUNT, AUTH_DELAY_MS, OTP_TTL_MS, generateOtp, cleanOtpInput } from '../services/authService';
import { telegramShareUrl } from '../services/telegramService';
import { REELS_KEY } from '../services/productService';
import { THEME_KEY, TEMPLATE_KEY, SITE_KEY, CONTENT_KEY } from '../services/userService';
import { removeReview } from '../services/reviewService';
import {
  captureVideoFrame,
  storeReelVideo,
  removeReelVideo,
  loadReelVideos,
  pickFiles,
  loadImg,
  urlImg,
  vidMeta,
  cropVideo,
  cropImg,
  fileToImg,
} from '../services/mediaService';
const HERO_IMG = heroModel;
const PROMO_VIDEO = promoSample;
// Hero copy, one set per slide (slide key 1-5, matching the slide captions).
// Slide 1 is the welcome slide: its eyebrow is the time-of-day greeting and its
// text and primary button follow the admin's hero overrides.
const HERO_HI = {
  en: ['Good morning', 'Good afternoon', 'Good evening'],
  km: ['អរុណសួស្តី', 'ទិវាសួស្តី', 'សាយណ្ហសួស្តី'],
};
const HERO_BACK = {
  en: ['WELCOME', 'back', (n) => 'So good to see you again, ' + n + '.'],
  km: ['សូមស្វាគមន៍', 'ការត្រឡប់មកវិញ', (n) => 'រីករាយណាស់ដែលបានជួប ' + n + ' ម្តងទៀត'],
};
const HERO_COPY = {
  en: [
    { eyebrow: '', l1: 'WELCOME TO', l2: 'our closet', sub: 'So happy you stopped by The Little Closet.', btn: '' },
    {
      eyebrow: 'New this week',
      l1: 'SOFT',
      l2: 'layers',
      sub: 'Light, easy pieces made to layer from morning to night.',
      btn: 'Shop New In',
    },
    {
      eyebrow: 'Everyday ease',
      l1: 'DRESSED IN',
      l2: 'you',
      sub: 'Pick the pieces that make you smile every day.',
      btn: 'Shop Everyday',
    },
    {
      eyebrow: 'Quiet outerwear',
      l1: 'FIND YOUR',
      l2: 'style',
      sub: 'Timeless jackets and coats, picked fresh for you every week.',
      btn: 'Shop Outerwear',
    },
    {
      eyebrow: 'The weekend edit',
      l1: 'MADE FOR',
      l2: 'weekends',
      sub: 'Relaxed looks for slow mornings, coffee dates and city walks.',
      btn: 'Shop the Edit',
    },
  ],
  km: [
    { eyebrow: '', l1: 'សូមស្វាគមន៍', l2: 'មកកាន់ហាង', sub: 'រីករាយណាស់ដែលបានជួបអ្នកនៅ The Little Closet', btn: '' },
    {
      eyebrow: 'ថ្មីប្រចាំសប្តាហ៍',
      l1: 'ស្រទាប់',
      l2: 'ទន់ភ្លន់',
      sub: 'សម្លៀកបំពាក់ស្រាលៗ ងាយស្រួលពាក់ជាស្រទាប់ ពីព្រឹកដល់ល្ងាច',
      btn: 'ទិញម៉ូដថ្មី',
    },
    {
      eyebrow: 'ស្រស់ស្រាយរាល់ថ្ងៃ',
      l1: 'ស្អាតតាម',
      l2: 'បែបអ្នក',
      sub: 'ជ្រើសរើសឈុតដែលធ្វើឱ្យអ្នកញញឹមរាល់ថ្ងៃ',
      btn: 'ទិញឈុតប្រចាំថ្ងៃ',
    },
    {
      eyebrow: 'អាវក្រៅស្ងប់ស្ងាត់',
      l1: 'រកឃើញស្ទីល',
      l2: 'របស់អ្នក',
      sub: 'អាវក្រៅ និងអាវធំបែបបុរាណ ជ្រើសរើសថ្មីៗសម្រាប់អ្នករៀងរាល់សប្តាហ៍',
      btn: 'ទិញអាវក្រៅ',
    },
    {
      eyebrow: 'ជម្រើសចុងសប្តាហ៍',
      l1: 'សម្រាប់',
      l2: 'ចុងសប្តាហ៍',
      sub: 'ស្ទីលសាមញ្ញ សម្រាប់ព្រឹកសម្រាក ការណាត់ផឹកកាហ្វេ និងដើរលេងក្នុងក្រុង',
      btn: 'ទិញជម្រើសនេះ',
    },
  ],
};
function toStyle(css) {
  const out = {};
  String(css || '')
    .split(/;(?![^(]*\))/)
    .forEach((decl) => {
      const i = decl.indexOf(':');
      if (i < 0) return;
      const key = decl.slice(0, i).trim();
      const value = decl.slice(i + 1).trim();
      if (!key) return;
      const name = key.startsWith('--') ? key : key.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
      out[name] = value;
    });
  return out;
}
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
    const products = buildProducts();
    const orders = seedOrders(products);
    this.state = {
      role: 'guest',
      lang: 'km',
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
      reels: REELS.map((r) =>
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
      policies: {
        shipping: {
          en: 'We currently deliver to addresses in Phnom Penh only, across all 14 khans. Orders usually arrive in 1 to 2 days and the delivery fee is shown at checkout. We hope to open more provinces soon.',
          km: 'បច្ចុប្បន្នយើងដឹកជញ្ជូនតែទៅអាសយដ្ឋានក្នុងរាជធានីភ្នំពេញប៉ុណ្ណោះ។ ការបញ្ជាទិញជាទូទៅមកដល់ក្នុងរយៈពេល ១ ទៅ ២ ថ្ងៃ ហើយតម្លៃដឹកជញ្ជូនបង្ហាញនៅពេលទូទាត់។ យើងសង្ឃឹមថានឹងបើកខេត្តផ្សេងទៀតក្នុងពេលឆាប់ៗ។',
          edited: false,
        },
        returns: {
          en: 'You can request a return within 7 days of delivery for unworn items with tags attached. Open My orders, choose the delivered order and select Request return. After we receive and check the items, your refund is issued to the original payment method.',
          km: 'អ្នកអាចស្នើសុំប្រគល់ទំនិញវិញក្នុងរយៈពេល ៧ ថ្ងៃបន្ទាប់ពីទទួលបាន សម្រាប់ទំនិញដែលមិនទាន់ពាក់ និងនៅមានស្លាក។ បើកការបញ្ជាទិញរបស់ខ្ញុំ ជ្រើសរើសការបញ្ជាទិញដែលបានដឹកដល់ ហើយចុចស្នើសុំប្រគល់ទំនិញ។ បន្ទាប់ពីយើងទទួល និងពិនិត្យទំនិញ យើងនឹងសងប្រាក់វិញតាមវិធីទូទាត់ដើម។',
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
        {
          en: 'Other provinces',
          km: 'ខេត្តផ្សេងៗ',
          fee: 3,
        },
      ],
      freeThr: 50,
      khrRate: 4100,
      payTimeout: 15,
      payOn: {
        cod: false,
        khqr: true,
        aba: true,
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
      auth: null,
      rv: null,
      policyKey: '',
      cartOpen: false,
      step: 'cart',
      payOrderId: '',
      placed: '',
      now: Date.now(),
      co: {
        lat: null,
        lng: null,
        src: '',
        link: '',
        note: '',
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
      aoTrackErr: false,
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
      ty: [0, 0, 0, 0],
      tyLine: 0,
      toast: '',
      toastTone: '',
      toastAct: '',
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
      this._rvIO = new IntersectionObserver(
        (ents) => {
          let n = 0;
          ents
            .filter((e) => e.isIntersecting)
            .sort(
              (a, b) =>
                a.boundingClientRect.top - b.boundingClientRect.top ||
                a.boundingClientRect.left - b.boundingClientRect.left
            )
            .forEach((e) => {
              const el = e.target;
              this._rvIO.unobserve(el);
              el.style.setProperty('--rvd', Math.min(n++, 6) * 70 + 'ms');
              el.setAttribute('data-rvi', '1');
            });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -4% 0px',
        }
      );
      const scan = () => {
        host.querySelectorAll('[data-rv]:not([data-rvs])').forEach((el) => {
          el.setAttribute('data-rvs', '1');
          const r = el.getBoundingClientRect();
          if (r.top > window.innerHeight * 0.94) {
            el.setAttribute('data-rvh', '1');
            this._rvIO.observe(el);
          }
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
  mount() {
    this._hover = false;
    try {
      const th = storage.read(THEME_KEY);
      if (th === 'dark' || th === 'light')
        this.setState({
          theme: th,
        });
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
      const rc = storage.read(CONTENT_KEY);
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
      const rs = storage.read(SITE_KEY);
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
    try {
      const raw = storage.read(REELS_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.reels))
          this.setState({
            reels: o.reels.map((r) =>
              Object.assign(
                {
                  nameKm: '',
                  video: '',
                  cover: '',
                  visible: true,
                  bg: 'bg1',
                  w: 120,
                  l: -10,
                  t: 26.8,
                  f: -1,
                  dur: 15,
                  en: '',
                  km: '',
                },
                r,
                {
                  video: r.video && r.video.indexOf('blob:') === 0 ? '' : r.video || '',
                }
              )
            ),
            nextReel: Math.max(
              o.nextReel || 1,
              1 +
                Math.max.apply(
                  null,
                  o.reels.map((r) => r.id || 0)
                )
            ),
          });
      }
    } catch (e) {}
    loadReelVideos(this.state.reels.map((r) => r.id)).then((found) => {
      if (!Object.keys(found).length) return;
      this.setState((st) => ({
        reels: st.reels.map((r) =>
          found[r.id] && !r.video ? Object.assign({}, r, { video: found[r.id] }) : r
        ),
      }));
    });
    this.setupReveal();
    this.setupZoom();
    setTimeout(
      () =>
        this.setState({
          boot: false,
        }),
      1300
    );
    try {
      const onSc = () => {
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
      const exp = st.orders
        .filter((o) => o.status === 'PENDING_PAYMENT' && o.reservedUntil && o.reservedUntil <= now)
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
  unmount() {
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
  // Index (0-4) of the copy set that belongs to the slide currently shown.
  // Built-in slides use their `key`; slides added later fall back to their position.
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
      // Welcome slide: time-of-day greeting, returning-customer copy, and admin overrides.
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
  startTyping(lang) {
    clearTimeout(this._ty);
    // Hero copy is shown whole, so it always matches the slide that is on screen;
    // the text block animates in together with the image (see .htx in hero.css).
    // `ty` holds full lengths so no line is ever left half-typed.
    this.setState({
      ty: [9999, 9999, 9999, 9999],
      tyLine: -1,
    });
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
    const s = this.state,
      self = this;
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
      if (o && (o.slides || o.ways || o.pages)) {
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
      if (o && o.site) {
        try {
          storage.write(SITE_KEY, JSON.stringify(o.site));
        } catch (e) {}
      }
      if (o && o.reels) {
        try {
          storage.write(
            REELS_KEY,
            JSON.stringify({
              reels: o.reels,
              nextReel: o.nextReel || s.nextReel,
            })
          );
        } catch (e) {}
      }
    };
    const DD = this.dict(),
      D = DD[s.lang],
      EN = DD.en;
    const isKm = s.lang === 'km';
    const A = D.a;
    const isGuest = s.role === 'guest',
      isCustomer = s.role === 'customer',
      isAdmin = s.role === 'admin',
      isStore = !isAdmin;
    const now = Date.now();
    const khr = (n) => formatKhr(n, s.khrRate);
    const usd = (n, two) => formatUsd(n, two);
    const fmt = (n, two) => formatPrice(n, s.cur, s.khrRate, two);
    const alt = (n) => (s.cur === 'KHR' ? '≈ ' + usd(n, true) : '≈ ' + khr(n));
    const adm = (n) => usd(n, true);
    const colorsOf = (p) => {
      const o = [];
      p.variants.forEach((v) => {
        if (o.indexOf(v.color) < 0) o.push(v.color);
      });
      return o.length ? o : ['Blush'];
    };
    const stars = (n) => {
      const r = Math.round(n);
      return '★★★★★'.slice(0, r) + '☆☆☆☆☆'.slice(0, 5 - r);
    };
    const clock = (ms) => {
      const t = Math.max(0, Math.floor(ms / 1000));
      return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    };
    const pnOf = (p) => (isKm && D.pn && D.pn[p.id]) || p.name;
    const catsSorted = s.cats.slice().sort((a, b) => a.order - b.order);
    const activeCats = catsSorted.filter((c) => c.active);
    const catName = (c) => (isKm ? c.km || c.en : c.en);
    const catById = (id) => s.cats.find((c) => c.id === id);
    const SF = s.site[s.lang] || {};
    const siteUi = {};
    [
      'eyebrow',
      'sub',
      'badgeL',
      'badgeR',
      'shopBtn',
      'browse',
      'wayReels',
      'wayReelsS',
      'wayShop',
      'wayShopS',
      'wayInfo',
      'wayInfoS',
    ].forEach((k) => {
      if (SF[k]) siteUi[k] = SF[k];
    });
    if (SF.l1 || SF.l2)
      siteUi.headline = (SF.l1 || (isKm ? 'សម្រាប់តែ' : 'Just for')) + ' ' + (SF.l2 || (isKm ? 'អ្នក' : 'you'));
    const U = Object.assign({}, D.ui, siteUi);
    const curCat = s.cat === 'All' || activeCats.some((c) => c.id === s.cat) ? s.cat : 'All';
    const scrollShop = () =>
      setTimeout(() => {
        const el = document.getElementById('shop');
        if (el)
          el.scrollIntoView({
            behavior: 'smooth',
          });
      }, 80);
    const goCat = (id) => () => {
      set({
        cat: id,
        page: 'shop',
        searchOpen: false,
        menuOpen: false,
      });
      scrollShop();
    };
    const navCats = [
      {
        label: D.ui.shopAll,
        cls: curCat === 'All' ? 'on' : '',
        go: goCat('All'),
      },
    ].concat(
      activeCats.map((c) => ({
        label: catName(c),
        cls: curCat === c.id ? 'on' : '',
        go: goCat(c.id),
      }))
    );
    const soldBy = {};
    s.orders
      .filter((o) => o.paid)
      .forEach((o) =>
        o.lines.forEach((l) => {
          const p = s.products.find((x) => x.id === l.pid);
          if (p) soldBy[p.cat] = (soldBy[p.cat] || 0) + l.qty;
        })
      );
    const topCat = Object.keys(soldBy).sort((a, b) => soldBy[b] - soldBy[a])[0];
    const tiles = [
      {
        trend: false,
        name: D.ui.allPieces,
        count: D.fn.count(
          s.products.filter((p) => {
            const c = catById(p.cat);
            return c && c.active;
          }).length
        ),
        on: curCat === 'All',
        cls: curCat === 'All' ? 'on' : '',
        go: goCat('All'),
        path: this.SH.all.p,
        hex: '#F2C6D4',
      },
    ].concat(
      activeCats.map((c) => ({
        trend: c.id === topCat,
        name: catName(c),
        count: D.fn.count(s.products.filter((p) => p.cat === c.id).length),
        on: curCat === c.id,
        cls: curCat === c.id ? 'on' : '',
        go: goCat(c.id),
        path: (this.SH[c.id] || this.SH.tops).p,
        hex: this.C[c.img] || '#F2C6D4',
      }))
    );
    const sizeChips = [''].concat(this.SIZES).map((z) => ({
      label: z === '' ? D.ui.allSizes : z,
      on: s.size === z,
      cls: s.size === z ? 'on' : '',
      go: () =>
        set({
          size: z,
        }),
    }));
    const openAuth = (mode, note, after) =>
      set({
        auth: {
          mode,
          email: DEMO_ACCOUNT.email,
          pw: DEMO_ACCOUNT.password,
          name: DEMO_ACCOUNT.name,
          err: '',
          note: note || '',
          after: after || '',
        },
      });
    const defAddr = s.addrs.find((a) => a.def) || s.addrs[0];
    const DIST = this.DISTRICTS,
      ppName = isKm ? 'ភ្នំពេញ' : 'Phnom Penh';
    const distName = (id) => {
      const d = DIST.find((x) => x.id === id);
      return d ? (isKm ? d.km : d.id) : id || '';
    };
    const place = (o) =>
      o.dest === 'prov'
        ? o.district + ' · ' + (isKm ? 'ខេត្ត' : 'Province')
        : distName(o.district) + ', ' + ppName;
    const OUT_LAT =
      /\b(siem\s*reap|battambang|kampot|sihanoukville|kampong|kompong|takhmau|(?<!phsar\s)kandal|takeo|kep|kratie|pursat|svay\s*rieng|prey\s*veng|koh\s*kong|mondulkiri|ratanakiri|stung\s*treng|preah\s*vihear|banteay\s*meanchey|oddar\s*meanchey|pailin|tbou?ng\s*khmum)\b/i;
    const OUT_KM = [
      'សៀមរាប',
      'បាត់ដំបង',
      'កំពត',
      'ខេត្តព្រះសីហនុ',
      'ក្រុងព្រះសីហនុ',
      'កំពង់ចាម',
      'កំពង់ឆ្នាំង',
      'កំពង់ធំ',
      'កំពង់ស្ពឺ',
      'ខេត្តកណ្ដាល',
      'ខេត្តកណ្តាល',
      'តាខ្មៅ',
      'តាកែវ',
      'ខេត្តកែប',
      'ក្រចេះ',
      'ពោធិ៍សាត់',
      'ស្វាយរៀង',
      'ព្រៃវែង',
      'កោះកុង',
      'មណ្ឌលគិរី',
      'រតនគិរី',
      'ស្ទឹងត្រែង',
      'ព្រះវិហារ',
      'បន្ទាយមានជ័យ',
      'ឧត្តរមានជ័យ',
      'ប៉ៃលិន',
      'ត្បូងឃ្មុំ',
    ];
    const isOutside = (txt) => !!txt && (OUT_LAT.test(txt) || OUT_KM.some((k) => txt.indexOf(k) >= 0));
    const guessDist = (txt) => {
      const x = (txt || '').toLowerCase().replace(/[\s.\-]+/g, '');
      const d = DIST.find(
        (q) =>
          x.indexOf(q.id.toLowerCase().replace(/\s+/g, '')) >= 0 ||
          q.al.some((a) => x.indexOf(a) >= 0) ||
          (txt || '').indexOf(q.km) >= 0
      );
      return d ? d.id : '';
    };
    const validPhone = (p) => /^(\+?855|0)\d{8,9}$/.test((p || '').replace(/[\s\-.()]/g, ''));
    const locCheck = (c) => {
      const a = c.address || '';
      if (isOutside(a) || c.geo === 'out') return 'outside';
      if (!c.district && !guessDist(a)) return 'district';
      if (!a.trim()) return 'address';
      return '';
    };
    const coPrefill = (prof, base) =>
      Object.assign({}, base, {
        note: base.note || prof.note || '',
      });
    const dlvOf = (st) =>
      ({
        PENDING_PAYMENT: ['wait', 'st-PENDING_PAYMENT'],
        PLACED: ['prep', 'st-PACKING'],
        CONFIRMED: ['prep', 'st-PACKING'],
        PACKING: ['prep', 'st-PACKING'],
        SHIPPED: ['out', 'st-SHIPPED'],
        DELIVERED: ['done', 'st-DELIVERED'],
        CANCELLED: ['cancelled', 'st-CANCELLED'],
        RETURN_REQUESTED: ['ret', 'st-RETURN_REQUESTED'],
        REFUNDED: ['refunded', 'st-REFUNDED'],
      })[st] || ['prep', 'st-PLACED'];
    const trackSteps = (o) => {
      const T = D.ui.trk,
        st = o.status,
        h = o.history || [];
      const at = (keys) => {
        const e = h.filter((x) => keys.indexOf(x.st) >= 0).pop();
        return e ? e.at.replace(/, \d{4}$/, '') : '';
      };
      const cur =
        st === 'PENDING_PAYMENT'
          ? 0
          : ['PLACED', 'CONFIRMED', 'PACKING'].indexOf(st) >= 0
            ? 1
            : st === 'SHIPPED'
              ? 2
              : 4;
      const where = place(o);
      const rows = [
        [T.placed, st === 'PENDING_PAYMENT' ? T.payWait : h.length ? h[0].at.replace(/, \d{4}$/, '') : ''],
        [T.prep, at(['PACKING']) || T.prepWait],
        [T.out, at(['SHIPPED']) ? at(['SHIPPED']) + ' · ' + where : T.outWait(where)],
        [T.done, at(['DELIVERED']) || T.doneWait],
      ];
      return rows.map((r, i) => ({
        title: r[0],
        sub: r[1],
        cls: i < cur ? 'done' : i === cur ? 'cur' : '',
        cur: i === cur ? 'step' : 'false',
      }));
    };
    const distChipsFor = (cur, pick) =>
      DIST.map((d) => ({
        label: isKm ? d.km : d.id,
        on: cur === d.id,
        cls: cur === d.id ? 'on' : '',
        pick: () => pick(d.id),
      }));
    const mergeCarts = () => {
      const cart = s.custCart.map((l) => Object.assign({}, l));
      let n = 0;
      s.guestCart.forEach((g) => {
        const f = this.findVar(g.sku);
        const cap = f ? Math.min(f.v.stock, 10) : g.qty;
        const i = cart.findIndex((l) => l.sku === g.sku);
        if (i >= 0) cart[i].qty = Math.min(cap, cart[i].qty + g.qty);
        else
          cart.push({
            sku: g.sku,
            qty: Math.min(cap, g.qty),
          });
        n += g.qty;
      });
      return {
        cart,
        n,
      };
    };
    const signIn = (after, profPatch) => {
      const meU = s.users.find((u) => u.me);
      if (meU && meU.status === 'suspended') {
        set({
          auth: null,
        });
        self.flash(A.x.us.suspendedMsg, 'warn');
        return;
      }
      const m = mergeCarts();
      const prof = Object.assign({}, s.prof, profPatch || {});
      const patch = {
        role: 'customer',
        auth: null,
        custCart: m.cart,
        guestCart: [],
        prof,
        page: after === 'account' ? 'account' : 'shop',
      };
      if (after === 'checkout') {
        patch.cartOpen = true;
        patch.step = 'form';
        patch.co = coPrefill(prof, s.co);
        patch.coErr = '';
      }
      set(patch);
      self.flash(m.n ? D.fn.tMerged(m.n) : D.fn.tSigned, 'ok');
    };
    const toggleWish = (id) => () => {
      if (!isCustomer) {
        openAuth('login', D.ui.noteWish, '');
        return;
      }
      const on = s.wish.indexOf(id) >= 0;
      set({
        wish: on ? s.wish.filter((x) => x !== id) : s.wish.concat([id]),
      });
      self.flash(on ? D.fn.tWishOff : D.fn.tWishOn);
    };
    const wished = (id) => isCustomer && s.wish.indexOf(id) >= 0;
    const pubRev = (pid) => s.reviews.filter((r) => r.pid === pid && r.status === 'published');
    const avg = (pid) => {
      const l = pubRev(pid);
      return l.length ? Math.round((l.reduce((a, r) => a + r.rating, 0) / l.length) * 10) / 10 : 0;
    };
    const vmP = (p, cname) => {
      const sh = this.SH[p.cat] || this.SH.tops,
        cols = colorsOf(p),
        c = catById(p.cat);
      return {
        id: p.id,
        img: (p.images && p.images[0]) || '',
        hasImg: !!(p.images && p.images.length),
        name: pnOf(p),
        cat: c ? catName(c) : '',
        price: fmt(p.price),
        hex: this.C[cname || cols[0]] || '#F2C6D4',
        path: sh.p,
        detail: sh.d,
      };
    };
    const openProduct = (p) => () => {
      const cols = colorsOf(p);
      const first = cols.find((c) => p.variants.some((v) => v.color === c && v.stock > 0)) || cols[0];
      set({
        pid: p.id,
        selSize: '',
        selColor: first,
        qty: 1,
        sizeErr: false,
        gv: 0,
        sgOpen: false,
        recent: [p.id].concat((s.recent || []).filter((x) => x !== p.id)).slice(0, 6),
      });
    };
    const qv = s.q.trim().toLowerCase();
    let list = s.products.filter((p) => {
      const c = catById(p.cat);
      if (!c || !c.active) return false;
      if (curCat !== 'All' && p.cat !== curCat) return false;
      if (s.size && !p.variants.some((v) => v.size === s.size && v.stock > 0)) return false;
      if (qv) {
        const hay = (
          p.name +
          ' ' +
          (DD.km.pn[p.id] || '') +
          ' ' +
          p.variants.map((v) => v.sku).join(' ') +
          ' ' +
          c.en +
          ' ' +
          c.km
        ).toLowerCase();
        if (hay.indexOf(qv) < 0) return false;
      }
      return true;
    });
    if (s.sort === 'low') list = list.slice().sort((a, b) => a.price - b.price);
    else if (s.sort === 'high') list = list.slice().sort((a, b) => b.price - a.price);
    else if (s.sort === 'az') list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    else list = list.slice().sort((a, b) => a.id - b.id);
    const quickFor = (p) => () => {
      const cols = colorsOf(p).filter((c) => p.variants.some((v) => v.color === c && v.stock > 0)),
        pick = (s.cardCol || {})[p.id],
        col = cols.indexOf(pick) >= 0 ? pick : cols[0];
      const v =
        this.SIZES.map((z) => p.variants.find((x) => x.color === col && x.size === z && x.stock > 0)).find(
          Boolean
        ) || p.variants.find((x) => x.stock > 0);
      if (!v) return;
      set(pushLine(v.sku, 1, v.stock));
      self.flyToCart();
      self.flash(D.fn.tAdded(pnOf(p), v.size, D.col[v.color] || v.color), 'ok', 'cart', 3600);
    };
    const shown = list.map((p) => {
      const tot = this.stockOf(p),
        w = wished(p.id),
        cols = colorsOf(p).filter((c) => p.variants.some((v) => v.color === c && v.stock > 0));
      const ccol = (s.cardCol || {})[p.id] || cols[0] || colorsOf(p)[0];
      return Object.assign(vmP(p, ccol), {
        img2: (p.images && p.images[1]) || '',
        hasImg2: !!(p.images && p.images[1]),
        swatches: (cols.length ? cols : colorsOf(p)).map((c) => ({
          hex: this.C[c],
          cls: c === ccol ? 'on' : '',
          label: D.col[c] || c,
          pick: () =>
            set({
              cardCol: Object.assign({}, s.cardCol || {}, {
                [p.id]: c,
              }),
            }),
        })),
        viewLabel: D.fn.view(pnOf(p)),
        low: tot <= 5,
        stockLabel: D.fn.stock(tot),
        dots: (cols.length ? cols : colorsOf(p)).map((c) => ({
          hex: this.C[c],
        })),
        canQuick: tot > 0,
        quick: quickFor(p),
        quickLabel: D.fn.quickL(pnOf(p)),
        open: openProduct(p),
        wished: w,
        heartCls: w ? 'on' : '',
        wishLabel: w ? D.fn.wishOff(pnOf(p)) : D.fn.wishOn(pnOf(p)),
        toggleWish: toggleWish(p.id),
      });
    });
    const sel = s.products.find((p) => p.id === s.pid);
    const pmOpen = !!sel && isStore;
    const blankG = {
      img: '',
      hasImg: false,
      vb: '0 0 200 240',
      tf: 'translate(0 0)',
      sw: '2',
      path: '',
      detail: '',
      hex: '#F2C6D4',
      on: false,
      cls: '',
      label: '',
      pick: () => {},
    };
    let pm = {
      name: '',
      cat: '',
      price: '',
      desc: '',
      stars: '',
      ratingText: '',
      reviewCount: 0,
      noReviews: true,
      heartCls: '',
      wished: false,
      wishLabel: '',
      toggleWish: () => {},
      variantLine: '',
      soldOut: false,
      cta: '',
    };
    let gal = blankG,
      gthumbs = [],
      pmColors = [],
      pmSizes = [],
      pmReviews = [],
      sgCells = [],
      selColorName = '';
    let selVar = null,
      selColor = '';
    if (sel) {
      const cols = colorsOf(sel);
      selColor = cols.indexOf(s.selColor) >= 0 ? s.selColor : cols[0];
      selColorName = D.col[selColor] || selColor;
      selVar = s.selSize ? sel.variants.find((v) => v.size === s.selSize && v.color === selColor) : null;
      const tot = this.stockOf(sel),
        revs = s.reviews.filter(
          (r) =>
            r.pid === sel.id &&
            (r.status === 'published' || (isCustomer && r.by === 'me' && r.status === 'pending'))
        ),
        a = avg(sel.id),
        w = wished(sel.id),
        base = vmP(sel, selColor);
      pm = Object.assign(base, {
        desc: (isKm && D.pd && D.pd[sel.id]) || sel.desc,
        soldOut: tot <= 0,
        cta: tot <= 0 ? D.fn.soldOut : D.fn.addCta,
        stars: stars(a),
        ratingText: D.fn.ratingText(a, revs.length),
        reviewCount: revs.length,
        noReviews: revs.length === 0,
        wished: w,
        heartCls: w ? 'on' : '',
        wishLabel: w ? D.fn.wishOff(pnOf(sel)) : D.fn.wishOn(pnOf(sel)),
        toggleWish: toggleWish(sel.id),
        variantLine: selVar ? D.fn.variantLine(selVar.sku, selVar.stock) : D.ui.pickSize,
      });
      const names = isKm ? ['ផ្នែកខាងមុខ', 'ផ្នែកខាងក្រោយ', 'លម្អិត'] : ['Front', 'Back', 'Detail'];
      const views = [
        {
          vb: '0 0 200 240',
          tf: 'translate(0 0)',
          sw: '2',
        },
        {
          vb: '0 0 200 240',
          tf: 'translate(200 0) scale(-1 1)',
          sw: '2',
        },
        {
          vb: '44 20 112 134',
          tf: 'translate(0 0)',
          sw: '1.4',
        },
      ];
      const imgs = sel.images || [];
      if (imgs.length) {
        views.length = 0;
        imgs.forEach(() =>
          views.push({
            vb: '0 0 200 240',
            tf: 'translate(0 0)',
            sw: '2',
          })
        );
      }
      const gvI = Math.min(s.gv, views.length - 1);
      gthumbs = views.map((v, i) =>
        Object.assign({}, v, {
          img: imgs[i] || '',
          hasImg: !!imgs[i],
          path: base.path,
          detail: base.detail,
          hex: base.hex,
          on: i === gvI,
          cls: i === gvI ? 'on' : '',
          label: imgs.length ? (isKm ? 'រូបភាព ' : 'Photo ') + (i + 1) : names[i],
          pick: () =>
            set({
              gv: i,
            }),
        })
      );
      gal = gthumbs[gvI];
      pmColors = cols.map((c) => ({
        name: c,
        label: D.col[c] || c,
        hex: this.C[c],
        on: selColor === c,
        ring:
          selColor === c
            ? 'box-shadow:0 0 0 3px #fff,0 0 0 5px #2D2628'
            : 'box-shadow:inset 0 0 0 1px rgba(45,38,40,.25)',
        pick: () =>
          set({
            selColor: c,
          }),
      }));
      pmSizes = this.SIZES.filter((z) => sel.variants.some((v) => v.size === z)).map((z) => {
        const v = sel.variants.find((x) => x.size === z && x.color === selColor),
          st = v ? v.stock : 0;
        return {
          label: z,
          on: s.selSize === z,
          off: st <= 0,
          cls: (s.selSize === z ? 'on' : '') + (st <= 0 ? ' off' : ''),
          pick: () => {
            if (st > 0)
              set({
                selSize: z,
                sizeErr: false,
              });
          },
        };
      });
      pmReviews = revs.map((r) => ({
        name: r.name,
        text: r.text,
        stars: stars(r.rating),
        label: D.fn.starsLabel(r.rating),
        mine: isCustomer && r.by === 'me',
        pendTag: r.status === 'pending',
        del: () => {
          set({
            reviews: removeReview(s.reviews, r.id),
          });
          self.flash(A.x.us.myRevDeleted, 'ok');
        },
      }));
      const sg = this.SG[sel.cat];
      if (sg) {
        sgCells = [
          {
            t: D.meas.size,
            cls: 'h',
          },
        ].concat(
          sg.h.map((h) => ({
            t: D.meas[h] + ' (cm)',
            cls: 'h',
          }))
        );
        this.SIZES.forEach((z) => {
          sgCells.push({
            t: z,
            cls: '',
          });
          sg.rows[z].forEach((n) =>
            sgCells.push({
              t: String(n),
              cls: '',
            })
          );
        });
      }
    }
    const pushLine = (sku, add, cap) => {
      const key = isCustomer ? 'custCart' : 'guestCart',
        cart = s[key].slice();
      const i = cart.findIndex((l) => l.sku === sku),
        q = Math.min((i >= 0 ? cart[i].qty : 0) + add, cap, 10);
      if (i >= 0)
        cart[i] = Object.assign({}, cart[i], {
          qty: q,
        });
      else
        cart.push({
          sku,
          qty: q,
        });
      return {
        [key]: cart,
      };
    };
    const addToCart = () => {
      if (!sel) return;
      if (!selVar || selVar.stock <= 0) {
        set({
          sizeErr: true,
        });
        return;
      }
      self.flyToCart();
      set(
        Object.assign(pushLine(selVar.sku, s.qty, selVar.stock), {
          pid: null,
        })
      );
      self.flash(
        D.fn.tAdded(pnOf(sel), selVar.size, D.col[selVar.color] || selVar.color),
        'ok',
        'cart',
        3600
      );
    };
    const cartKey = isGuest ? 'guestCart' : 'custCart';
    const lines = [];
    s[cartKey].forEach((l) => {
      const f = this.findVar(l.sku);
      if (f)
        lines.push({
          l,
          p: f.p,
          v: f.v,
        });
    });
    const count = lines.reduce((a, x) => a + x.l.qty, 0),
      subtotal = lines.reduce((a, x) => a + x.l.qty * x.p.price, 0);
    const rateFee = (prov) => {
      const r = s.rates.find((x) => x.en === prov);
      return r ? r.fee : 0;
    };
    const isProvCo = s.co.dest === 'prov';
    const shipFee =
      lines.length === 0
        ? 0
        : isProvCo
          ? rateFee('Other provinces')
          : subtotal >= s.freeThr
            ? 0
            : rateFee('Phnom Penh');
    const total = subtotal + shipFee;
    const cartLines = lines.map((x) => {
      const setQty = (q) => () =>
        set({
          [cartKey]: s[cartKey]
            .map((c) =>
              c.sku === x.l.sku
                ? Object.assign({}, c, {
                    qty: q,
                  })
                : c
            )
            .filter((c) => c.qty > 0),
        });
      const vl = vmP(x.p, x.v.color);
      return Object.assign(vl, {
        meta: D.fn.meta(x.v.size, D.col[x.v.color] || x.v.color),
        sku: x.v.sku,
        qty: x.l.qty,
        totalText: fmt(x.l.qty * x.p.price),
        decLabel: D.fn.decL(vl.name),
        incLabel: D.fn.incL(vl.name),
        eachText: A.x.each(fmt(x.p.price)),
        later: () => {
          set({
            [cartKey]: s[cartKey].filter((c) => c.sku !== x.l.sku),
            wish: s.wish.indexOf(x.p.id) >= 0 ? s.wish : s.wish.concat([x.p.id]),
          });
          self.flash(A.x.savedLater(vl.name), 'ok');
        },
        removeLabel: D.fn.remL(vl.name),
        dec: setQty(x.l.qty - 1),
        inc: setQty(Math.min(x.l.qty + 1, x.v.stock, 10)),
        remove: () => {
          set({
            [cartKey]: s[cartKey].filter((c) => c.sku !== x.l.sku),
          });
          self.flash(D.fn.remDone(vl.name), 'ok');
        },
      });
    });
    const need = Math.max(0, s.freeThr - subtotal);
    const toCheckout = () => {
      if (isGuest) {
        openAuth('login', D.ui.noteCheckout, 'checkout');
        return;
      }
      set({
        step: 'form',
        co: coPrefill(s.prof, s.co),
        coErr: '',
      });
    };
    const payIds = ['khqr', 'aba'].filter((k) => s.payOn[k]);
    const payId = payIds.indexOf(s.co.pay) >= 0 ? s.co.pay : payIds[0] || 'khqr';
    const payOpts = payIds.map((k) => ({
      label: D.pay[k].t,
      desc: D.pay[k].d,
      on: payId === k,
      cls: payId === k ? 'on' : '',
      pick: () =>
        set({
          co: Object.assign({}, s.co, {
            pay: k,
          }),
        }),
    }));
    const PPB = {
      la0: 11.45,
      la1: 11.7,
      ln0: 104.76,
      ln1: 105.05,
    };
    const inPP = (la, ln) => la >= PPB.la0 && la <= PPB.la1 && ln >= PPB.ln0 && ln <= PPB.ln1;
    const nearDist = (la, ln) => {
      let best = DIST[0],
        bd = 1e9;
      DIST.forEach((d) => {
        const q = (d.lat - la) * (d.lat - la) + (d.lng - ln) * (d.lng - ln);
        if (q < bd) {
          bd = q;
          best = d;
        }
      });
      return best.id;
    };
    const mapUrlOf = (la, ln) => 'https://www.google.com/maps?q=' + la.toFixed(6) + ',' + ln.toFixed(6);
    const parseMapLink = (raw) => {
      let t = String(raw || '').trim();
      if (!t) return null;
      try {
        t = decodeURIComponent(t);
      } catch (e) {}
      const n = '(-?\\d{1,3}\\.\\d+)';
      const pats = [
        new RegExp('@' + n + ',' + n),
        new RegExp('!3d' + n + '!4d' + n),
        new RegExp('[?&](?:q|ll|query|center|destination|daddr|sll)=' + n + ',\\s*' + n),
        new RegExp('^\\s*' + n + '\\s*[,\\s]\\s*' + n + '\\s*$'),
      ];
      for (let i = 0; i < pats.length; i++) {
        const m = pats[i].exec(t);
        if (m)
          return {
            la: parseFloat(m[1]),
            ln: parseFloat(m[2]),
          };
      }
      return null;
    };
    const updCo = (p) =>
      this.setState((st) => ({
        co: Object.assign({}, st.co, p),
        coErr: '',
      }));
    const updEp = (p) =>
      this.setState((st) => ({
        ep: Object.assign({}, st.ep || {}, p, {
          err: '',
        }),
      }));
    const detectLoc = (upd) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        upd({
          geo: 'na',
        });
        return;
      }
      upd({
        geo: 'busy',
      });
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const la = pos.coords.latitude,
            ln = pos.coords.longitude;
          if (inPP(la, ln))
            upd({
              lat: la,
              lng: ln,
              src: 'gps',
              geo: '',
              link: '',
            });
          else
            upd({
              lat: null,
              lng: null,
              src: '',
              geo: 'out',
            });
        },
        () =>
          upd({
            geo: 'denied',
          }),
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    };
    const applyLinkLoc = (upd, getLink) => {
      const p = parseMapLink(getLink());
      if (!p) {
        upd({
          geo: 'badlink',
        });
        return;
      }
      if (!inPP(p.la, p.ln)) {
        upd({
          lat: null,
          lng: null,
          src: '',
          geo: 'out',
        });
        return;
      }
      upd({
        lat: p.la,
        lng: p.ln,
        src: 'link',
        geo: '',
      });
    };
    const locVm = (o, upd, getO, withSaved) => {
      const has = typeof o.lat === 'number',
        geo = o.geo || '';
      const msgMap = {
        busy: D.ui.locBusy,
        out: D.ui.locOut,
        denied: D.ui.locDenied,
        na: D.ui.locNA,
        badlink: D.ui.locBadLink,
      };
      const msg = msgMap[geo] || (has ? D.ui.locOk : '');
      const x = has ? ((o.lng - PPB.ln0) / (PPB.ln1 - PPB.ln0)) * 300 : 0,
        y = has ? ((PPB.la1 - o.lat) / (PPB.la1 - PPB.la0)) * 150 : 0;
      return {
        has,
        busy: geo === 'busy',
        msg,
        hasMsg: !!msg,
        cls: geo === 'busy' ? '' : geo ? 'bad' : 'ok',
        pinT: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')',
        pinText: has ? o.lat.toFixed(5) + ', ' + o.lng.toFixed(5) : '',
        mapUrl: has ? mapUrlOf(o.lat, o.lng) : '#',
        srcText:
          {
            gps: D.ui.locSrcGps,
            link: D.ui.locSrcLink,
            saved: D.ui.locSrcSaved,
          }[o.src] || '',
        linkVal: o.link || '',
        note: o.note || '',
        onLink: (e) =>
          upd({
            link: e.target.value,
            geo: '',
          }),
        onNote: (e) =>
          upd({
            note: e.target.value,
          }),
        detect: () => detectLoc(upd),
        applyLink: () => applyLinkLoc(upd, () => getO().link || ''),
        clear: () =>
          upd({
            lat: null,
            lng: null,
            src: '',
            geo: '',
            link: '',
          }),
        hasSaved: !!withSaved && !!s.prof.loc,
        useSaved: () => {
          const l = s.prof.loc;
          if (l)
            upd({
              lat: l.lat,
              lng: l.lng,
              src: 'saved',
              geo: '',
              link: '',
            });
        },
      };
    };
    const cl = locVm(s.co, updCo, () => this.state.co, true);
    const savedChips = s.addrs
      .filter((a) => typeof a.lat === 'number')
      .map((a) => {
        const on = s.co.lat === a.lat && s.co.lng === a.lng;
        return {
          label: a.label,
          on,
          cls: on ? 'on' : '',
          pick: () =>
            updCo({
              lat: a.lat,
              lng: a.lng,
              src: 'saved',
              geo: '',
              link: '',
              note: a.line,
            }),
        };
      });
    const needFail = (e) => {
      set({
        coErr: e,
      });
      setTimeout(() => {
        try {
          const el = document.querySelector('.drawerbody .err');
          if (el && el.scrollIntoView)
            el.scrollIntoView({
              block: 'center',
              behavior: 'smooth',
            });
        } catch (x) {}
      }, 80);
    };
    const checkReady = (needLoc) => {
      if (lines.length === 0) return 'empty';
      if (lines.some((x) => x.l.qty > x.v.stock)) return 'stock';
      if (!s.prof.name.trim() || ((s.prof.phone || '').trim() && !validPhone(s.prof.phone))) return 'phone';
      if (needLoc && s.co.dest === 'prov') {
        if ((s.co.prov || '').trim().length < 2 || (s.co.branch || '').trim().length < 3) return 'needProv';
        return '';
      }
      if (needLoc && (typeof s.co.lat !== 'number' || !inPP(s.co.lat, s.co.lng))) return 'needLoc';
      return '';
    };
    const toPay = () => {
      const e = checkReady(true);
      if (e === 'empty') return;
      if (e) {
        needFail(e);
        return;
      }
      set({
        step: 'pay2',
        coErr: '',
      });
    };
    if (s.confettiAt && s.confettiAt !== this._cfAt) {
      this._cfAt = s.confettiAt;
      setTimeout(() => self.confetti(), 60);
    }
    const confirmPay = () => {
      const co = s.co,
        pf = s.prof,
        e = checkReady(true);
      if (e === 'empty') return;
      if (e) {
        needFail(e);
        return;
      }
      const id = '#' + s.nextOrd,
        prov = co.dest === 'prov',
        la = co.lat,
        ln = co.lng;
      const where = prov
        ? {
            dest: 'prov',
            province: 'Other provinces',
            district: co.prov.trim(),
            pin: '',
            mapUrl: '',
            locSrc: '',
            address: co.branch.trim(),
          }
        : {
            dest: 'pp',
            province: 'Phnom Penh',
            district: nearDist(la, ln),
            pin: la.toFixed(5) + ', ' + ln.toFixed(5),
            mapUrl: mapUrlOf(la, ln),
            locSrc: co.src,
            address: (co.note || '').trim() || 'Shared location pin',
          };
      const order = Object.assign(
        {
          id,
          mine: true,
          customer: pf.name.trim(),
          phone: pf.phone.trim(),
          date: this.TODAY,
          lines: lines.map((x) => ({
            sku: x.v.sku,
            pid: x.p.id,
            size: x.v.size,
            color: x.v.color,
            qty: x.l.qty,
            price: x.p.price,
          })),
          fulfil: 'delivery',
          note: '',
          pay: payId,
          paid: true,
          dreq: true,
          status: 'PACKING',
          tracking: '',
          reservedUntil: null,
          ship: shipFee,
          subtotal,
          total,
          history: [
            {
              st: 'PACKING',
              at: this.stamp(),
            },
          ],
        },
        where
      );
      const products = s.products.map((p) => {
        const hit = lines.filter((x) => x.p.id === p.id);
        if (!hit.length) return p;
        return Object.assign({}, p, {
          variants: p.variants.map((v) => {
            const q = hit.filter((x) => x.v.sku === v.sku).reduce((a, x) => a + x.l.qty, 0);
            return q
              ? Object.assign({}, v, {
                  stock: Math.max(0, v.stock - q),
                })
              : v;
          }),
        });
      });
      set({
        orders: [order].concat(s.orders),
        products,
        custCart: [],
        step: 'done',
        confettiAt: Date.now(),
        payOrderId: id,
        placed: id,
        nextOrd: s.nextOrd + 1,
        coErr: '',
        co: Object.assign({}, s.co, {
          lat: null,
          lng: null,
          src: '',
          link: '',
          geo: '',
          dest: 'pp',
          prov: '',
          branch: '',
        }),
        notes: [
          {
            id: s.nextNote,
            k: 'placed',
            oid: id,
            st: '',
            read: false,
            at: 'Dec 8',
          },
          {
            id: s.nextNote + 1,
            k: 'paid',
            oid: id,
            st: '',
            read: false,
            at: 'Dec 8',
          },
        ].concat(s.notes),
        nextNote: s.nextNote + 2,
      });
    };
    const po = s.orders.find((o) => o.id === s.payOrderId);
    const poDone = s.orders.find((o) => o.id === s.placed);
    const payActive = !!po && po.status === 'PENDING_PAYMENT',
      payExpired = !!po && po.status === 'CANCELLED';
    if (po && !this._qr) this._qr = {};
    const qrPath = po ? (this._qr[po.id] = this._qr[po.id] || this.qrPath(po.id)) : '';
    const simulatePaid = () => {
      if (!po) return;
      set({
        orders: this.setStatus(s.orders, po.id, 'PACKING', {
          paid: true,
          reservedUntil: null,
        }),
        step: 'done',
        confettiAt: Date.now(),
        placed: po.id,
        notes: [
          {
            id: s.nextNote,
            k: 'paid',
            oid: po.id,
            st: '',
            read: false,
            at: 'Dec 8',
          },
        ].concat(s.notes),
        nextNote: s.nextNote + 1,
      });
    };
    const auth = s.auth || {
      mode: 'login',
      email: '',
      pw: '',
      name: '',
      err: '',
      note: '',
      after: '',
    };
    const authOpen = !!s.auth && isStore,
      am = auth.mode;
    const withBusy = (fn) => {
      set({
        auth: Object.assign({}, s.auth, {
          busy: true,
          err: '',
        }),
      });
      const d = this.authDelay == null ? AUTH_DELAY_MS : this.authDelay;
      if (!d) {
        fn();
        return;
      }
      setTimeout(() => {
        if (this.state.auth)
          this.setState((st) => ({
            auth: st.auth
              ? Object.assign({}, st.auth, {
                  busy: false,
                })
              : null,
          }));
        fn();
      }, d);
    };
    const upAuth = (patch) =>
      set({
        auth: Object.assign({}, s.auth, patch, {
          err: '',
        }),
      });
    const failAuth = (k) =>
      set({
        auth: Object.assign({}, s.auth, {
          err: k,
        }),
      });
    const sendOtp = (mode) => {
      const code = generateOtp();
      try {
        console.log('[The Little Closet demo] OTP for ' + (s.auth && s.auth.email) + ': ' + code);
      } catch (e) {}
      set({
        auth: Object.assign({}, this.state.auth, {
          mode,
          otp: code,
          otpExp: Date.now() + OTP_TTL_MS,
          tries: 0,
          otpIn: '',
          err: '',
        }),
      });
    };
    const okEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((e || '').trim());
    const OT = A.x.otp;
    const titles = {
      admin: [A.x.pf.adminT, A.x.pf.adminS],
      otp: [OT.tOtp, OT.sOtp],
      newpw: [OT.tNew, OT.sNew],
      login: [D.ui.tLogin, D.ui.sLogin],
      register: [D.ui.tReg, D.ui.sReg],
      verify: [D.ui.tVerify, D.ui.sVerify],
      forgot: [D.ui.tForgot, D.ui.sForgot],
      sent: [D.ui.tSent, D.ui.sSent],
    };
    const pageAccount = isCustomer && s.page === 'account',
      pageProfile = isCustomer && s.page === 'profile',
      pageEditP = isCustomer && s.page === 'editprofile' && !!s.ep,
      pageShop = isStore && !pageAccount && !pageEditP && !pageProfile;
    const hidOrd = s.hiddenOrders || [];
    const myPaid = s.orders.filter((o) => o.mine && o.paid && o.status !== 'PENDING_PAYMENT');
    const myOrdersRaw = s.showHidden ? myPaid : myPaid.filter((o) => hidOrd.indexOf(o.id) < 0);
    const nHidden = myPaid.filter((o) => hidOrd.indexOf(o.id) >= 0).length;
    const ckey = isCustomer ? 'custCart' : 'guestCart';
    const saveToCart = (o) => {
      let cart = s[ckey].slice(),
        n = 0;
      o.lines.forEach((l) => {
        const f = this.findVar(l.sku);
        if (!f || f.v.stock <= 0) return;
        const ex = cart.find((c) => c.sku === l.sku);
        const q = Math.min((ex ? ex.qty : 0) + l.qty, f.v.stock, 10);
        if (ex)
          cart = cart.map((c) =>
            c.sku === l.sku
              ? Object.assign({}, c, {
                  qty: q,
                })
              : c
          );
        else
          cart.push({
            sku: l.sku,
            qty: q,
          });
        n++;
      });
      if (!n) {
        self.flash(A.x.noStock, 'warn');
        return;
      }
      set({
        [ckey]: cart,
      });
      self.flash(A.x.savedCart(n), 'ok');
    };
    const pendCount = myOrdersRaw.filter((o) => o.status === 'PENDING_PAYMENT').length;
    const acctNav = [
      {
        label: D.ui.tabOrders,
        id: 'orders',
        count: pendCount,
      },
      {
        label: D.ui.tabWishlist,
        id: 'wish',
        count: s.wish.length,
      },
      {
        label: D.ui.tabAddresses,
        id: 'addr',
        count: 0,
      },
      {
        label: D.ui.profile,
        id: 'profile',
        count: 0,
      },
    ].map((n) => ({
      label: n.label,
      cls: s.acctTab === n.id ? 'on' : '',
      cur: s.acctTab === n.id ? 'page' : 'false',
      hasCount: n.count > 0,
      count: n.count,
      go: () => {
        if (n.id === 'profile') {
          set({
            page: 'profile',
          });
          pgTop();
        } else
          set({
            acctTab: n.id,
          });
      },
    }));
    const stNote = isKm
      ? {
          CANCELLED: 'ការបញ្ជាទិញនេះត្រូវបានលុបចោល ហើយទំនិញត្រូវបានដោះលែង។',
          RETURN_REQUESTED: 'យើងបានទទួលសំណើប្រគល់ទំនិញរបស់អ្នក។ ក្រុមការងារនឹងពិនិត្យ និងសងប្រាក់វិញ។',
          REFUNDED: 'ការបញ្ជាទិញនេះត្រូវបានសងប្រាក់វិញរួចរាល់។',
        }
      : {
          CANCELLED: 'This order was cancelled and the items were released.',
          RETURN_REQUESTED: 'We received your return request. Our team will review it and issue your refund.',
          REFUNDED: 'This order has been refunded.',
        };
    const myOrders = myOrdersRaw.map((o) => {
      const idx =
        o.status === 'DELIVERED' ? 4 : this.STAGES.indexOf(o.status) >= 0 ? this.STAGES.indexOf(o.status) : 4;
      const pend = o.status === 'PENDING_PAYMENT';
      return {
        id: o.id,
        date: o.date,
        statusLabel: D.st[o.status],
        stCls: 'st-' + o.status,
        totalText: fmt(o.total, true),
        payText: D.fn.orderPayText(D.pay[o.pay].t, o.paid),
        provText: place(o) + ' · ' + o.address,
        locLine: o.address + ', ' + place(o),
        hasNote: !!o.note,
        dnote: o.note || '',
        dlvLabel: D.ui.dlv[dlvOf(o.status)[0]],
        dlvCls: dlvOf(o.status)[1],
        lines: o.lines.map((l) => {
          const p = s.products.find((x) => x.id === l.pid);
          const pn = p ? pnOf(p) : l.sku;
          return Object.assign(vmP(p || s.products[0], l.color), {
            name: pn,
            meta: D.fn.meta(l.size, D.col[l.color] || l.color) + ' · ×' + l.qty,
            priceText: fmt(l.price * l.qty),
            canReview: o.status === 'DELIVERED' && !s.reviews.some((r) => r.by === 'me' && r.pid === l.pid),
            review: () =>
              set({
                rv: {
                  pid: l.pid,
                  oid: o.id,
                  rating: 0,
                  text: '',
                  err: false,
                  name: pn,
                },
              }),
          });
        }),
        roadCls: 'r-' + (o.status === 'DELIVERED' ? 'done' : o.status === 'SHIPPED' ? 'ship' : 'prep'),
        roadTxt:
          o.status === 'DELIVERED' ? A.x.an.rDone : o.status === 'SHIPPED' ? A.x.an.rShip : A.x.an.rPrep,
        showRoad: ['PACKING', 'PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED'].indexOf(o.status) >= 0,
        steps: trackSteps(o),
        tgCls: o.status === 'CANCELLED' ? 'one' : '',
        showTl: o.status !== 'CANCELLED',
        timeline: this.STAGES.map((st, i) => ({
          label: D.st[st],
          cls: idx === 4 || i < idx ? 'done' : i === idx ? 'cur' : '',
        })),
        note: !!stNote[o.status],
        noteText: stNote[o.status] || '',
        hasTracking: !!o.tracking,
        tracking: o.tracking,
        saveCart: () => saveToCart(o),
        canHide: ['DELIVERED', 'CANCELLED', 'REFUNDED'].indexOf(o.status) >= 0 && hidOrd.indexOf(o.id) < 0,
        hideLabel: A.x.hideOrd(o.id),
        hide: () => {
          set({
            hiddenOrders: hidOrd.concat([o.id]),
          });
          self.flash(A.x.hidOrd(o.id), 'ok');
        },
        hasMap: !!o.mapUrl,
        mapUrl: o.mapUrl || '#',
        canReturn: o.status === 'DELIVERED',
        requestReturn: () => {
          set({
            orders: this.setStatus(s.orders, o.id, 'RETURN_REQUESTED'),
            notes: [
              {
                id: s.nextNote,
                k: 'status',
                oid: o.id,
                st: 'RETURN_REQUESTED',
                read: false,
                at: 'Dec 8',
              },
            ].concat(s.notes),
            nextNote: s.nextNote + 1,
          });
          self.flash(D.fn.tReturn(o.id));
        },
      };
    });
    const wishItems = s.wish
      .map((id) => s.products.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) =>
        Object.assign(vmP(p), {
          viewLabel: D.fn.view(pnOf(p)),
          open: openProduct(p),
          remLabel: D.fn.remL(pnOf(p)),
          remove: () => {
            set({
              wish: s.wish.filter((x) => x !== p.id),
            });
            self.flash(D.fn.wRemDone(pnOf(p)), 'ok');
          },
        })
      );
    const addrsVm = s.addrs.map((a) => ({
      label: a.label,
      line: a.line,
      locText: typeof a.lat === 'number' ? a.lat.toFixed(5) + ', ' + a.lng.toFixed(5) : '',
      isDef: a.def,
      notDef: !a.def,
      defCls: a.def ? 'def' : '',
      isHome: /home|ផ្ទះ/i.test(a.label || ''),
      notHome: !/home|ផ្ទះ/i.test(a.label || ''),
      makeDef: () =>
        set({
          addrs: s.addrs.map((x) =>
            Object.assign({}, x, {
              def: x.id === a.id,
            })
          ),
        }),
      remove: () =>
        set({
          addrs: s.addrs.filter((x) => x.id !== a.id),
        }),
    }));
    const setNA = (k) => (e) =>
      set({
        newAddr: Object.assign({}, s.newAddr, {
          [k]: e.target.value,
        }),
        addrErr: '',
      });
    const ep = s.ep || {
      name: '',
      phone: '',
      lat: null,
      lng: null,
      src: '',
      link: '',
      geo: '',
      note: '',
      err: '',
    };
    const epErrKey = ep.err;
    const epErrText =
      epErrKey === 'name'
        ? D.ui.epName
        : epErrKey === 'phone'
          ? D.ui.epPhone
          : epErrKey === 'outside'
            ? D.ui.locOut
            : epErrKey === 'badlink'
              ? D.ui.locBadLink
              : epErrKey === 'busy'
                ? D.ui.locBusy
                : '';
    const el = locVm(ep, updEp, () => this.state.ep || {}, false);
    const pgTop = () => {
      try {
        window.scrollTo({
          top: 0,
        });
      } catch (x) {}
    };
    const openEp = () => {
      set({
        ep: {
          name: s.prof.name,
          phone: s.prof.phone,
          lat: s.prof.loc ? s.prof.loc.lat : null,
          lng: s.prof.loc ? s.prof.loc.lng : null,
          src: s.prof.loc ? 'saved' : '',
          link: '',
          geo: '',
          note: s.prof.note || '',
          err: '',
        },
        page: 'editprofile',
        epBack: s.cartOpen ? 'checkout' : 'account',
        cartOpen: false,
        menuOpen: false,
        searchOpen: false,
        notesOpen: false,
      });
      pgTop();
    };
    const setEp = (k) => (e) =>
      updEp({
        [k]: e.target.value,
      });
    const epLeave = (saved) => {
      if (s.epBack === 'checkout')
        set({
          page: 'shop',
          ep: null,
          cartOpen: true,
          step: 'form',
        });
      else
        set({
          page: 'profile',
          ep: null,
        });
      pgTop();
    };
    const saveEp = () => {
      const e = s.ep;
      if (!e) return;
      const bad = (err) =>
        set({
          ep: Object.assign({}, e, {
            err,
          }),
        });
      if (!e.name.trim()) {
        bad('name');
        return;
      }
      if ((e.phone || '').trim() && !validPhone(e.phone)) {
        bad('phone');
        return;
      }
      if (e.geo === 'out') {
        bad('outside');
        return;
      }
      if (e.geo === 'badlink') {
        bad('badlink');
        return;
      }
      if (e.geo === 'busy') {
        bad('busy');
        return;
      }
      const loc =
        typeof e.lat === 'number' && inPP(e.lat, e.lng)
          ? {
              lat: e.lat,
              lng: e.lng,
              src: e.src || 'saved',
            }
          : null;
      const prof = Object.assign({}, s.prof, {
        name: e.name.trim(),
        phone: e.phone.trim(),
        note: (e.note || '').trim(),
        loc,
      });
      set({
        prof,
        co: Object.assign({}, s.co, {
          note: prof.note,
        }),
        coErr: '',
      });
      self.flash(D.fn.tProfile, 'ok');
      epLeave(true);
    };
    const profLocText = s.prof.loc ? s.prof.loc.lat.toFixed(5) + ', ' + s.prof.loc.lng.toFixed(5) : D.ui.none;
    const pageEdit = isCustomer && s.page === 'editprofile' && !!s.ep;
    const rv = s.rv || {
      pid: 0,
      oid: '',
      rating: 0,
      text: '',
      err: false,
      name: '',
    };
    const rateBtns = [1, 2, 3, 4, 5].map((n) => ({
      cls: rv.rating >= n ? 'on' : '',
      on: rv.rating === n,
      label: D.fn.starsLabel(n),
      pick: () =>
        set({
          rv: Object.assign({}, s.rv, {
            rating: n,
            err: false,
          }),
        }),
    }));
    const submitReview = () => {
      if (!(rv.rating > 0) || rv.text.trim().length < 3) {
        set({
          rv: Object.assign({}, s.rv, {
            err: true,
          }),
        });
        return;
      }
      set({
        reviews: s.reviews.concat([
          {
            id: s.nextRev,
            pid: rv.pid,
            name: s.prof.name,
            rating: rv.rating,
            text: rv.text.trim(),
            status: 'pending',
            by: 'me',
          },
        ]),
        nextRev: s.nextRev + 1,
        rv: null,
      });
      self.flash(D.fn.tReview, 'ok');
    };
    const STORE_DEF = {
      en: [
        'Store info',
        'The Little Closet is an online boutique in Phnom Penh. We deliver across all 14 khans to your shared live location, and send flat-rate courier parcels to other provinces.\n\nOpening hours: 9:00 to 20:00, every day.\nContact: message us on Telegram or Facebook.',
      ],
      km: [
        'ព័ត៌មានហាង',
        'The Little Closet ជាហាងអនឡាញនៅភ្នំពេញ។ យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌ ទៅទីតាំងដែលអ្នកចែករំលែក ហើយផ្ញើតាមក្រុមហ៊ុនដឹកជញ្ជូនទៅខេត្តផ្សេងៗតាមអត្រាថេរ។\n\nម៉ោងបើក៖ ៩:០០ ដល់ ២០:០០ រៀងរាល់ថ្ងៃ។\nទំនាក់ទំនង៖ ផ្ញើសារមកយើងតាម Telegram ឬ Facebook។',
      ],
    };
    const pageTitle = (p, l) => {
      const v = l === 'km' ? p.tkm : p.ten;
      if (v) return v;
      if (p.key === 'store') return STORE_DEF[l][0];
      return p.key ? DD[l].polTitle[p.key] || '' : '';
    };
    const pageBody = (p, l) => {
      const v = l === 'km' ? p.bkm : p.ben;
      if (v) return v;
      if (p.key === 'store') return STORE_DEF[l][1];
      const po = p.key && s.policies[p.key];
      return po ? (l === 'km' && po.km ? po.km : po.en) : '';
    };
    const polPage = s.policyKey
      ? s.pages.find((p) => 'p' + p.id === s.policyKey || p.key === s.policyKey)
      : null;
    const pol = polPage && polPage.visible ? polPage : null;
    const policyText = pol ? pageBody(pol, s.lang) || pageBody(pol, 'en') : '';
    const footPages = s.pages
      .filter((p) => p.visible)
      .map((p) => ({
        label: pageTitle(p, s.lang) || pageTitle(p, 'en'),
        open: () =>
          set({
            policyKey: 'p' + p.id,
          }),
      }));
    const unread = s.notes.filter((n) => !n.read).length;
    const noteList = s.notes.map((n) => ({
      cls: n.read ? '' : 'unread',
      text: D.fn.note(n.k, n.oid, D.st[n.st] || ''),
      when: n.at,
    }));
    const closeNotes = () =>
      set({
        notesOpen: false,
        notes: s.notes.map((n) =>
          Object.assign({}, n, {
            read: true,
          })
        ),
      });
    const POSES = {
      1: '--w:86;--l:7;--t:19.5;--f:-1',
      2: '--w:130;--l:7;--t:14;--f:-1',
      3: '--w:150;--l:-14;--t:-66;--f:1',
      4: '--w:94;--l:3;--t:9.4;--f:1',
      5: '--w:112;--l:-23;--t:16;--f:1',
    };
    const slideCap = (sl, l) => {
      const v = l === 'km' ? sl.km : sl.en;
      if (v) return v;
      const sf = s.site[l] || {};
      return sl.key ? sf['cap' + sl.key] || DD[l].captions[sl.key - 1] || '' : '';
    };
    const slideList = s.slides.filter((x) => x.visible);
    const NS = Math.max(1, slideList.length);
    this._ns = NS;
    const curSlide = s.slide % NS;
    const caps = slideList.map((x) => slideCap(x, s.lang) || slideCap(x, 'en'));
    const TX = this.heroTexts(s.lang);
    const tp = (i) => TX[i].slice(0, s.ty[i]).join(''),
      rp = (i) => TX[i].slice(s.ty[i]).join(''),
      kc = (i) => (i === s.tyLine ? 'show' : '');
    const goSlide = (i) => () => {
      set({
        prevSlide: curSlide,
        slide: ((i % NS) + NS) % NS,
      });
      self.startTyping();
    };
    const slideCls = (i) => (i === curSlide ? 'on' : i === s.prevSlide % NS && NS > 1 ? 'out' : '');
    const slideSrc = (x) => x.img || HERO_IMG;
    const heroSlides = slideList.map((x, i) => ({
      cls: slideCls(i),
      frame: 'pf-' + x.frame,
      bg: x.bg,
      ps: x.img ? '' : POSES[x.pose] || POSES[1],
      src: slideSrc(x),
      pc: x.img ? 'pcover' : '',
    }));
    const dots = caps.map((c, i) => ({
      label: D.fn.show(i + 1, c),
      cur: i === curSlide ? 'true' : 'false',
      cls: i === curSlide ? 'on' : '',
      go: goSlide(i),
    }));
    const ban = s.banners.find((b) => b.active);
    const firstName = s.prof.name.trim().split(' ')[0] || D.fn.there;
    const short = {
      cod: 'COD',
      khqr: 'KHQR',
      aba: 'ABA',
    };
    const provName = (en) => {
      const r = s.rates.find((x) => x.en === en);
      return isKm && r && r.km ? r.km : en;
    };
    const notify = (o, st) =>
      o.mine
        ? {
            notes: [
              {
                id: s.nextNote,
                k: 'status',
                oid: o.id,
                st,
                read: false,
                at: 'Dec 8',
              },
            ].concat(s.notes),
            nextNote: s.nextNote + 1,
          }
        : {};
    const advanceOrder = (o) => {
      const nx = this.NEXT[o.status];
      if (!nx) return;
      if (nx !== 'REFUNDED' && !o.mapUrl && o.dest !== 'prov') {
        set({
          ao: o.id,
        });
        self.flash(A.tNeedPin, 'warn');
        return;
      }
      if (!o.paid && nx !== 'REFUNDED') {
        set({
          ao: o.id,
        });
        self.flash(A.tUnpaid, 'warn');
        return;
      }
      set(
        Object.assign(
          {
            orders: this.setStatus(
              s.orders,
              o.id,
              nx,
              nx === 'DELIVERED'
                ? {
                    paid: true,
                  }
                : {}
            ),
            products: nx === 'REFUNDED' ? this.restock(s.products, o.lines) : s.products,
            aoTrackErr: false,
          },
          nx === 'SHIPPED'
            ? {
                tg: o.id,
                tgNote: '',
                ao: null,
              }
            : {},
          nx === 'DELIVERED'
            ? {
                tg: null,
              }
            : {},
          notify(o, nx)
        )
      );
      self.flash(A.tMarked(o.id, D.st[nx]), 'ok');
    };
    const cancelAdmin = (o) => {
      set(
        Object.assign(
          {
            orders: this.setStatus(s.orders, o.id, 'CANCELLED', {
              reservedUntil: null,
            }),
            products: this.restock(s.products, o.lines),
          },
          notify(o, 'CANCELLED')
        )
      );
      self.flash(A.tCancelled(o.id), 'bad');
    };
    const markPaid = (o) => {
      if (!o.mapUrl && o.dest !== 'prov') {
        set({
          ao: o.id,
        });
        self.flash(A.tNeedPin, 'warn');
        return;
      }
      set(
        Object.assign(
          {
            orders: this.setStatus(s.orders, o.id, 'PACKING', {
              paid: true,
              reservedUntil: null,
            }),
          },
          o.mine
            ? {
                notes: [
                  {
                    id: s.nextNote,
                    k: 'paid',
                    oid: o.id,
                    st: '',
                    read: false,
                    at: 'Dec 8',
                  },
                ].concat(s.notes),
                nextNote: s.nextNote + 1,
              }
            : {}
        )
      );
      self.flash(A.tPaid(o.id), 'ok');
    };
    const orderVm = (o) => ({
      id: o.id,
      customer: o.customer,
      date: o.date,
      distText: distName(o.district),
      dlvLabel: D.ui.dlv[dlvOf(o.status)[0]],
      dlvCls: dlvOf(o.status)[1],
      payText: short[o.pay] + (o.paid ? A.paidS : A.unpaidS),
      payTone: o.paid ? 'pt-paid' : 'pt-due',
      totalText: adm(o.total),
      statusLabel: D.st[o.status],
      stCls: 'st-' + o.status,
      canAdvance: !!this.NEXT[o.status] && (o.paid || o.status === 'RETURN_REQUESTED'),
      advText: A.next[o.status] || '',
      advLabel: A.advLabel(o.id, A.next[o.status] || ''),
      advance: () => advanceOrder(o),
      manage: () =>
        set({
          ao: o.id,
          aoTrackErr: false,
        }),
    });
    const needAction = s.orders.filter(
      (o) => o.status === 'PACKING' || o.status === 'RETURN_REQUESTED'
    ).length;
    const paidOrders = s.orders.filter((o) => o.paid && o.status !== 'CANCELLED' && o.status !== 'REFUNDED');
    const revenue = paidOrders.reduce((a, o) => a + o.total, 0);
    const lowVar = s.products.reduce((a, p) => a + p.variants.filter((v) => v.stock <= 2).length, 0);
    const cnt = (...ss) => s.orders.filter((o) => ss.indexOf(o.status) >= 0).length;
    const nPrep = cnt('PACKING', 'PLACED', 'CONFIRMED'),
      nDel = cnt('SHIPPED'),
      nPend = cnt('PENDING_PAYMENT');
    const kpis = [
      {
        label: A.x.kRev,
        value: adm(revenue),
        note: A.x.kRevN(paidOrders.length),
        icon: 'M12 3v18M16 7.5C16 6 14.2 5 12 5s-4 1-4 2.5S9.8 10 12 10.5s4 1.5 4 3-1.8 2.5-4 2.5-4-1-4-2.5',
      },
      {
        label: A.x.kAct,
        value: String(nPend + nPrep + nDel),
        note: A.x.kActN,
        icon: 'M5 8h14l-1 12H6L5 8zM9 8a3 3 0 016 0',
      },
      {
        label: A.x.kPrep,
        value: String(nPrep),
        note: A.x.kPrepN,
        icon: 'M12 3l8 4v10l-8 4-8-4V7l8-4zM4 7l8 4 8-4M12 11v10',
      },
      {
        label: A.x.kDel,
        value: String(nDel),
        note: A.x.kDelN,
        icon: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
      },
    ];
    const nav = (id, label, icon, c, g) => ({
      label,
      icon,
      cls: s.tab === id ? 'on' : '',
      current: s.tab === id ? 'page' : 'false',
      hasCount: c > 0,
      count: c,
      grp: g || '',
      hasGrp: !!g,
      go: () =>
        set({
          tab: id,
          asideOpen: false,
        }),
    });
    const adminNav = [
      nav('overview', A.nav.overview, 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', 0),
      nav('orders', A.nav.orders, 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6', needAction, A.x.grpSales),
      nav('reports', A.nav.reports, 'M4 20V10M10 20V4M16 20v-8M22 20H2', 0),
      nav('products', A.nav.products, 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01', 0, A.x.grpCat),
      nav('cats', A.nav.cats, 'M3 7h18M3 12h18M3 17h12', 0),
      nav('site', A.nav.site, 'M4 5h16M4 10h10M4 15h16M4 20h8', 0),
      nav(
        'reels',
        A.nav.reels,
        'M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM10 9l5 3-5 3z',
        0,
        A.x.grpMedia
      ),
      nav(
        'storefront',
        A.nav.storefront,
        'M4 9l1-5h14l1 5M4 9v11h16V9M4 9c0 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0 1 2 4 2 4 0',
        s.reviews.filter((r) => r.status === 'pending').length,
        A.x.grpCust
      ),
      nav(
        'users',
        A.nav.users,
        'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c.8-3.6 3.6-6 7-6s6.2 2.4 7 6M16 3.5a4 4 0 010 7.5M18 15c2 .7 3.4 2.9 4 6',
        0
      ),
      nav(
        'settings',
        A.nav.settings,
        'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
        0,
        A.x.grpSet
      ),
      nav(
        'appearance',
        A.nav.appearance,
        'M12 3a9 9 0 100 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 005-5c0-4-4-7.2-9-7.2zM7.5 12.5h.01M9.5 8h.01M14.5 8h.01',
        0
      ),
    ];
    const tgO = s.tg ? s.orders.find((o) => o.id === s.tg) : null;
    const tgText = (o) => {
      const X = A.x;
      const items = o.lines
        .map((l) => {
          const p = s.products.find((q) => q.id === l.pid);
          return '• ' + (p ? pnOf(p) : l.sku) + ' (' + l.size + ', ' + l.color + ') ×' + l.qty;
        })
        .join('\n');
      const dest =
        o.dest === 'prov'
          ? o.district + '\n' + X.mBranch + ': ' + (o.address || '-')
          : distName(o.district) + ', ' + ppName + '\n' + X.mMap + ': ' + (o.mapUrl || '-');
      return [
        X.mHead,
        '',
        X.mOrder + ': ' + o.id,
        X.mCust + ': ' + o.customer,
        X.mPhone + ': ' + (o.phone || '-'),
        X.mPay + ': ' + X.mPaid + ' (' + short[o.pay] + ')',
        X.mDest + ': ' + dest,
        '',
        X.mItems + ':',
        items,
        X.mTotal + ': ' + adm(o.total),
      ].join('\n');
    };
    const tgMsgStr = tgO ? tgText(tgO) : '';
    const tgSaveNote = () => {
      const n = (s.tgNote || '').trim();
      if (!tgO || !n) return null;
      return s.orders.map((o) =>
        o.id === tgO.id
          ? Object.assign({}, o, {
              history: o.history.concat([
                {
                  st: 'NOTE',
                  note: n,
                  at: this.stamp(),
                },
              ]),
            })
          : o
      );
    };
    const xtg = {
      tgOpen: !!tgO,
      tgMsgStr,
      tgSubT: tgO ? A.x.tgSub(tgO.id) : '',
      tgShare: tgO ? telegramShareUrl(tgO.mapUrl, tgMsgStr) : '#',
      tgNote: s.tgNote || '',
      tgCanDone: !!tgO && tgO.status === 'SHIPPED',
      closeTg: () =>
        set({
          tg: null,
          tgNote: '',
        }),
      onTgNote: (e) =>
        set({
          tgNote: e.target.value,
        }),
      copyTg: () => {
        try {
          navigator.clipboard.writeText(tgMsgStr);
        } catch (er) {}
        self.flash(A.x.tgCopied, 'ok');
      },
      saveTgNote: () => {
        const o2 = tgSaveNote();
        if (o2) {
          set({
            orders: o2,
            tgNote: '',
          });
          self.flash(A.x.tgSaved, 'ok');
        }
      },
      tgComplete: () => {
        if (!tgO) return;
        const o2 = tgSaveNote();
        if (o2) {
          s.orders = o2;
          set({
            orders: o2,
            tgNote: '',
          });
        }
        advanceOrder(s.orders.find((o) => o.id === tgO.id));
      },
      aoTg: () => {
        if (aoO)
          set({
            tg: aoO.id,
            tgNote: '',
            ao: null,
          });
      },
    };
    const titlesA = A.titles;
    const recent = s.orders.slice(0, 5).map(orderVm);
    const orderChips = ['All'].concat(['PENDING_PAYMENT', 'PACKING', 'SHIPPED', 'DELIVERED']).map((st) => {
      const n = st === 'All' ? s.orders.length : s.orders.filter((o) => o.status === st).length;
      return {
        label: (st === 'All' ? A.all : D.st[st]) + ' (' + n + ')',
        on: s.ofilter === st,
        cls: s.ofilter === st ? 'on' : '',
        go: () =>
          set({
            ofilter: st,
          }),
      };
    });
    const ordersShown = s.orders
      .filter((o) => s.ofilter === 'All' || o.status === s.ofilter)
      .map((o) => {
        const base = orderVm(o),
          flow = o.paid
            ? {
                PACKING: [A.next.PACKING, () => advanceOrder(o), ''],
                SHIPPED: [A.next.SHIPPED, () => advanceOrder(o), ''],
              }[o.status]
            : null;
        const view = () =>
          set({
            ao: o.id,
            aoTrackErr: false,
          });
        return Object.assign(base, {
          hasMap: !!o.mapUrl,
          isProv: o.dest === 'prov',
          provText: A.x.provCourier,
          mapUrl: o.mapUrl || '#',
          stop: (e) => {
            if (e && e.stopPropagation) e.stopPropagation();
          },
          openLabel: A.openOrder(o.id),
          actText: flow ? flow[0] : A.viewBtn,
          actCls: flow ? '' : 'btn-ghost',
          actLabel: (flow ? flow[0] : A.viewBtn) + ' ' + o.id,
          act: (e) => {
            if (e && e.stopPropagation) e.stopPropagation();
            if (flow) flow[1]();
            else view();
          },
        });
      });
    const aoO = s.orders.find((o) => o.id === s.ao),
      aoOpen = !!aoO && isAdmin;
    const aoNames = (l) => {
      const p = s.products.find((x) => x.id === l.pid);
      return Object.assign(vmP(p || s.products[0], l.color), {
        name: p ? p.name : l.sku,
        meta: A.lineMeta(l.size, A.col[l.color] || l.color, l.sku, l.qty),
        priceText: adm(l.price * l.qty),
      });
    };
    const ao = aoO
      ? {
          isShipped: aoO.status === 'SHIPPED',
          id: aoO.id,
          customer: aoO.customer,
          date: aoO.date,
          phone: aoO.phone,
          address: aoO.address,
          province: provName(aoO.province),
          distText: distName(aoO.district),
          note: aoO.note || '',
          hasNote: !!aoO.note,
          pin: aoO.pin || '',
          hasPin: !!aoO.pin,
          hasMap: !!aoO.mapUrl,
          mapUrl: aoO.mapUrl || '#',
          dlvLabel: D.ui.dlv[dlvOf(aoO.status)[0]],
          dlvCls: dlvOf(aoO.status)[1],
          payText: D.pay[aoO.pay].t,
          paidText: aoO.paid ? A.paidT : A.notPaid,
          statusLabel: D.st[aoO.status],
          stCls: 'st-' + aoO.status,
          lines: aoO.lines.map(aoNames),
          shipText: aoO.ship ? adm(aoO.ship) : A.free,
          totalText: adm(aoO.total),
          tracking: aoO.tracking || '',
          history: aoO.history.map((h, i, arr) => ({
            label:
              h.st === 'TRACK'
                ? A.tracking + ': ' + h.note
                : h.st === 'NOTE'
                  ? A.x.tgNoteH + ': ' + h.note
                  : D.st[h.st],
            at: h.at,
            cls: i === arr.length - 1 ? 'cur' : 'done',
            cur: i === arr.length - 1 ? 'step' : 'false',
          })),
          steps: trackSteps(aoO),
          showSteps: aoO.status !== 'CANCELLED',
          canAdvance: !!this.NEXT[aoO.status] && (aoO.paid || aoO.status === 'RETURN_REQUESTED'),
          advText: A.next[aoO.status] || '',
          canMarkPaid: aoO.status === 'PENDING_PAYMENT',
          canCancel: ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PACKING'].indexOf(aoO.status) >= 0,
        }
      : {
          isShipped: false,
          id: '',
          customer: '',
          date: '',
          phone: '',
          address: '',
          province: '',
          distText: '',
          note: '',
          hasNote: false,
          pin: '',
          hasPin: false,
          hasMap: false,
          mapUrl: '#',
          dlvLabel: '',
          dlvCls: '',
          payText: '',
          paidText: '',
          statusLabel: '',
          stCls: '',
          lines: [],
          shipText: '',
          totalText: '',
          tracking: '',
          history: [],
          steps: [],
          showSteps: false,
          canAdvance: false,
          advText: '',
          canMarkPaid: false,
          canCancel: false,
        };
    const aqv = s.aq.trim().toLowerCase();
    const adminList = s.products.filter(
      (p) => !aqv || (p.name + ' ' + p.variants.map((v) => v.sku).join(' ')).toLowerCase().indexOf(aqv) >= 0
    );
    const adminProducts = adminList.map((p) => {
      const tot = this.stockOf(p),
        c = catById(p.cat);
      return Object.assign(vmP(p), {
        name: p.name,
        cat: c ? catName(c) : '',
        priceText: adm(p.price),
        variantText: A.variantText(p.variants.length, colorsOf(p).length),
        stockText: tot <= 0 ? A.outStock : tot <= 5 ? A.lowStock(tot) : A.inStock(tot),
        stockCls: tot <= 0 ? 'st-CANCELLED' : tot <= 5 ? 'st-PENDING_PAYMENT' : 'st-DELIVERED',
        editLabel: A.editLbl(p.name),
        delLabel: A.delLbl(p.name),
        edit: () =>
          set({
            form: {
              id: p.id,
              images: (p.images || []).slice(),
              imgUrl: '',
              imgErr: '',
              name: p.name,
              cat: p.cat,
              price: String(p.price),
              desc: p.desc,
              variants: p.variants.map((v) => ({
                sku: v.sku,
                size: v.size,
                color: v.color,
                stock: String(v.stock),
              })),
              err: '',
            },
          }),
        remove: () => {
          const skus = p.variants.map((v) => v.sku);
          set({
            products: s.products.filter((x) => x.id !== p.id),
            guestCart: s.guestCart.filter((l) => skus.indexOf(l.sku) < 0),
            custCart: s.custCart.filter((l) => skus.indexOf(l.sku) < 0),
            wish: s.wish.filter((x) => x !== p.id),
          });
          self.flash(A.removed(p.name));
        },
      });
    });
    const f = s.form,
      fv = f || {
        imgUrl: '',
        images: [],
        name: '',
        price: '',
        desc: '',
        cat: 'tops',
        variants: [],
        err: '',
      };
    const upd = (patch) =>
      set({
        form: Object.assign({}, s.form, patch, {
          err: '',
        }),
      });
    const updVar = (i, patch) =>
      upd({
        variants: s.form.variants.map((x, j) => (j === i ? Object.assign({}, x, patch) : x)),
      });
    const formCats = catsSorted.map((c) => ({
      label: catName(c),
      on: fv.cat === c.id,
      cls: fv.cat === c.id ? 'on' : '',
      pick: () =>
        upd({
          cat: c.id,
        }),
    }));
    const formVariants = fv.variants.map((v, i) => ({
      size: v.size,
      color: v.color,
      sku: v.sku,
      stock: v.stock,
      onSize: (e) =>
        updVar(i, {
          size: e.target.value,
        }),
      onColor: (e) =>
        updVar(i, {
          color: e.target.value,
        }),
      onSku: (e) =>
        updVar(i, {
          sku: e.target.value,
        }),
      onStock: (e) =>
        updVar(i, {
          stock: e.target.value,
        }),
      remove: () =>
        upd({
          variants: s.form.variants.filter((x, j) => j !== i),
        }),
    }));
    const saveForm = () => {
      const price = parseFloat(f.price),
        err = (m) =>
          set({
            form: Object.assign({}, f, {
              err: m,
            }),
          });
      if (!f.name.trim()) return err('name');
      if (!(price > 0)) return err('price');
      if (!f.variants.length) return err('vars');
      const skus = f.variants.map((v) => v.sku.trim());
      if (skus.some((x) => !x)) return err('sku');
      if (new Set(skus).size !== skus.length) return err('skuUniq');
      const others = s.products
        .filter((p) => p.id !== f.id)
        .reduce((a, p) => a.concat(p.variants.map((v) => v.sku)), []);
      if (skus.some((x) => others.indexOf(x) >= 0)) return err('skuUsed');
      if (f.variants.some((v) => !/^\d+$/.test(String(v.stock).trim()))) return err('stock');
      const variants = f.variants.map((v) => ({
        sku: v.sku.trim(),
        size: v.size,
        color: v.color,
        stock: parseInt(v.stock, 10),
      }));
      const base = {
        images: (f.images || []).slice(),
        name: f.name.trim(),
        cat: f.cat,
        price: Math.round(price * 100) / 100,
        desc: f.desc.trim() || 'A new arrival from The Little Closet.',
        variants,
      };
      if (f.id) {
        set({
          products: s.products.map((p) => (p.id === f.id ? Object.assign({}, p, base) : p)),
          form: null,
        });
        self.flash(A.tUpdated, 'ok');
      } else {
        set({
          products: s.products.concat([
            Object.assign(
              {
                id: s.nextPid,
                code: 'NEW',
              },
              base
            ),
          ]),
          nextPid: s.nextPid + 1,
          form: null,
        });
        self.flash(A.tAdded, 'ok');
      }
    };
    const swapOrder = (i, d) => () => {
      const a = catsSorted[i],
        b = catsSorted[i + d];
      if (!a || !b) return;
      set({
        cats: s.cats.map((c) =>
          c.id === a.id
            ? Object.assign({}, c, {
                order: b.order,
              })
            : c.id === b.id
              ? Object.assign({}, c, {
                  order: a.order,
                })
              : c
        ),
      });
    };
    const upCat = (id, patch) =>
      set({
        cats: s.cats.map((c) => (c.id === id ? Object.assign({}, c, patch) : c)),
      });
    const catRows = catsSorted.map((c, i) => ({
      path: (this.SH[c.id] || this.SH.tops).p,
      hex: this.C[c.img] || '#F2C6D4',
      en: c.en,
      km: c.km,
      active: c.active,
      swCls: c.active ? 'on' : '',
      swLabel: A.showCat(catName(c)),
      upLabel: A.moveUp(catName(c)),
      downLabel: A.moveDown(catName(c)),
      onEn: (e) =>
        upCat(c.id, {
          en: e.target.value,
        }),
      onKm: (e) =>
        upCat(c.id, {
          km: e.target.value,
        }),
      up: swapOrder(i, -1),
      down: swapOrder(i, 1),
      changeImg: () =>
        upCat(c.id, {
          img: this.COLS[(this.COLS.indexOf(c.img) + 1) % this.COLS.length],
        }),
      delLabel: A.x.delCat(catName(c)),
      remove: () => {
        if (s.products.some((p) => p.cat === c.id)) {
          self.flash(A.x.catInUse, 'warn');
          return;
        }
        if (c.active && activeCats.length <= 1) {
          self.flash(A.keepCat, 'warn');
          return;
        }
        set({
          cats: s.cats.filter((x) => x.id !== c.id),
          cat: s.cat === c.id ? 'All' : s.cat,
        });
      },
      toggle: () => {
        if (c.active && activeCats.length <= 1) {
          self.flash(A.keepCat, 'warn');
          return;
        }
        upCat(c.id, {
          active: !c.active,
        });
      },
    }));
    const upBan = (id, patch) =>
      set({
        banners: s.banners.map((b) => (b.id === id ? Object.assign({}, b, patch) : b)),
      });
    const bannerRows = s.banners.map((b) => ({
      en: b.en,
      km: b.km,
      active: b.active,
      swCls: b.active ? 'on' : '',
      swLabel: A.showBan(isKm && b.km ? b.km : b.en),
      onEn: (e) =>
        upBan(b.id, {
          en: e.target.value,
        }),
      onKm: (e) =>
        upBan(b.id, {
          km: e.target.value,
        }),
      toggle: () =>
        upBan(b.id, {
          active: !b.active,
        }),
      remove: () =>
        set({
          banners: s.banners.filter((x) => x.id !== b.id),
        }),
    }));
    const policyRows = ['shipping', 'returns', 'privacy'].map((k) => ({
      id: 'pol-' + k,
      title: D.polTitle[k],
      text: s.policies[k].en,
      onText: (e) =>
        set({
          policies: Object.assign({}, s.policies, {
            [k]: Object.assign({}, s.policies[k], {
              en: e.target.value,
              edited: true,
            }),
          }),
        }),
    }));
    const revSt = {
      published: 'st-DELIVERED',
      pending: 'st-PENDING_PAYMENT',
      hidden: 'st-REFUNDED',
    };
    const reviewRows = s.reviews.map((r) => {
      const p = s.products.find((x) => x.id === r.pid);
      return {
        product: p ? p.name : '',
        stars: stars(r.rating),
        label: A.outOf5(r.rating),
        name: r.name,
        text: r.text,
        statusText: A.revSt[r.status],
        stCls: revSt[r.status],
        canPublish: r.status !== 'published',
        canHide: r.status !== 'hidden',
        publish: () =>
          set({
            reviews: s.reviews.map((x) =>
              x.id === r.id
                ? Object.assign({}, x, {
                    status: 'published',
                  })
                : x
            ),
          }),
        hide: () =>
          set({
            reviews: s.reviews.map((x) =>
              x.id === r.id
                ? Object.assign({}, x, {
                    status: 'hidden',
                  })
                : x
            ),
          }),
        del: () => {
          set({
            reviews: removeReview(s.reviews, r.id),
          });
          self.flash(A.x.us.revDeleted, 'ok');
        },
        delLabel: A.x.us.delRev(r.name),
      };
    });
    const rateRows = s.rates.map((r, i) => ({
      name: isKm && r.km ? r.km : r.en,
      label: A.feeLbl(isKm && r.km ? r.km : r.en),
      fee: String(r.fee),
      onFee: (e) => {
        const v = parseFloat(e.target.value);
        if (v >= 0)
          set({
            rates: s.rates.map((x, j) =>
              j === i
                ? Object.assign({}, x, {
                    fee: v,
                  })
                : x
            ),
          });
      },
    }));
    const payRows = ['khqr', 'aba'].map((k) => ({
      label: D.pay[k].t,
      desc: D.pay[k].d,
      on: s.payOn[k],
      swCls: s.payOn[k] ? 'on' : '',
      swLabel: A.enable(D.pay[k].t),
      toggle: () => {
        if (s.payOn[k] && payIds.length <= 1) {
          self.flash(A.keepPay);
          return;
        }
        set({
          payOn: Object.assign({}, s.payOn, {
            [k]: !s.payOn[k],
          }),
        });
      },
    }));
    const bars = (arr) => {
      const mx = Math.max.apply(null, arr.map((a) => a.n).concat([1]));
      return arr.map((a) => ({
        label: a.label,
        value: a.v,
        pct: (a.n > 0 ? Math.max(3, Math.round((a.n / mx) * 100)) : 0) + '%',
      }));
    };
    const live = s.orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED');
    const units = {};
    live.forEach((o) =>
      o.lines.forEach((l) => {
        units[l.pid] = (units[l.pid] || 0) + l.qty;
      })
    );
    const byProv = {};
    s.orders.forEach((o) => {
      byProv[o.district] = (byProv[o.district] || 0) + 1;
    });
    const repKpis = [
      {
        label: A.kRevenue,
        value: adm(revenue),
        note: A.rRevNote,
      },
      {
        label: A.kOrders,
        value: String(s.orders.length),
        note: A.rActive(live.length),
      },
      {
        label: A.rAvg,
        value: adm(live.length ? live.reduce((a, o) => a + o.total, 0) / live.length : 0),
        note: A.rAvgNote,
      },
      {
        label: A.rPend,
        value: String(s.orders.filter((o) => o.status === 'PENDING_PAYMENT').length),
        note: A.rReserved,
      },
    ];
    const repStatus = bars(
      this.ALLST.map((st) => {
        const n = s.orders.filter((o) => o.status === st).length;
        return {
          label: D.st[st],
          n,
          v: String(n),
        };
      })
    );
    const repPay = bars(
      ['khqr', 'aba'].map((k) => {
        const r = paidOrders.filter((o) => o.pay === k).reduce((a, o) => a + o.total, 0);
        return {
          label: D.pay[k].t,
          n: r,
          v: adm(r),
        };
      })
    );
    const repTop = bars(
      Object.keys(units)
        .map((id) => ({
          id,
          n: units[id],
        }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 5)
        .map((x) => {
          const p = s.products.find((q) => q.id === parseInt(x.id, 10));
          return {
            label: p ? p.name : x.id,
            n: x.n,
            v: String(x.n),
          };
        })
    );
    const repProv = bars(
      Object.keys(byProv)
        .map((k) => ({
          label: distName(k),
          n: byProv[k],
          v: String(byProv[k]),
        }))
        .sort((a, b) => b.n - a.n)
    );
    const RL = D.rl;
    const mmss = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
    const reelList = s.reels.filter((r) => r.visible !== false && s.products.some((p) => p.id === r.pid));
    const doScroll = (id) => () => {
      const el = document.getElementById(id);
      if (!el) return;
      let rm = false;
      try {
        rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (e) {
        rm = false;
      }
      const beh = rm ? 'auto' : 'smooth';
      const root = document.scrollingElement || document.documentElement;
      if (!root || !(root.scrollHeight > window.innerHeight + 1)) {
        el.scrollIntoView({
          behavior: beh,
          block: 'start',
        });
        return;
      }
      let off = 0;
      if (id !== 'top-hero') {
        ['.rolebar', '.nav'].forEach((q) => {
          const e = document.querySelector(q);
          if (e && /sticky|fixed/.test(window.getComputedStyle(e).position))
            off += e.getBoundingClientRect().height;
        });
        off += 10;
      }
      window.scrollTo({
        top: id === 'top-hero' ? 0 : Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - off),
        behavior: beh,
      });
    };
    const goReelsSec = doScroll('reels'),
      goShopSec = doScroll('shop'),
      goInfoSec = doScroll('site-footer'),
      goTopSec = doScroll('top-hero');
    const SHP = {
      play: {
        base: 'M18 8L58 32L18 56Z',
        deep: 'M18 8V56',
        light: 'M18 56L58 32',
      },
      sq: {
        base: 'M10 10H54V54H10Z',
        deep: 'M10 10V54H54',
        light: 'M10 10H54',
      },
      par: {
        base: 'M22 12H58L42 52H6Z',
        deep: 'M22 12L6 52H42',
        light: 'M22 12H58',
      },
      up: {
        base: 'M32 8L58 54H6Z',
        deep: 'M32 8L6 54H58',
        light: 'M32 8L58 54',
      },
    };
    const WICON = {
      play: 'M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM10 9l5 3-5 3z',
      shirt: 'M8 4L3 7l2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 01-8 0z',
      truck:
        'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
      up: 'M12 19V7M6 13l6-6 6 6M5 3.5h14',
      tag: 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01',
      info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
      heart: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
      store: 'M4 9l1-5h14l1 5M4 9v11h16V9M9 20v-6h6v6',
    };
    const WDEF = {
      reels: ['wayReels', 'wayReelsS'],
      shop: ['wayShop', 'wayShopS'],
      info: ['wayInfo', 'wayInfoS'],
      top: ['wayTop', 'wayTopS'],
    };
    const wayText = (w, l, sub) => {
      const v = sub ? (l === 'km' ? w.skm : w.sen) : l === 'km' ? w.km : w.en;
      if (v) return v;
      if (!w.key || !WDEF[w.key]) return '';
      const k = WDEF[w.key][sub ? 1 : 0];
      const sf = s.site[l] || {};
      return sf[k] || DD[l].ui[k] || '';
    };
    const SHPOF = {
      reels: SHP.play,
      shop: SHP.sq,
      info: SHP.par,
      top: SHP.up,
    };
    const wayGo = (t) => {
      if (t === 'reels') return goReelsSec;
      if (t === 'shop') return goShopSec;
      if (t === 'info') return goInfoSec;
      if (t === 'top') return goTopSec;
      if (t.indexOf('cat:') === 0) return goCat(t.slice(4));
      if (t.indexOf('page:') === 0)
        return () =>
          set({
            policyKey: 'p' + t.slice(5),
          });
      return goTopSec;
    };
    const wayFor = (hasR) =>
      s.ways
        .filter((w) => w.visible && (hasR || w.target !== 'reels'))
        .map((w) => {
          const lb = wayText(w, s.lang) || wayText(w, 'en');
          return Object.assign(
            {
              key: 'w' + w.id,
              label: lb,
              sub: wayText(w, s.lang, true) || wayText(w, 'en', true),
              aria: lb,
              go: wayGo(w.target),
            },
            SHPOF[w.target] || SHP.sq,
            {
              icon: WICON[w.icon] || WICON.tag,
            }
          );
        });
    const reelProd = (r) => s.products.find((p) => p.id === r.pid);
    const reelCards = reelList.map((r) => {
      const p = reelProd(r);
      return {
        name: isKm && r.nameKm ? r.nameKm : r.name,
        cover: r.cover || '',
        hasCover: !!r.cover,
        video: r.video || '',
        hasVideo: !!r.video,
        prod: pnOf(p),
        dur: mmss(r.dur),
        bg: r.bg,
        ps: '--w:' + r.w + ';--l:' + r.l + ';--t:' + r.t + ';--f:' + r.f,
        label: RL.open(r.name, pnOf(p)),
        open: () =>
          set({
            reel: {
              id: r.id,
              playing: true,
              t: 0,
              muted: true,
            },
          }),
      };
    });
    const rIdx = s.reel ? reelList.findIndex((r) => r.id === s.reel.id) : -1;
    const rCur = rIdx >= 0 ? reelList[rIdx] : null,
      rProd = rCur ? reelProd(rCur) : null;
    const reelGo = (d) => () => {
      if (!reelList.length) return;
      const nx = reelList[(((rIdx + d) % reelList.length) + reelList.length) % reelList.length];
      set({
        reel: Object.assign({}, s.reel, {
          id: nx.id,
          t: 0,
        }),
      });
    };
    const rm = rCur
      ? {
          name: isKm && rCur.nameKm ? rCur.nameKm : rCur.name,
          cover: rCur.cover || '',
          hasCover: !!rCur.cover,
          video: rCur.video || '',
          hasVideo: !!rCur.video,
          vstyle:
            'object-position:' +
            (rCur.vx == null ? 50 : rCur.vx) +
            '% ' +
            (rCur.vy == null ? 50 : rCur.vy) +
            '%;transform:scale(' +
            (rCur.vz || 1) +
            ');transform-origin:' +
            (rCur.vx == null ? 50 : rCur.vx) +
            '% ' +
            (rCur.vy == null ? 50 : rCur.vy) +
            '%',
          bg: rCur.bg,
          ps: '--w:' + rCur.w + ';--l:' + rCur.l + ';--t:' + rCur.t + ';--f:' + rCur.f,
          note: isKm && rCur.km ? rCur.km : rCur.en,
          cur: mmss(s.reel.t),
          dur: mmss(rCur.dur),
          count: RL.count(rIdx + 1, reelList.length),
          stageCls: s.reel.playing ? 'playing' : 'paused',
          playLabel: s.reel.playing ? RL.pause : RL.play,
          isPlaying: s.reel.playing,
          isPaused: !s.reel.playing,
          muteLabel: s.reel.muted ? RL.unmute : RL.mute,
          muted: s.reel.muted,
          isMuted: s.reel.muted,
          isSound: !s.reel.muted,
          prod: vmP(rProd),
          cat: catById(rProd.cat) ? catName(catById(rProd.cat)) : '',
        }
      : {
          cover: '',
          hasCover: false,
          video: '',
          hasVideo: false,
          vstyle: '',
          name: '',
          bg: '',
          ps: '',
          note: '',
          cur: '',
          dur: '',
          count: '',
          stageCls: '',
          playLabel: '',
          isPlaying: false,
          isPaused: true,
          muteLabel: '',
          muted: true,
          isMuted: true,
          isSound: false,
          prod: {
            name: '',
            price: '',
            hex: '#F2C6D4',
            path: '',
            cat: '',
          },
          cat: '',
        };
    const reelSegs = reelList.map((r, i) => ({
      w:
        (rIdx < 0 ? 0 : i < rIdx ? 100 : i === rIdx ? Math.min(100, (s.reel.t / r.dur) * 100) : 0).toFixed(
          1
        ) + '%',
    }));
    const reelShop = () => {
      if (!rProd) return;
      openProduct(rProd)();
      set({
        reel: null,
      });
    };
    const stripBy = (d) => () => {
      const el = document.getElementById('reelstrip');
      if (el)
        el.scrollBy({
          left: d * Math.max(200, el.clientWidth * 0.8),
          behavior: 'smooth',
        });
    };
    const X = A.x;
    const upReel = (id, patch) =>
      set({
        reels: s.reels.map((r) => (r.id === id ? Object.assign({}, r, patch) : r)),
      });
    const mvReel = (i, d) => () => {
      const a = s.reels.slice(),
        j = i + d;
      if (j < 0 || j >= a.length) return;
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
      set({
        reels: a,
      });
    };
    const blankRf = {
      name: '',
      nameKm: '',
      en: '',
      km: '',
      video: '',
      cover: '',
      dur: '15',
      pid: (
        s.products[0] || {
          id: 1,
        }
      ).id,
      visible: true,
      err: '',
    };
    const reelRows = s.reels.map((r, i) => {
      const nm = isKm && r.nameKm ? r.nameKm : r.name,
        pr = s.products.find((p) => p.id === r.pid);
      return {
        id: r.id,
        num: i + 1,
        title: nm,
        bg: r.bg,
        ps: '--w:' + r.w + ';--l:' + r.l + ';--t:' + r.t + ';--f:' + r.f,
        cover: r.cover || '',
        hasCover: !!r.cover,
        capShow: (isKm && r.km ? r.km : r.en) || '',
        prodName: pr ? pnOf(pr) : '-',
        mediaTag: r.video ? X.hasVideo : r.cover ? X.coverOnly : X.noMedia,
        vis: r.visible !== false,
        swCls: r.visible !== false ? 'on' : '',
        swLabel: X.visible(nm),
        up: mvReel(i, -1),
        down: mvReel(i, 1),
        upLabel: X.moveUp + ' ' + nm,
        downLabel: X.moveDown + ' ' + nm,
        delLabel: X.del + ' ' + nm,
        editLabel: X.edit + ' ' + nm,
        edit: () =>
          set({
            rf: {
              id: r.id,
              name: r.name || '',
              nameKm: r.nameKm || '',
              en: r.en || '',
              km: r.km || '',
              video: r.video || '',
              cover: r.cover || '',
              vz: r.vz || 1,
              vx: r.vx == null ? 50 : r.vx,
              vy: r.vy == null ? 50 : r.vy,
              dur: String(r.dur),
              pid: r.pid,
              visible: r.visible !== false,
              err: '',
            },
          }),
        toggle: () =>
          upReel(r.id, {
            visible: r.visible === false,
          }),
        remove: () => {
          removeReelVideo(r.id);
          set({
            reels: s.reels.filter((x) => x.id !== r.id),
            reel: s.reel && s.reel.id === r.id ? null : s.reel,
            rf: s.rf && s.rf.id === r.id ? null : s.rf,
          });
          self.flash(A.removed(nm));
        },
      };
    });
    const rf = s.rf,
      rfv = Object.assign({}, blankRf, rf || {});
    const upRf = (p) =>
      this.setState((st) => ({
        rf: Object.assign({}, st.rf, p, {
          err: '',
        }),
      }));
    const autoCover = (url) => {
      if (!url) return;
      captureVideoFrame(url).then((cover) => {
        if (!cover) return;
        this.setState((st) =>
          st.rf && !st.rf.cover && st.rf.video === url ? { rf: Object.assign({}, st.rf, { cover }) } : null
        );
      });
    };
    const SAMPLES = [
      ['Sample 1', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'],
      ['Sample 2', 'https://www.w3schools.com/html/mov_bbb.mp4'],
      ['Sample 3', PROMO_VIDEO],
    ];
    const svgImg = (bg, fg, shape) =>
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="' +
          bg +
          '"/><g fill="' +
          fg +
          '">' +
          shape +
          '</g></svg>'
      );
    const SHAPES = {
      top: '<path d="M140 90l-80 50 30 70 40-15v215h140V195l40 15 30-70-80-50c-10 30-30 45-60 45s-50-15-60-45z"/>',
      pants: '<path d="M125 80h150l20 340h-75l-20-230-20 230h-75z"/>',
      skirt: '<path d="M140 110h120l70 280H70z"/><rect x="135" y="90" width="130" height="28" rx="8"/>',
      dress: '<path d="M170 70h60l10 70 70 290H90l70-290z"/>',
    };
    const PRESETS = [
      ['photo', HERO_IMG],
      ['top', PRODUCT_PHOTOS.shirt],
      ['pants', svgImg('#DCE7F2', '#8FB0D2', SHAPES.pants)],
      ['skirt', svgImg('#E2EEDC', '#9DC08B', SHAPES.skirt)],
      ['dress', PRODUCT_PHOTOS.dress],
    ];
    const coverPresets = PRESETS.map((p) => ({
      label: X.up.pn[p[0]],
      url: p[1],
      add: () =>
        upRf({
          cover: p[1],
        }),
    }));
    const rfSamples = SAMPLES.map((x) => ({
      label: x[0],
      on: rfv.video === x[1],
      cls: rfv.video === x[1] ? 'on' : '',
      pick: () => {
        upRf({
          video: x[1],
        });
        autoCover(x[1]);
      },
    }));
    const rfProds = s.products.map((p) => ({
      label: p.name,
      on: p.id === rfv.pid,
      cls: p.id === rfv.pid ? 'on' : '',
      pick: () =>
        upRf({
          pid: p.id,
        }),
    }));
    const saveRf = () => {
      const f = s.rf;
      if (!f) return;
      const err = (m) =>
        set({
          rf: Object.assign({}, f, {
            err: m,
          }),
        });
      const dur = parseInt(f.dur, 10);
      if (!f.name.trim()) return err('name');
      if (!s.products.some((p) => p.id === f.pid)) return err('prod');
      if (!(dur > 0 && dur < 600)) return err('dur');
      if (f.video && !/^(https?:\/\/\S+|blob:\S+|data:video\/\S+|\/\S+)$/i.test(f.video)) return err('video');
      if (f.cover && !/^(https?:\/\/\S+|blob:\S+|data:image\/\S+|\/\S+)$/i.test(f.cover)) return err('cover');
      const item = {
        name: f.name.trim(),
        nameKm: f.nameKm.trim(),
        en: f.en.trim(),
        km: f.km.trim(),
        video: f.video.trim(),
        cover: f.cover.trim(),
        vz: f.vz || 1,
        vx: f.vx == null ? 50 : f.vx,
        vy: f.vy == null ? 50 : f.vy,
        dur,
        pid: f.pid,
        visible: f.visible !== false,
      };
      const reelId = f.id || s.nextReel;
      if (item.video.indexOf('blob:') === 0) storeReelVideo(reelId, item.video);
      else removeReelVideo(reelId);
      if (f.id) {
        set({
          reels: s.reels.map((r) => (r.id === f.id ? Object.assign({}, r, item) : r)),
          rf: null,
        });
        self.flash(X.reelUpdated, 'ok');
      } else {
        set({
          reels: s.reels.concat([
            Object.assign(
              {
                id: s.nextReel,
                bg: 'bg1',
                w: 120,
                l: -10,
                t: 26.8,
                f: -1,
              },
              item
            ),
          ]),
          nextReel: s.nextReel + 1,
          rf: null,
        });
        self.flash(X.reelAdded, 'ok');
      }
    };
    const rfvm = Object.assign({}, rfv, {
      swCls: rfv.visible ? 'on' : '',
    });
    const addReel = () =>
      set({
        rf: Object.assign(
          {
            id: null,
          },
          blankRf
        ),
      });
    const addCat = () =>
      set({
        cats: s.cats.concat([
          {
            id: 'c' + s.nextCat,
            en: X.newCat,
            km: '',
            order: Math.max.apply(null, s.cats.map((c) => c.order).concat([0])) + 1,
            active: true,
            img: 'Oat',
          },
        ]),
        nextCat: s.nextCat + 1,
      });
    const HD = {
      en: {
        eyebrow: 'Good morning',
        l1: 'WELCOME TO',
        l2: 'our closet',
        sub: 'So happy you stopped by The Little Closet.',
      },
      km: {
        eyebrow: 'អរុណសួស្តី',
        l1: 'សូមស្វាគមន៍',
        l2: 'មកកាន់ហាង',
        sub: 'រីករាយណាស់ដែលបានជួបអ្នកនៅ The Little Closet',
      },
    };
    const dflt = (lang, k) => {
      if (HD[lang][k] !== undefined) return HD[lang][k];
      if (/^cap\d$/.test(k)) return DD[lang].captions[parseInt(k.slice(3), 10) - 1] || '';
      return DD[lang].ui[k] || '';
    };
    const setSite = (lang, k, v) => {
      const o = Object.assign({}, s.site[lang]);
      if (!v.trim() || v === dflt(lang, k)) delete o[k];
      else o[k] = v;
      set({
        site: Object.assign({}, s.site, {
          [lang]: o,
        }),
      });
      if (['eyebrow', 'l1', 'l2', 'sub'].indexOf(k) >= 0)
        setTimeout(() => this.startTyping(this.state.lang), 0);
    };
    const siteRow = (label, k) => {
      const cur = (l) => (s.site[l] && s.site[l][k]) || dflt(l, k);
      return {
        label,
        enV: cur('en'),
        kmV: cur('km'),
        onEn: (e) => setSite('en', k, e.target.value),
        onKm: (e) => setSite('km', k, e.target.value),
        edited: !!((s.site.en && s.site.en[k]) || (s.site.km && s.site.km[k])),
        reset: () => {
          setSite('en', k, '');
          setTimeout(() => setSite('km', k, ''), 0);
        },
      };
    };
    const siteHero = [
      ['fEyebrow', 'eyebrow'],
      ['fL1', 'l1'],
      ['fL2', 'l2'],
      ['fSub', 'sub'],
      ['fBadgeL', 'badgeL'],
      ['fBadgeR', 'badgeR'],
      ['fBtn1', 'shopBtn'],
      ['fBtn2', 'browse'],
    ].map((r) => siteRow(X[r[0]], r[1]));
    const hv = (l, k) => (s.site[l] && s.site[l][k]) || dflt(l, k);
    const heroPrev = ['en', 'km'].map((l) => ({
      lang: l,
      tag: l === 'en' ? 'EN' : 'KH',
      kmc: l === 'km' ? 'km' : '',
      eyebrow: hv(l, 'eyebrow'),
      l1: hv(l, 'l1'),
      l2: hv(l, 'l2'),
      sub: hv(l, 'sub'),
      badgeL: hv(l, 'badgeL'),
      badgeR: hv(l, 'badgeR'),
      btn1: hv(l, 'shopBtn'),
      btn2: hv(l, 'browse'),
    }));
    const heroKeys = ['eyebrow', 'l1', 'l2', 'sub', 'badgeL', 'badgeR', 'shopBtn', 'browse'];
    const heroEdited = ['en', 'km'].some((l) => heroKeys.some((k) => s.site[l] && s.site[l][k]));
    const resetHero = () => {
      const strip = (o) => {
        const c = Object.assign({}, o);
        heroKeys.forEach((k) => delete c[k]);
        return c;
      };
      set({
        site: {
          en: strip(s.site.en || {}),
          km: strip(s.site.km || {}),
        },
      });
      setTimeout(() => this.startTyping(this.state.lang), 0);
      self.flash(X.resetDone, 'ok');
    };
    const viewHero = () => {
      set({
        role: 'guest',
        page: 'shop',
        cartOpen: false,
      });
      try {
        window.scrollTo({
          top: 0,
        });
      } catch (e) {}
      setTimeout(() => this.startTyping(this.state.lang), 0);
    };
    const siteCaps = [1, 2, 3, 4, 5].map((n) => siteRow(X.fCap(n), 'cap' + n));
    const siteWay = [
      ['fWayReels', 'wayReels'],
      ['fWayReelsS', 'wayReelsS'],
      ['fWayShop', 'wayShop'],
      ['fWayShopS', 'wayShopS'],
      ['fWayInfo', 'wayInfo'],
      ['fWayInfoS', 'wayInfoS'],
    ].map((r) => siteRow(X[r[0]], r[1]));
    const polEdit = (k, lang, v) =>
      set({
        policies: Object.assign({}, s.policies, {
          [k]: Object.assign({}, s.policies[k], {
            [lang]: v,
          }),
        }),
      });
    const policyRows2 = ['shipping', 'returns', 'privacy'].map((k) => ({
      id: 'pol-' + k,
      title: D.polTitle[k],
      en: s.policies[k].en,
      km: s.policies[k].km || '',
      onEn: (e) => polEdit(k, 'en', e.target.value),
      onKm: (e) => polEdit(k, 'km', e.target.value),
    }));
    const fImgs = (f && f.images) || [];
    const setImgs = (fn) =>
      this.setState((st) => ({
        form: Object.assign({}, st.form, {
          images: fn(st.form.images || []),
          imgErr: '',
        }),
      }));
    const swap = (a, i, j) => {
      const b = a.slice();
      if (j >= 0 && j < b.length) {
        const t = b[i];
        b[i] = b[j];
        b[j] = t;
      }
      return b;
    };
    const MXT = X.mx;
    const upMx = (o) =>
      this.setState((st) => ({
        mx: st.mx ? Object.assign({}, st.mx, o) : null,
      }));
    const openMxUrl = (url, target, aw, ah, extra) => {
      if (!url) return;
      this.urlImg(url).then((r) => {
        if (!r) {
          self.flash(MXT.loadFail, 'warn');
          return;
        }
        set({
          mx: Object.assign(
            {
              kind: 'img',
              target,
              src: r.url,
              nw: r.w,
              nh: r.h,
              name: MXT.current,
              kb: 0,
              zoom: 1,
              px: 50,
              py: 50,
              aw,
              ah,
              out: 900,
              q: 0.85,
            },
            extra || {}
          ),
        });
      });
    };
    const openMxVid = (url, name, kb) => {
      this.vidMeta(url).then((m) => {
        if (!m) {
          self.flash(MXT.loadFail, 'warn');
          return;
        }
        const d = Math.round((m.dur || 0) * 10) / 10;
        set({
          mx: {
            kind: 'video',
            target: 'reel',
            src: url,
            name,
            kb,
            zoom: 1,
            px: 50,
            py: 50,
            aw: 9,
            ah: 16,
            dur: d,
            t0: 0,
            t1: Math.min(d || 15, 60),
            vw: m.w,
            vh: m.h,
            out: 960,
            prog: -1,
          },
        });
      });
    };
    const formImgs = fImgs.map((u, i) => ({
      url: u,
      label: X.photoN(i + 1),
      isCover: i === 0,
      notCover: i !== 0,
      crop: () =>
        openMxUrl(u, 'prod', 4, 5, {
          idx: i,
        }),
      cover: () => setImgs((a) => [a[i]].concat(a.filter((_, j) => j !== i))),
      left: () => setImgs((a) => swap(a, i, i - 1)),
      right: () => setImgs((a) => swap(a, i, i + 1)),
      remove: () => setImgs((a) => a.filter((_, j) => j !== i)),
    }));
    const onImgUrl = (e) => {
      const v = e.target.value;
      this.setState((st) => ({
        form: Object.assign({}, st.form, {
          imgUrl: v,
          imgErr: '',
        }),
      }));
    };
    const addImgUrl = () => {
      const v = ((s.form && s.form.imgUrl) || '').trim();
      if (!/^(https?:\/\/\S+|data:image\/\S+|blob:\S+|\/\S+)$/i.test(v)) {
        this.setState((st) => ({
          form: Object.assign({}, st.form, {
            imgErr: 'badUrl',
          }),
        }));
        return;
      }
      this.setState((st) => ({
        form: Object.assign({}, st.form, {
          images: (st.form.images || []).concat([v]),
          imgUrl: '',
          imgErr: '',
        }),
      }));
    };
    const imgPresets = PRESETS.map((p) => ({
      label: X.up.pn[p[0]],
      url: p[1],
      add: () => setImgs((a) => (a.indexOf(p[1]) >= 0 ? a : a.concat([p[1]]))),
    }));
    const uploadImgs = () => self.flash(X.up.offTip, 'warn');
    const _unusedUpload = () =>
      this.pickFiles('image/*', true, (fs) => {
        Promise.all(fs.map((fl) => this.fileToImg(fl, 1000))).then((urls) => setImgs((a) => a.concat(urls)));
      });
    const E = s.ed,
      XC = X.cc;
    const lname = (k, en, km) => (isKm ? km || en : en);
    const mv = (key, id, d) => {
      const a = s[key].slice(),
        i = a.findIndex((x) => x.id === id),
        j = i + d;
      if (i < 0 || j < 0 || j >= a.length) return;
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
      set({
        [key]: a,
      });
    };
    const tog = (key, id) => {
      if (key === 'slides') {
        const it = s.slides.find((x) => x.id === id);
        if (it && it.visible && s.slides.filter((x) => x.visible).length <= 1) {
          self.flash(XC.lastSlide, 'warn');
          return;
        }
      }
      set({
        [key]: s[key].map((x) =>
          x.id === id
            ? Object.assign({}, x, {
                visible: !x.visible,
              })
            : x
        ),
        slide: key === 'slides' ? 0 : s.slide,
        prevSlide: key === 'slides' ? -1 : s.prevSlide,
      });
    };
    const delItem = (key, id) => {
      if (key === 'slides') {
        const it = s.slides.find((x) => x.id === id);
        if (it && it.visible && s.slides.filter((x) => x.visible).length <= 1) {
          self.flash(XC.lastSlide, 'warn');
          return;
        }
      }
      set(
        Object.assign(
          {
            [key]: s[key].filter((x) => x.id !== id),
          },
          key === 'slides'
            ? {
                slide: 0,
                prevSlide: -1,
              }
            : {}
        )
      );
      self.flash(XC.deleted, 'ok');
    };
    const FRAMES = ['arch', 'circ', 'rnd'],
      BGS = ['bg1', 'bg2', 'bg3', 'bg4', 'bg5'],
      TARGETS = ['reels', 'shop', 'info', 'top']
        .concat(s.cats.map((c) => 'cat:' + c.id))
        .concat(s.pages.map((p) => 'page:' + p.id));
    const targetName = (t) => {
      if (XC.tg[t]) return XC.tg[t];
      if (t.indexOf('cat:') === 0) {
        const c = s.cats.find((x) => 'cat:' + x.id === t);
        return XC.tgCat + ': ' + (c ? catName(c) : '?');
      }
      if (t.indexOf('page:') === 0) {
        const p = s.pages.find((x) => 'page:' + x.id === t);
        return XC.tgPage + ': ' + (p ? pageTitle(p, s.lang) || pageTitle(p, 'en') : '?');
      }
      return t;
    };
    const rowBase = (key, x, i, arr, title, sub) => ({
      num: String(i + 1),
      title: title || XC.untitled,
      sub,
      vis: x.visible,
      swCls: x.visible ? 'on' : '',
      swLabel: XC.show + ': ' + (title || ''),
      toggle: () => tog(key, x.id),
      up: () => mv(key, x.id, -1),
      down: () => mv(key, x.id, 1),
      canUp: i > 0,
      canDown: i < arr.length - 1,
      edit: () => openEd(key, x),
      remove: () => delItem(key, x.id),
      hidden: !x.visible,
    });
    const slideRows = s.slides.map((x, i, a) =>
      Object.assign(
        rowBase(
          'slides',
          x,
          i,
          a,
          slideCap(x, s.lang) || slideCap(x, 'en'),
          XC.frameN[x.frame] + ' · ' + XC.bgN[x.bg] + ' · ' + XC.pose + ' ' + x.pose
        ),
        {
          frame: 'pf-' + x.frame,
          bg: x.bg,
          ps: x.img ? '' : POSES[x.pose] || POSES[1],
          src: slideSrc(x),
          pc: x.img ? 'pcover' : '',
        }
      )
    );
    const wayRows = s.ways.map((x, i, a) =>
      Object.assign(
        rowBase(
          'ways',
          x,
          i,
          a,
          wayText(x, s.lang) || wayText(x, 'en'),
          (wayText(x, s.lang, true) || wayText(x, 'en', true)) + ' → ' + targetName(x.target)
        ),
        {
          icon: WICON[x.icon] || WICON.tag,
        }
      )
    );
    const pageRows = s.pages.map((x, i, a) => {
      const b = pageBody(x, s.lang) || pageBody(x, 'en');
      return rowBase(
        'pages',
        x,
        i,
        a,
        pageTitle(x, s.lang) || pageTitle(x, 'en'),
        b.length > 110 ? b.slice(0, 110) + '…' : b
      );
    });
    const openEd = (kind, x) => {
      if (kind === 'slides')
        set({
          ed: x
            ? {
                kind,
                id: x.id,
                en: slideCap(x, 'en'),
                km: x.km || (x.key ? slideCap(x, 'km') : ''),
                frame: x.frame,
                bg: x.bg,
                pose: x.pose,
                img: x.img || '',
                visible: x.visible,
                err: '',
              }
            : {
                kind,
                id: null,
                en: '',
                km: '',
                frame: 'arch',
                bg: 'bg1',
                pose: 1,
                img: '',
                visible: true,
                err: '',
              },
        });
      else if (kind === 'ways')
        set({
          ed: x
            ? {
                kind,
                id: x.id,
                en: wayText(x, 'en'),
                km: wayText(x, 'km'),
                sen: wayText(x, 'en', true),
                skm: wayText(x, 'km', true),
                target: x.target,
                icon: x.icon,
                visible: x.visible,
                err: '',
              }
            : {
                kind,
                id: null,
                en: '',
                km: '',
                sen: '',
                skm: '',
                target: 'shop',
                icon: 'tag',
                visible: true,
                err: '',
              },
        });
      else
        set({
          ed: x
            ? {
                kind,
                id: x.id,
                ten: pageTitle(x, 'en'),
                tkm: pageTitle(x, 'km'),
                ben: pageBody(x, 'en'),
                bkm: pageBody(x, 'km'),
                visible: x.visible,
                err: '',
              }
            : {
                kind,
                id: null,
                ten: '',
                tkm: '',
                ben: '',
                bkm: '',
                visible: true,
                err: '',
              },
        });
    };
    const upEd = (o) =>
      this.setState((st) => ({
        ed: Object.assign({}, st.ed, o, {
          err: '',
        }),
      }));
    const saveEd = () => {
      const e = this.state.ed;
      if (!e) return;
      const t = (v) => (v || '').trim();
      if (e.kind === 'slides') {
        if (!t(e.en)) {
          upEd({});
          this.setState((st) => ({
            ed: Object.assign({}, st.ed, {
              err: XC.errCap,
            }),
          }));
          return;
        }
        const item = {
          en: t(e.en),
          km: t(e.km),
          frame: e.frame,
          bg: e.bg,
          pose: parseInt(e.pose, 10) || 1,
          img: e.img || '',
          visible: e.visible !== false,
        };
        if (e.id)
          set({
            slides: s.slides.map((x) => (x.id === e.id ? Object.assign({}, x, item) : x)),
            ed: null,
          });
        else
          set({
            slides: s.slides.concat([
              Object.assign(
                {
                  id: s.nextSlideId,
                  key: null,
                },
                item
              ),
            ]),
            nextSlideId: s.nextSlideId + 1,
            ed: null,
          });
      } else if (e.kind === 'ways') {
        if (!t(e.en)) {
          this.setState((st) => ({
            ed: Object.assign({}, st.ed, {
              err: XC.errTitle,
            }),
          }));
          return;
        }
        const item = {
          en: t(e.en),
          km: t(e.km),
          sen: t(e.sen),
          skm: t(e.skm),
          target: e.target,
          icon: e.icon,
          visible: e.visible !== false,
        };
        if (e.id)
          set({
            ways: s.ways.map((x) => (x.id === e.id ? Object.assign({}, x, item) : x)),
            ed: null,
          });
        else
          set({
            ways: s.ways.concat([
              Object.assign(
                {
                  id: s.nextWayId,
                  key: null,
                },
                item
              ),
            ]),
            nextWayId: s.nextWayId + 1,
            ed: null,
          });
      } else {
        if (!t(e.ten) || !t(e.ben)) {
          this.setState((st) => ({
            ed: Object.assign({}, st.ed, {
              err: XC.errPage,
            }),
          }));
          return;
        }
        const item = {
          ten: t(e.ten),
          tkm: t(e.tkm),
          ben: t(e.ben),
          bkm: t(e.bkm),
          visible: e.visible !== false,
        };
        if (e.id)
          set({
            pages: s.pages.map((x) => (x.id === e.id ? Object.assign({}, x, item) : x)),
            ed: null,
          });
        else
          set({
            pages: s.pages.concat([
              Object.assign(
                {
                  id: s.nextPageId,
                  key: null,
                },
                item
              ),
            ]),
            nextPageId: s.nextPageId + 1,
            ed: null,
          });
      }
      self.flash(e.id ? XC.saved : XC.added, 'ok');
    };
    const opts = (arr, cur, name) =>
      arr.map((v) => ({
        v: String(v),
        label: name(v),
        sel: String(v) === String(cur),
      }));
    const edv = E
      ? Object.assign({}, E, {
          isSlide: E.kind === 'slides',
          isWay: E.kind === 'ways',
          isPage: E.kind === 'pages',
          swCls: E.visible !== false ? 'on' : '',
          vis: E.visible !== false,
          hasErr: !!E.err,
          frameOpts: opts(FRAMES, E.frame, (v) => XC.frameN[v]),
          bgOpts: opts(BGS, E.bg, (v) => XC.bgN[v]),
          poseOpts: opts([1, 2, 3, 4, 5], E.pose, (v) => XC.pose + ' ' + v),
          targetOpts: opts(TARGETS, E.target, targetName),
          iconOpts: opts(Object.keys(WICON), E.icon, (v) => XC.iconN[v] || v),
          prevFrame: 'pf-' + (E.frame || 'arch'),
          prevBg: E.bg || 'bg1',
          prevPs: E.img ? '' : POSES[E.pose] || POSES[1],
          prevSrc: E.img || HERO_IMG,
          prevPc: E.img ? 'pcover' : '',
          hasImg: !!E.img,
          prevIcon: WICON[E.icon] || WICON.tag,
          poseS: String(E.pose || 1),
          title: (E.id ? XC.editT : XC.addT)[E.kind],
          cta: E.id ? A.saveChanges : XC.addCta[E.kind],
        })
      : {
          isSlide: false,
          isWay: false,
          isPage: false,
          swCls: '',
          vis: false,
          hasErr: false,
          err: '',
          frameOpts: [],
          bgOpts: [],
          poseOpts: [],
          targetOpts: [],
          iconOpts: [],
          prevFrame: '',
          prevBg: '',
          prevPs: '',
          prevSrc: '',
          prevPc: '',
          hasImg: false,
          prevIcon: '',
          title: '',
          cta: '',
          frame: '',
          bg: '',
          poseS: '',
          target: '',
          icon: '',
          en: '',
          km: '',
          sen: '',
          skm: '',
          ten: '',
          tkm: '',
          ben: '',
          bkm: '',
        };
    const evm = {
      edOpen: !!E && isAdmin,
      edv,
      upEdImg: () => this.pickFiles('image/*', false, (fs) => openMxImg(fs[0], 'slide', 4, 5)),
      clearEdImg: () =>
        upEd({
          img: '',
        }),
      closeEd: () =>
        set({
          ed: null,
        }),
      saveEd,
      toggleEdVis: () =>
        upEd({
          visible: !(this.state.ed && this.state.ed.visible !== false),
        }),
      onEdEn: (e) =>
        upEd({
          en: e.target.value,
        }),
      onEdKm: (e) =>
        upEd({
          km: e.target.value,
        }),
      onEdSen: (e) =>
        upEd({
          sen: e.target.value,
        }),
      onEdSkm: (e) =>
        upEd({
          skm: e.target.value,
        }),
      onEdTen: (e) =>
        upEd({
          ten: e.target.value,
        }),
      onEdTkm: (e) =>
        upEd({
          tkm: e.target.value,
        }),
      onEdBen: (e) =>
        upEd({
          ben: e.target.value,
        }),
      onEdBkm: (e) =>
        upEd({
          bkm: e.target.value,
        }),
      onEdFrame: (e) =>
        upEd({
          frame: e.target.value,
        }),
      onEdBg: (e) =>
        upEd({
          bg: e.target.value,
        }),
      onEdPose: (e) =>
        upEd({
          pose: parseInt(e.target.value, 10) || 1,
        }),
      onEdTarget: (e) =>
        upEd({
          target: e.target.value,
        }),
      onEdIcon: (e) =>
        upEd({
          icon: e.target.value,
        }),
      slideRows,
      wayRows,
      pageRows,
      addSlide: () => openEd('slides', null),
      addWay: () => openEd('ways', null),
      addPage: () => openEd('pages', null),
      slideCount: XC.countN(s.slides.length, s.slides.filter((x) => x.visible).length),
      wayCount: XC.countN(s.ways.length, s.ways.filter((x) => x.visible).length),
      pageCount: XC.countN(s.pages.length, s.pages.filter((x) => x.visible).length),
    };
    const TPLS = ['crisp', 'blush', 'sand', 'slate', 'midnight', 'obsidian'],
      TPLDARK = {
        midnight: true,
        obsidian: true,
      };
    const tplCur = s.theme === 'dark' ? s.tplD : s.tplL;
    const tplCards = TPLS.map((k) => ({
      k,
      name: A.x.ap.n[k],
      desc: A.x.ap.d[k],
      mode: TPLDARK[k] ? A.x.ap.dark : A.x.ap.light,
      on: tplCur === k,
      cls: 'tpls-' + k + (tplCur === k ? ' on' : ''),
      pick: () => {
        const dk = !!TPLDARK[k];
        const o = dk
          ? {
              tplD: k,
              theme: 'dark',
            }
          : {
              tplL: k,
              theme: 'light',
            };
        set(o);
        try {
          storage.write(THEME_KEY, o.theme);
        } catch (e) {}
        self.flash(A.x.ap.applied(A.x.ap.n[k]), 'ok');
      },
    }));
    const US = A.x.us;
    const uOrders = (u) => s.orders.filter((o) => o.paid && (u.me ? o.mine : o.customer === u.name));
    const uq = (s.uq || '').trim().toLowerCase();
    const admins = s.users.filter((u) => u.role === 'admin' && u.status === 'active');
    const setU = (id, patch) =>
      set({
        users: s.users.map((u) => (u.id === id ? Object.assign({}, u, patch) : u)),
      });
    const userRows = s.users
      .filter((u) => !uq || (u.name + ' ' + u.email).toLowerCase().indexOf(uq) >= 0)
      .map((u) => {
        const os = uOrders(u),
          spend = os.reduce((a, o) => a + o.total, 0),
          lastAdmin = u.role === 'admin' && u.status === 'active' && admins.length <= 1;
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          initial: (u.name.trim().charAt(0) || '?').toUpperCase(),
          isMe: !!u.me,
          meTag: US.meTag,
          roleText: US.role[u.role],
          roleCls: u.role === 'admin' ? 'st-SHIPPED' : 'st-CONFIRMED',
          stText: US.st[u.status],
          stCls: u.status === 'active' ? 'st-DELIVERED' : 'st-REFUNDED',
          ordersN: String(os.length),
          spendText: adm(spend),
          role: u.role,
          susp: u.status === 'suspended',
          actText: u.status === 'active' ? US.suspend : US.activate,
          toggle: () => {
            if (lastAdmin) {
              self.flash(US.lastAdmin, 'warn');
              return;
            }
            const ns = u.status === 'active' ? 'suspended' : 'active';
            const extra =
              u.me && ns === 'suspended' && isCustomer
                ? {
                    role: 'guest',
                    page: 'shop',
                    cartOpen: false,
                  }
                : {};
            set(
              Object.assign(
                {
                  users: s.users.map((x) =>
                    x.id === u.id
                      ? Object.assign({}, x, {
                          status: ns,
                        })
                      : x
                  ),
                },
                extra
              )
            );
            self.flash(ns === 'active' ? US.tAct(u.name) : US.tSusp(u.name), 'ok');
          },
          onRole: (e) => {
            const r = e.target.value;
            if (lastAdmin && r !== 'admin') {
              self.flash(US.lastAdmin, 'warn');
              set({
                users: s.users.slice(),
              });
              return;
            }
            setU(u.id, {
              role: r,
            });
            self.flash(US.tRole(u.name, US.role[r]), 'ok');
          },
          view: () =>
            set({
              uView: u.id,
            }),
          canRemove: !u.me && !lastAdmin,
          remove: () => {
            set({
              users: s.users.filter((x) => x.id !== u.id),
              uView: s.uView === u.id ? null : s.uView,
            });
            self.flash(US.tRemoved(u.name), 'ok');
          },
          rmLabel: US.rmL(u.name),
        };
      });
    const uvU = s.uView ? s.users.find((u) => u.id === s.uView) : null;
    const uv = uvU
      ? (() => {
          const os = uOrders(uvU);
          return {
            name: uvU.name,
            email: uvU.email,
            phone: uvU.phone || A.x.noPhone,
            joined: uvU.joined,
            roleText: US.role[uvU.role],
            stText: US.st[uvU.status],
            stCls: uvU.status === 'active' ? 'st-DELIVERED' : 'st-REFUNDED',
            ordersN: String(os.length),
            spendText: adm(os.reduce((a, o) => a + o.total, 0)),
            initial: (uvU.name.charAt(0) || '?').toUpperCase(),
            orders: os.map((o) => ({
              id: o.id,
              date: o.date,
              st: D.st[o.status],
              stCls: 'st-' + o.status,
              total: adm(o.total),
            })),
            noOrders: os.length === 0,
          };
        })()
      : {
          name: '',
          email: '',
          phone: '',
          joined: '',
          roleText: '',
          stText: '',
          stCls: '',
          ordersN: '',
          spendText: '',
          initial: '',
          orders: [],
          noOrders: true,
        };
    const umvm = {
      tplCards,
      tabAppear: s.tab === 'appearance',
      tabUsers: s.tab === 'users',
      userRows,
      noUsers: userRows.length === 0,
      uq: s.uq || '',
      onUq: (e) =>
        set({
          uq: e.target.value,
        }),
      userCount: US.count(s.users.length, s.users.filter((u) => u.status === 'active').length),
      uvOpen: !!uvU && isAdmin,
      uv,
      closeUv: () =>
        set({
          uView: null,
        }),
    };
    const openMxImg = (f, target, aw, ah) => {
      if (!f || !/^image\//.test(f.type)) {
        self.flash(XC.imgBad, 'warn');
        return;
      }
      if (f.size > 10 * 1024 * 1024) {
        self.flash(XC.imgBig, 'warn');
        return;
      }
      this.loadImg(f, 2400).then((r) => {
        if (!r) {
          self.flash(XC.imgBad, 'warn');
          return;
        }
        set({
          mx: {
            kind: 'img',
            target,
            src: r.url,
            nw: r.w,
            nh: r.h,
            name: f.name,
            kb: Math.round(f.size / 1024),
            zoom: 1,
            px: 50,
            py: 50,
            aw,
            ah,
            out: 900,
            q: 0.85,
          },
        });
      });
    };
    const MX = s.mx;
    const mxBox = MX
      ? (() => {
          const W = 240,
            H = Math.round((W * MX.ah) / MX.aw);
          if (MX.kind !== 'img')
            return {
              W,
              H,
              bg: '',
            };
          const s0 = Math.max(W / MX.nw, H / MX.nh) * MX.zoom,
            bw = MX.nw * s0,
            bh = MX.nh * s0,
            ox = ((W - bw) * MX.px) / 100,
            oy = ((H - bh) * MX.py) / 100;
          return {
            W,
            H,
            bg:
              'width:' +
              W +
              'px;height:' +
              H +
              'px;background-image:url(' +
              JSON.stringify(MX.src).slice(1, -1).replace(/[()]/g, '') +
              ');background-size:' +
              bw.toFixed(1) +
              'px ' +
              bh.toFixed(1) +
              'px;background-position:' +
              ox.toFixed(1) +
              'px ' +
              oy.toFixed(1) +
              'px',
          };
        })()
      : null;
    const outDims =
      MX && MX.kind === 'img'
        ? (() => {
            const a = MX.aw / MX.ah,
              L = MX.out;
            return (a >= 1 ? L : Math.round(L * a)) + ' × ' + (a >= 1 ? Math.round(L / a) : L) + ' px';
          })()
        : '';
    const mxv = MX
      ? {
          isImg: MX.kind === 'img',
          isVid: MX.kind === 'video',
          title: MX.kind === 'img' ? MXT.tImg : MXT.tVid,
          info:
            MX.name +
            ' · ' +
            (MX.kb >= 1024 ? (MX.kb / 1024).toFixed(1) + ' MB' : MX.kb + ' KB') +
            (MX.kind === 'img' ? ' · ' + MX.nw + ' × ' + MX.nh + ' px' : ''),
          ratio: MX.aw + ':' + MX.ah,
          boxStyle: mxBox.bg,
          vidBox: 'width:' + mxBox.W + 'px;height:' + mxBox.H + 'px',
          vidStyle:
            'object-position:' +
            MX.px +
            '% ' +
            MX.py +
            '%;transform:scale(' +
            MX.zoom +
            ');transform-origin:' +
            MX.px +
            '% ' +
            MX.py +
            '%',
          src: MX.src,
          zoom: String(MX.zoom),
          px: String(MX.px),
          py: String(MX.py),
          zoomTxt: Math.round(MX.zoom * 100) + '%',
          outDims,
          sizes: [600, 900, 1200].map((n) => ({
            label: MXT.sz[n],
            cls: MX.out === n ? 'on' : '',
            pick: () =>
              upMx({
                out: n,
              }),
          })),
          q: String(Math.round((MX.q || 0.85) * 100)),
          qTxt: Math.round((MX.q || 0.85) * 100) + '%',
          dur: String(MX.dur || 0),
          t0: String(MX.t0 || 0),
          t1: String(MX.t1 || 0),
          t0Txt: (MX.t0 || 0).toFixed(1) + 's',
          t1Txt: (MX.t1 || 0).toFixed(1) + 's',
          lenTxt: MXT.len(Math.max(0, (MX.t1 || 0) - (MX.t0 || 0)).toFixed(1)),
          hasDur: (MX.dur || 0) > 0,
          busy: (MX.prog || -1) >= 0,
          notBusy: !((MX.prog || -1) >= 0),
          progTxt: Math.round(Math.max(0, MX.prog || 0) * 100) + '%',
          progStyle: 'width:' + Math.round(Math.max(0, MX.prog || 0) * 100) + '%',
          vsizes: [640, 960, 1280].map((n) => ({
            label: MXT.vsz[n],
            cls: (MX.out || 960) === n ? 'on' : '',
            pick: () =>
              upMx({
                out: n,
              }),
          })),
        }
      : {
          isImg: false,
          isVid: false,
          title: '',
          info: '',
          ratio: '',
          boxStyle: '',
          vidBox: '',
          vidStyle: '',
          src: '',
          zoom: '1',
          px: '50',
          py: '50',
          zoomTxt: '',
          outDims: '',
          sizes: [],
          q: '85',
          qTxt: '',
          dur: '0',
          t0: '0',
          t1: '0',
          t0Txt: '',
          t1Txt: '',
          lenTxt: '',
          hasDur: false,
          busy: false,
          notBusy: true,
          progTxt: '',
          progStyle: '',
          vsizes: [],
        };
    const applyMx = () => {
      const m = this.state.mx;
      if (!m) return;
      if (m.kind === 'video') {
        upRf({
          video: m.src,
          vz: m.zoom,
          vx: m.px,
          vy: m.py,
        });
        autoCover(m.src);
        set({
          mx: null,
        });
        self.flash(X.up.vidOk, 'ok');
        return;
      }
      this.cropImg(m).then((url) => {
        if (url === m.src && !/^data:/.test(url)) {
          self.flash(MXT.corsFail, 'warn');
          return;
        }
        if (m.target === 'slide') {
          upEd({
            img: url,
          });
          self.flash(XC.imgOk, 'ok');
        } else if (m.target === 'prod') {
          setImgs((a) =>
            m.idx == null || m.idx >= a.length ? a.concat([url]) : a.map((u, j) => (j === m.idx ? url : u))
          );
          self.flash(MXT.prodOk, 'ok');
        } else {
          upRf({
            cover: url,
          });
          self.flash(X.up.coverOk, 'ok');
        }
        this.setState({
          mx: null,
        });
      });
    };
    const exportVid = () => {
      const m = this.state.mx;
      if (!m || m.kind !== 'video' || m.prog >= 0) return;
      upMx({
        prog: 0,
      });
      this.cropVideo(m, (p) =>
        this.setState((st) => ({
          mx: st.mx
            ? Object.assign({}, st.mx, {
                prog: p,
              })
            : null,
        }))
      )
        .then((r) => {
          upRf({
            video: r.url,
            vz: 1,
            vx: 50,
            vy: 50,
          });
          autoCover(r.url);
          set({
            mx: null,
          });
          self.flash(MXT.vidDone(r.kb >= 1024 ? (r.kb / 1024).toFixed(1) + ' MB' : r.kb + ' KB'), 'ok');
        })
        .catch((e) => {
          upMx({
            prog: -1,
          });
          self.flash(e && e.message === 'cors' ? MXT.vidCors : MXT.vidFail, 'warn');
        });
    };
    const mxvm = {
      mxOpen: !!MX && isAdmin,
      mxv,
      exportVid,
      onMxT0: (e) => {
        const v = parseFloat(e.target.value) || 0;
        this.setState((st) =>
          st.mx
            ? {
                mx: Object.assign({}, st.mx, {
                  t0: Math.min(v, Math.max(0, st.mx.t1 - 0.5)),
                  t1: Math.min(st.mx.t1, v + 60),
                }),
              }
            : null
        );
      },
      onMxT1: (e) => {
        const v = parseFloat(e.target.value) || 0;
        this.setState((st) =>
          st.mx
            ? {
                mx: Object.assign({}, st.mx, {
                  t1: Math.max(v, st.mx.t0 + 0.5),
                  t0: Math.max(st.mx.t0, v - 60),
                }),
              }
            : null
        );
      },
      cropSlideImg: () => {
        const e = this.state.ed;
        openMxUrl((e && e.img) || HERO_IMG, 'slide', 4, 5);
      },
      cropRfCover: () => {
        const r = this.state.rf;
        if (r && r.cover) openMxUrl(r.cover, 'cover', 9, 16);
      },
      cropRfVideo: () => {
        const r = this.state.rf;
        if (r && r.video) openMxVid(r.video, MXT.current, 0);
      },
      upProdImg: () =>
        this.pickFiles('image/*', false, (fs) => {
          const f = fs[0];
          if (!f || !/^image\//.test(f.type)) {
            self.flash(XC.imgBad, 'warn');
            return;
          }
          if (f.size > 10 * 1024 * 1024) {
            self.flash(XC.imgBig, 'warn');
            return;
          }
          this.loadImg(f, 2400).then((r) => {
            if (r)
              set({
                mx: {
                  kind: 'img',
                  target: 'prod',
                  idx: null,
                  src: r.url,
                  nw: r.w,
                  nh: r.h,
                  name: f.name,
                  kb: Math.round(f.size / 1024),
                  zoom: 1,
                  px: 50,
                  py: 50,
                  aw: 4,
                  ah: 5,
                  out: 900,
                  q: 0.85,
                },
              });
          });
        }),
      closeMx: () => {
        const m = this.state.mx;
        if (m && m.kind === 'video') {
          try {
            URL.revokeObjectURL(m.src);
          } catch (e) {}
        }
        set({
          mx: null,
        });
      },
      applyMx,
      onMxZoom: (e) =>
        upMx({
          zoom: Math.min(3, Math.max(1, parseFloat(e.target.value) || 1)),
        }),
      onMxX: (e) =>
        upMx({
          px: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
        }),
      onMxY: (e) =>
        upMx({
          py: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
        }),
      onMxQ: (e) =>
        upMx({
          q: Math.min(95, Math.max(50, parseFloat(e.target.value) || 85)) / 100,
        }),
      mxReset: () =>
        upMx({
          zoom: 1,
          px: 50,
          py: 50,
        }),
      mxZoomIn: () =>
        upMx({
          zoom: Math.min(3, Math.round((((this.state.mx || {}).zoom || 1) + 0.1) * 10) / 10),
        }),
      mxZoomOut: () =>
        upMx({
          zoom: Math.max(1, Math.round((((this.state.mx || {}).zoom || 1) - 0.1) * 10) / 10),
        }),
    };
    const xvm = {
      ...mxvm,
      ...umvm,
      ...evm,
      heroPrev,
      heroEdited,
      resetHero,
      viewHero,
      rfOpen: !!rf && isAdmin,
      rfv: rfvm,
      rfTitle: rf && rf.id ? X.reelEditTitle : X.reelAddTitle,
      rfCta: rf && rf.id ? A.saveChanges : X.reelAddCta,
      rfErrText: rf && rf.err ? X.reelErr[rf.err] : '',
      rfSamples,
      rfProds,
      closeRf: () =>
        set({
          rf: null,
        }),
      saveRf,
      onRfName: (e) =>
        upRf({
          name: e.target.value,
        }),
      onRfNameKm: (e) =>
        upRf({
          nameKm: e.target.value,
        }),
      onRfEn: (e) =>
        upRf({
          en: e.target.value,
        }),
      onRfKm: (e) =>
        upRf({
          km: e.target.value,
        }),
      onRfVideo: (e) =>
        upRf({
          video: e.target.value.trim(),
        }),
      onRfCover: (e) =>
        upRf({
          cover: e.target.value.trim(),
        }),
      onRfDur: (e) =>
        upRf({
          dur: e.target.value,
        }),
      toggleRfVis: () =>
        upRf({
          visible: !(s.rf && s.rf.visible),
        }),
      upRfVideo: () =>
        this.pickFiles('video/*', false, (fs) => {
          const f = fs[0];
          if (!f || !/^video\//.test(f.type)) {
            self.flash(X.up.vidBad, 'warn');
            return;
          }
          if (f.size > 50 * 1024 * 1024) {
            self.flash(X.up.vidBig, 'warn');
            return;
          }
          openMxVid(URL.createObjectURL(f), f.name, Math.round(f.size / 1024));
        }),
      upRfCover: () => this.pickFiles('image/*', false, (fs) => openMxImg(fs[0], 'cover', 9, 16)),
      clearRfVideo: () =>
        upRf({
          video: '',
        }),
      rfCoverFromVideo: () => {
        const v = this.state.rf && this.state.rf.video;
        if (!v) {
          self.flash(X.up.frameNoVid, 'warn');
          return;
        }
        captureVideoFrame(v).then((cover) => {
          if (!cover) {
            self.flash(X.up.frameFail, 'warn');
            return;
          }
          upRf({ cover });
          self.flash(X.up.frameOk, 'ok');
        });
      },
      clearRfCover: () =>
        upRf({
          cover: '',
        }),
      rfHasVideoPrev: !!rfv.video && rfv.video.indexOf('http') !== 0 ? true : !!rfv.video,
      tabReels: s.tab === 'reels',
      tabCats: s.tab === 'cats',
      tabSite: s.tab === 'site',
      reelRows,
      addReel,
      noReels: reelRows.length === 0,
      reelCountText: X.reelCount(reelRows.length),
      addCat,
      siteHero,
      siteCaps,
      siteWay,
      policyRows2,
      formImgs,
      imgPresets,
      coverPresets,
      noFormImgs: formImgs.length === 0,
      formImgErr: f && f.imgErr ? X.badUrl : '',
      onImgUrl,
      addImgUrl,
      uploadImgs,
    };
    const co = s.co;
    return {
      toStyle,
      currency: s.cur,
      khrRate: s.khrRate,
      isGuest,
      isCustomer,
      isAdmin,
      isStore,
      segPos: isAdmin ? 'p2' : isCustomer ? 'p1' : 'p0',
      guestCls: isGuest ? 'on' : '',
      custCls: isCustomer ? 'on' : '',
      adminCls: isAdmin ? 'on' : '',
      toGuest: () => {
        set({
          role: 'guest',
          page: 'shop',
          cartOpen: false,
          pid: null,
          notesOpen: false,
          auth: null,
        });
        self.startTyping();
      },
      toCustomer: () => {
        if (isCustomer) return;
        if (isAdmin)
          set({
            role: 'guest',
            page: 'shop',
          });
        openAuth('login', '', '');
        self.startTyping();
      },
      storeCls: isStore ? '' : 'store-off',
      fabCls: isAdmin ? 'adm' : '',
      toAdmin: () => {
        if (isAdmin) return;
        if (s.adminAuthed) {
          set({
            role: 'admin',
            reel: null,
            pid: null,
            cartOpen: false,
            notesOpen: false,
            auth: null,
            rv: null,
            policyKey: '',
          });
          return;
        }
        set({
          role: 'guest',
          page: 'shop',
          cartOpen: false,
          pid: null,
          reel: null,
          rv: null,
          policyKey: '',
          auth: {
            mode: 'admin',
            email: 'admin@thelittlecloset.example',
            pw: '',
            name: '',
            err: '',
            note: '',
            after: '',
          },
        });
      },
      adminSignOut: () => {
        set({
          role: 'guest',
          page: 'shop',
          adminAuthed: false,
          auth: null,
        });
        self.flash(A.x.pf.adminOut, 'ok');
        self.startTyping();
      },
      hasStrip: !!ban,
      stripText: ban ? (isKm && ban.km ? ban.km : ban.en) : '',
      curSym: s.cur === 'KHR' ? '៛' : '$',
      curCode: s.cur === 'KHR' ? 'KHR' : 'USD',
      curTogLabel:
        (isKm ? 'ប្តូររូបិយប័ណ្ណ៖ ' : 'Switch currency: ') + (s.cur === 'KHR' ? 'KHR → USD' : 'USD → KHR'),
      toggleCur: () =>
        set({
          cur: s.cur === 'KHR' ? 'USD' : 'KHR',
        }),
      usdCls: s.cur === 'USD' ? 'on' : '',
      khrCls: s.cur === 'KHR' ? 'on' : '',
      isUsd: s.cur === 'USD',
      isKhr: s.cur === 'KHR',
      setUsd: () =>
        set({
          cur: 'USD',
        }),
      setKhr: () =>
        set({
          cur: 'KHR',
        }),
      contactTg: () => self.flash(D.fn.tTg),
      contactMs: () => self.flash(D.fn.tMs),
      contactPh: () => self.flash(D.fn.tPh),
      lang: s.lang,
      rootLang: s.lang,
      kmc: isKm ? 'km' : '',
      uiCls:
        (isKm ? 'kmui' : '') +
        (s.theme === 'dark' ? ' dark' : '') +
        ' tpl-' +
        (s.theme === 'dark' ? s.tplD : s.tplL),
      theme: s.theme,
      isDark: s.theme === 'dark',
      themeAria:
        s.theme === 'dark'
          ? isKm
            ? 'ប្ដូរទៅរចនាប័ទ្មភ្លឺ'
            : 'Switch to light theme'
          : isKm
            ? 'ប្ដូរទៅរចនាប័ទ្មងងឹត'
            : 'Switch to dark theme',
      toggleTheme: () => {
        const nt = s.theme === 'dark' ? 'light' : 'dark';
        set({
          theme: nt,
        });
        try {
          storage.write(THEME_KEY, nt);
        } catch (e) {}
      },
      khOn: isKm ? 'on' : '',
      enOn: isKm ? '' : 'on',
      socOpen: !!s.socOpen,
      socCls: s.socOpen ? 'open' : '',
      toggleSoc: () =>
        set({
          socOpen: !s.socOpen,
        }),
      isKm,
      isEn: !isKm,
      setKm: () => {
        if (s.lang !== 'km') {
          set({
            lang: 'km',
          });
          self.startTyping('km');
        }
      },
      setEn: () => {
        if (s.lang !== 'en') {
          set({
            lang: 'en',
          });
          self.startTyping('en');
        }
      },
      toggleLang: () => {
        const nl = s.lang === 'km' ? 'en' : 'km';
        set({
          lang: nl,
        });
        self.startTyping(nl);
      },
      heroImg: HERO_IMG,
      way: wayFor(reelCards.length > 0),
      goReelsSec,
      goShopSec,
      goInfoSec,
      goTopSec,
      doneSteps: poDone ? trackSteps(poDone) : [],
      doneId: s.placed || '',
      doneMethod: poDone ? D.pay[poDone.pay].t : '',
      doneTotal: poDone ? fmt(poDone.total, true) : '',
      rl: RL,
      hasReels: reelCards.length > 0,
      reelCards,
      reelSegs,
      rm,
      reelOpen: !!rCur && isStore,
      reelStripPrev: stripBy(-1),
      reelStripNext: stripBy(1),
      closeReel: () =>
        set({
          reel: null,
        }),
      reelPrev: reelGo(-1),
      reelNext: reelGo(1),
      reelShop,
      reelToggle: () =>
        set({
          reel: Object.assign({}, s.reel, {
            playing: !s.reel.playing,
          }),
        }),
      reelMute: () =>
        set({
          reel: Object.assign({}, s.reel, {
            muted: !s.reel.muted,
          }),
        }),
      ad: Object.assign({}, A, {
        orderNLabel: A.orderN(ao.id),
      }),
      ui: Object.assign({}, D.ui, siteUi, {
        thanks: D.fn.thanks(firstName),
        confirmed: D.fn.confirmed(s.placed),
        doneNote: D.fn.doneNote(poDone ? poDone.pay : 'cod'),
        okChip: poDone && poDone.paid ? D.ui.paidDone : D.ui.confirmedChip,
      }),
      goHome: () => {
        set({
          page: 'shop',
        });
        window.scrollTo({
          top: 0,
          behavior: 'smooth',
        });
      },
      navCats,
      searchOpen: s.searchOpen,
      toggleSearch: () =>
        set({
          searchOpen: !s.searchOpen,
          menuOpen: false,
        }),
      q: s.q,
      menuOpen: s.menuOpen,
      toggleMenu: () =>
        set({
          menuOpen: !s.menuOpen,
          searchOpen: false,
        }),
      mWish: () => {
        set({
          menuOpen: false,
        });
        if (isCustomer)
          set({
            page: 'account',
            acctTab: 'wish',
          });
        else openAuth('login', D.ui.noteWish, '');
      },
      mAcct: () => {
        set({
          menuOpen: false,
          page: 'profile',
        });
        pgTop();
      },
      mNotes: () =>
        set({
          menuOpen: false,
          notesOpen: true,
        }),
      mLogin: () => {
        set({
          menuOpen: false,
        });
        openAuth('login', '', '');
      },
      asideOpen: s.asideOpen,
      asideCls: (s.asideOpen ? 'open' : '') + (s.asideMini ? ' mini' : ''),
      asideMini: !!s.asideMini,
      toggleMini: () =>
        set({
          asideMini: !s.asideMini,
        }),
      toggleAside: () =>
        set({
          asideOpen: !s.asideOpen,
        }),
      clearQ: () =>
        set({
          q: '',
        }),
      onQ: (e) => {
        const v = e.target.value;
        set({
          q: v,
          page: 'shop',
        });
        if (v && !s.q) scrollShop();
      },
      wishLabel: D.fn.wishLabel(s.wish.length),
      hasWish: isCustomer && s.wish.length > 0,
      wishCount: s.wish.length,
      openWishlist: () => {
        if (isCustomer)
          set({
            page: 'account',
            acctTab: 'wish',
          });
        else openAuth('login', D.ui.noteWish, '');
      },
      notesLabel: D.fn.notesLabel(unread),
      notesOpen: s.notesOpen && isCustomer,
      hasUnread: unread > 0,
      unreadCount: unread,
      toggleNotes: () => {
        if (s.notesOpen) closeNotes();
        else
          set({
            notesOpen: true,
          });
      },
      initial: (s.prof.name.trim().charAt(0) || 'A').toUpperCase(),
      openAccount: () => {
        set({
          page: 'profile',
        });
        pgTop();
      },
      openLogin: () => openAuth('login', '', ''),
      cartLabel: D.fn.cartLabel(count),
      cartCount: count,
      hasCount: count > 0,
      itemsNText: A.x.itemsN(count),
      openCart: () =>
        set({
          cartOpen: true,
          step: 'cart',
        }),
      heroSr: {
        e: TX[0].join(''),
        h: TX[1].join('') + ' ' + TX[2].join(''),
        s: TX[3].join(''),
      },
      t0: tp(0),
      r0: rp(0),
      k0: kc(0),
      t1: tp(1),
      r1: rp(1),
      k1: kc(1),
      t2: tp(2),
      r2: rp(2),
      k2: kc(2),
      t3: tp(3),
      r3: rp(3),
      k3: kc(3),
      recentItems: (s.recent || [])
        .map((id) => s.products.find((p) => p.id === id))
        .filter(Boolean)
        .map((p) =>
          Object.assign(vmP(p), {
            open: openProduct(p),
          })
        ),
      hasRecent: (s.recent || []).length > 0,
      booting: !!s.boot && isStore,
      mqItems: A.x.cr.mq.concat(A.x.cr.mq).map((t) => ({
        t,
      })),
      hot: (() => {
        const p = s.products.find((x) => x.id === 1) || s.products[0];
        return {
          name: pnOf(p),
          price: fmt(p.price),
          aria: A.x.an.shop + ': ' + pnOf(p),
          open: openProduct(p),
        };
      })(),
      heroSlides,
      heroKey: curSlide,
      heroBtn: HERO_COPY[isKm ? 'km' : 'en'][self.heroCopyIdx()].btn || siteUi.shopBtn || D.ui.shopBtn,
      caption: caps[curSlide] || '',
      dots,
      multiSlide: NS > 1,
      prevLook: goSlide(curSlide - 1),
      nextLook: goSlide(curSlide + 1),
      orbOn: !!s.orbOn,
      orbCls: s.orbOn ? 'on' : '',
      orbFrame: 'of-' + ((slideList[curSlide] || {}).frame || 'arch'),
      orbTab: s.orbOn ? '0' : '-1',
      toggleOrb: () =>
        set({
          orbOn: !s.orbOn,
        }),
      pauseCar: () => {
        this._hover = true;
      },
      resumeCar: () => {
        this._hover = false;
      },
      shopNow: goCat('All'),
      shopDresses: goCat(activeCats.some((c) => c.id === 'skirts') ? 'skirts' : 'All'),
      social: () => self.flash(D.fn.social),
      pageShop,
      pageAccount,
      pageEdit: pageEditP,
      pageProfile,
      vip: (() => {
        const pts = Math.floor(myPaid.reduce((a, o) => a + o.total, 0));
        const T = [
          ['silver', 0],
          ['gold', 150],
          ['rose', 400],
        ];
        let ti = 0;
        T.forEach((t, i) => {
          if (pts >= t[1]) ti = i;
        });
        const nx = T[ti + 1];
        const pct = nx ? Math.round(((pts - T[ti][1]) / (nx[1] - T[ti][1])) * 100) : 100;
        return {
          pts: String(pts),
          tier: 'v-' + T[ti][0],
          tierName: A.x.an.tiers[T[ti][0]],
          barStyle: '--w:' + Math.max(4, pct) + '%',
          nextTxt: nx ? A.x.an.toNext(nx[1] - pts, A.x.an.tiers[nx[0]]) : A.x.an.top,
          perks: A.x.an.perkList[T[ti][0]].map((t) => ({
            t,
          })),
          flip: s.vipFlip ? 'flipped' : '',
          flipped: !!s.vipFlip,
          toggle: () =>
            set({
              vipFlip: !s.vipFlip,
            }),
        };
      })(),
      soBusy: !!s.soBusy,
      soCls: s.soBusy ? 'busy' : '',
      soTxt: s.soBusy ? A.x.pf.signingOut : D.ui.signOut,
      signOutP: () => {
        if (s.soBusy) return;
        set({
          soBusy: true,
        });
        setTimeout(
          () => {
            this.setState({
              soBusy: false,
            });
            this.setState({
              role: 'guest',
              page: 'shop',
              notesOpen: false,
              cartOpen: false,
            });
            self.flash(D.fn.tOut);
            self.startTyping();
          },
          this.authDelay == null ? 700 : this.authDelay
        );
      },
      profStats2: [
        {
          n: myPaid.length,
          l: A.x.stOrders,
          icon: 'M5 8h14l-1 12H6L5 8zM9 8a3 3 0 016 0',
          tone: 't1',
          go: () => {
            set({
              page: 'account',
              acctTab: 'orders',
            });
            pgTop();
          },
        },
        {
          n: myPaid.filter((o) => ['PACKING', 'SHIPPED'].indexOf(o.status) >= 0).length,
          l: A.x.stActive,
          icon: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
          tone: 't2',
          go: () => {
            set({
              page: 'account',
              acctTab: 'orders',
            });
            pgTop();
          },
        },
        {
          n: s.wish.length,
          l: A.x.stWish,
          icon: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
          tone: 't3',
          go: () => {
            set({
              page: 'account',
              acctTab: 'wish',
            });
            pgTop();
          },
        },
        {
          n: count,
          l: A.x.stCart,
          icon: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z',
          tone: 't4',
          go: () =>
            set({
              cartOpen: true,
              step: 'cart',
            }),
        },
      ].map((x) =>
        Object.assign({}, x, {
          n: String(x.n),
        })
      ),
      profPhone: (s.prof.phone || '').trim() || A.x.noPhone,
      profStats: [
        {
          n: myPaid.length,
          l: A.x.stOrders,
        },
        {
          n: myPaid.filter((o) => ['PACKING', 'SHIPPED'].indexOf(o.status) >= 0).length,
          l: A.x.stActive,
        },
        {
          n: s.wish.length,
          l: A.x.stWish,
        },
        {
          n: count,
          l: A.x.stCart,
        },
      ].map((x) => ({
        n: String(x.n),
        l: x.l,
      })),
      goAcct: (t) => () => {
        set({
          page: 'account',
          acctTab: t,
        });
        pgTop();
      },
      goOrdersP: () => {
        set({
          page: 'account',
          acctTab: 'orders',
        });
        pgTop();
      },
      goWishP: () => {
        set({
          page: 'account',
          acctTab: 'wish',
        });
        pgTop();
      },
      goAddrP: () => {
        set({
          page: 'account',
          acctTab: 'addr',
        });
        pgTop();
      },
      tiles,
      sizeChips,
      shown,
      hasResults: list.length > 0,
      noResults: list.length === 0,
      countText: D.fn.count(list.length),
      sort: s.sort,
      onSort: (e) =>
        set({
          sort: e.target.value,
        }),
      clearFilters: () =>
        set({
          cat: 'All',
          size: '',
          q: '',
        }),
      openPolShip: () =>
        set({
          policyKey: 'shipping',
        }),
      openPolReturn: () =>
        set({
          policyKey: 'returns',
        }),
      openPolPrivacy: () =>
        set({
          policyKey: 'privacy',
        }),
      pmOpen,
      pm,
      gal,
      gthumbs,
      pmColors,
      pmSizes,
      pmReviews,
      sgCells,
      sgOpen: s.sgOpen,
      sgMark: s.sgOpen ? '−' : '+',
      toggleSg: () =>
        set({
          sgOpen: !s.sgOpen,
        }),
      selColorName,
      qty: s.qty,
      sizeErr: s.sizeErr,
      closePm: () =>
        set({
          pid: null,
        }),
      pmDec: () =>
        set({
          qty: Math.max(1, s.qty - 1),
        }),
      pmInc: () =>
        set({
          qty: Math.min(selVar ? Math.min(selVar.stock, 10) : 10, s.qty + 1),
        }),
      addToCart,
      cartOpen: s.cartOpen && isStore,
      closeCart: () =>
        set({
          cartOpen: false,
          step: s.step === 'done' ? 'cart' : s.step,
        }),
      stepCart: s.step === 'cart',
      stepForm: s.step === 'form',
      stepPay: s.step === 'pay',
      stepPay2: s.step === 'pay2',
      stepDone: s.step === 'done',
      st1Cls: s.step === 'pay2' ? 'done' : 'cur',
      st2Cls: s.step === 'pay2' ? 'cur' : '',
      cartTitle: D.fn.cartTitle(count),
      lines: cartLines,
      hasLines: cartLines.length > 0,
      noLines: cartLines.length === 0,
      guestNote: isGuest && cartLines.length > 0,
      freeMsg: D.fn.freeMsg(subtotal >= s.freeThr, fmt(need)),
      shipPct: Math.min(100, Math.round((subtotal / s.freeThr) * 100)) + '%',
      subtotalText: fmt(subtotal),
      shippingText: shipFee === 0 ? D.fn.free : fmt(shipFee),
      totalText: fmt(total, true),
      totalAlt: alt(total),
      itemsText: D.fn.items(count),
      checkoutCta: isGuest ? D.ui.checkoutSignIn : D.ui.checkoutTitle,
      toCheckout,
      backToCart: () =>
        set({
          step: 'cart',
        }),
      keepShopping: () => {
        set({
          cartOpen: false,
          step: 'cart',
          page: 'shop',
        });
        scrollShop();
      },
      co,
      cl,
      coErr: ['stock', 'phone', 'needLoc', 'needProv'].indexOf(s.coErr) >= 0,
      coErrText:
        s.coErr === 'stock'
          ? D.ui.stockErr
          : s.coErr === 'needLoc'
            ? D.ui.locNeed
            : s.coErr === 'needProv'
              ? D.ui.needProv
              : D.ui.needPhone,
      isPP: !isProvCo,
      isProv: isProvCo,
      destPPCls: isProvCo ? '' : 'on',
      destProvCls: isProvCo ? 'on' : '',
      setPP: () =>
        updCo({
          dest: 'pp',
        }),
      setProv: () =>
        updCo({
          dest: 'prov',
        }),
      provVal: s.co.prov || '',
      branchVal: s.co.branch || '',
      onProv: (e) =>
        updCo({
          prov: e.target.value,
        }),
      onBranch: (e) =>
        updCo({
          branch: e.target.value,
        }),
      sumHead: isProvCo ? D.ui.provTitle : D.ui.locTitle,
      sumMain: isProvCo ? (s.co.prov || '').trim() : cl.pinText,
      sumNote: isProvCo ? (s.co.branch || '').trim() : cl.note || '',
      hasSumNote: isProvCo ? !!(s.co.branch || '').trim() : !!cl.note,
      coName: s.prof.name,
      coPhone: s.prof.phone,
      onCoName: (e) =>
        set({
          prof: Object.assign({}, s.prof, {
            name: e.target.value,
          }),
          coErr: '',
        }),
      onCoPhone: (e) =>
        set({
          prof: Object.assign({}, s.prof, {
            phone: e.target.value,
          }),
          coErr: '',
        }),
      phoneCls:
        ((s.prof.phone || '').trim() && !validPhone(s.prof.phone)) || !s.prof.name.trim() ? 'warn' : '',
      phoneBad: !!(((s.prof.phone || '').trim() && !validPhone(s.prof.phone)) || !s.prof.name.trim()),
      sumLoc: isProvCo ? (s.co.prov || '').trim() || '—' : cl.has ? cl.pinText : '—',
      hasSaved: isCustomer && savedChips.length > 0,
      savedChips,
      payOpts,
      toPay,
      confirmPay,
      backToLoc: () =>
        set({
          step: 'form',
          coErr: '',
        }),
      pay2Khqr: payId === 'khqr',
      pay2Aba: payId === 'aba',
      dqrPath: this.qrPath('NEW' + s.nextOrd),
      payOrderId: s.payOrderId,
      payActive,
      payExpired,
      payClock: clock(((po && po.reservedUntil) || 0) - now),
      payStLabel: po ? D.st[po.status] : '',
      payStCls: po ? 'st-' + po.status : '',
      payTotal: po ? fmt(po.total, true) : '',
      payTotalAlt: po ? alt(po.total) : '',
      payIsKhqr: !!po && po.pay === 'khqr',
      payIsAba: !!po && po.pay === 'aba',
      qrPath,
      abaRedirect: () => self.flash(D.fn.tAba),
      simulatePaid,
      payLater: () => {
        set({
          cartOpen: false,
          step: 'cart',
        });
        self.flash(D.fn.tLater);
      },
      simulateTimeout: () => {
        if (po) self.expire([po.id]);
      },
      viewMyOrders: () =>
        set({
          cartOpen: false,
          step: 'cart',
          page: 'account',
          acctTab: 'orders',
        }),
      authOpen,
      auth,
      authLogin: am === 'login',
      authAdmin: am === 'admin',
      authBusy: !!auth.busy,
      busyCls: auth.busy ? 'busy' : '',
      signBtnTxt: auth.busy ? A.x.pf.signingIn : D.ui.signIn,
      adminBtnTxt: auth.busy ? A.x.pf.signingIn : A.x.pf.adminBtn,
      authRegister: am === 'register',
      authVerify: am === 'verify',
      authForgot: am === 'forgot',
      authSent: am === 'sent',
      authTitle: titles[am][0],
      authSub: titles[am][1],
      authNoteOn: !!auth.note && am === 'login',
      authNote: auth.note,
      authErrOn: !!auth.err,
      authErr: auth.err ? D.ui[auth.err] || OT[auth.err] || A.x.pf[auth.err] || '' : '',
      authOtp: am === 'otp',
      authNewPw: am === 'newpw',
      otpDemo: OT.demo(auth.email || ''),
      otpCode: auth.otp || '',
      otpIn: auth.otpIn || '',
      otpLeft: OT.left(Math.max(0, 5 - (auth.tries || 0))),
      pw1: auth.pw1 || '',
      pw2: auth.pw2 || '',
      authSentTo: am === 'sent' ? D.fn.resetSent(auth.email) : D.fn.sentTo(auth.email),
      closeAuth: () =>
        set({
          auth: null,
        }),
      onAuthEmail: (e) =>
        upAuth({
          email: e.target.value,
        }),
      onAuthPw: (e) =>
        upAuth({
          pw: e.target.value,
        }),
      onAuthName: (e) =>
        upAuth({
          name: e.target.value,
        }),
      goLogin: () =>
        upAuth({
          mode: 'login',
        }),
      goRegister: () =>
        upAuth({
          mode: 'register',
        }),
      goForgot: () =>
        upAuth({
          mode: 'forgot',
        }),
      doLogin: () => {
        if (auth.busy) return;
        if (!okEmail(auth.email)) return failAuth('errEmail');
        if (!auth.pw) return failAuth('errPw');
        const lu = s.users.find((x) => x.email.toLowerCase() === auth.email.trim().toLowerCase());
        if (lu && lu.pw && lu.pw !== auth.pw) return failAuth('errWrongPw');
        if (lu && lu.role === 'admin') return failAuth('errUseAdmin');
        withBusy(() =>
          signIn(auth.after, {
            email: auth.email.trim(),
          })
        );
      },
      doAdminLogin: () => {
        if (auth.busy) return;
        if (!okEmail(auth.email)) return failAuth('errEmail');
        if (!auth.pw) return failAuth('errPw');
        const em = auth.email.trim().toLowerCase();
        const u = s.users.find((x) => x.email.toLowerCase() === em);
        if (!u || u.role !== 'admin') return failAuth('errNotAdmin');
        if (u.status !== 'active') return failAuth('errAdminSusp');
        if ((u.pw || 'admin123') !== auth.pw) return failAuth('errWrongPw');
        withBusy(() => {
          set({
            role: 'admin',
            adminAuthed: true,
            adminName: u.name,
            auth: null,
            reel: null,
            pid: null,
            cartOpen: false,
            notesOpen: false,
            rv: null,
            policyKey: '',
          });
          self.flash(A.x.pf.adminIn(u.name), 'ok');
        });
      },
      doRegister: () => {
        if (!auth.name.trim()) return failAuth('errName');
        if (!okEmail(auth.email)) return failAuth('errEmail');
        if (auth.pw.length < 6) return failAuth('errPw6');
        upAuth({
          mode: 'verify',
        });
      },
      doVerify: () =>
        signIn(auth.after, {
          name: auth.name.trim() || s.prof.name,
          email: auth.email.trim(),
        }),
      resendVerify: () => self.flash(D.fn.sentTo(auth.email)),
      doForgot: () => {
        if (!okEmail(auth.email)) return failAuth('errEmail');
        const em = auth.email.trim().toLowerCase();
        const u =
          s.users.find((x) => x.email.toLowerCase() === em) ||
          (s.prof.email.toLowerCase() === em
            ? {
                email: s.prof.email,
              }
            : null);
        if (!u) return failAuth('errNoAcct');
        sendOtp('otp');
      },
      onOtpIn: (e) =>
        upAuth({
          otpIn: cleanOtpInput(e.target.value),
        }),
      doOtp: () => {
        const a = this.state.auth;
        if (Date.now() > (a.otpExp || 0)) return failAuth('errExp');
        if ((a.tries || 0) >= 5) return failAuth('errMax');
        if ((a.otpIn || '').trim() !== a.otp) {
          set({
            auth: Object.assign({}, a, {
              tries: (a.tries || 0) + 1,
              err: (a.tries || 0) + 1 >= 5 ? 'errMax' : 'errCode',
            }),
          });
          return;
        }
        upAuth({
          mode: 'newpw',
          pw1: '',
          pw2: '',
          otp: '',
          otpIn: '',
        });
      },
      resendOtp: () => {
        sendOtp('otp');
        self.flash(OT.resent, 'ok');
      },
      onPw1: (e) =>
        upAuth({
          pw1: e.target.value,
        }),
      onPw2: (e) =>
        upAuth({
          pw2: e.target.value,
        }),
      doNewPw: () => {
        const a = this.state.auth;
        if ((a.pw1 || '').length < 6) return failAuth('errPw6');
        if (a.pw1 !== a.pw2) return failAuth('errMatch');
        const em = a.email.trim().toLowerCase();
        set({
          users: s.users.map((u) =>
            u.email.toLowerCase() === em
              ? Object.assign({}, u, {
                  pw: a.pw1,
                })
              : u
          ),
          auth: Object.assign({}, a, {
            mode: 'login',
            pw: '',
            pw1: '',
            pw2: '',
            err: '',
            note: OT.saved,
          }),
        });
        self.flash(OT.saved, 'ok');
      },
      acctHello: D.fn.hello(s.prof.name),
      backToShop: () => {
        set({
          page: 'shop',
        });
        window.scrollTo({
          top: 0,
        });
      },
      hasHidden: nHidden > 0,
      hiddenText: s.showHidden
        ? A.x
            .showHidden(nHidden)
            .replace(
              /^Show removed orders|^បង្ហាញការបញ្ជាទិញដែលបានដក/,
              isKm ? 'លាក់ការបញ្ជាទិញដែលបានដក' : 'Hide removed orders'
            )
        : A.x.showHidden(nHidden),
      toggleHidden: () =>
        set({
          showHidden: !s.showHidden,
        }),
      acctNav,
      tabProfile: s.acctTab === 'profile',
      tabAddr: s.acctTab === 'addr',
      tabWish: s.acctTab === 'wish',
      tabOrders: s.acctTab === 'orders',
      signOut: () => {
        set({
          role: 'guest',
          page: 'shop',
          notesOpen: false,
          cartOpen: false,
        });
        self.flash(D.fn.tOut);
        self.startTyping();
      },
      prof: s.prof,
      profLocText,
      hasProfMap: !!s.prof.loc,
      profMapUrl: s.prof.loc ? mapUrlOf(s.prof.loc.lat, s.prof.loc.lng) : '#',
      profNote: s.prof.note || D.ui.none,
      openEp,
      ep,
      el,
      epInit:
        String((s.ep && s.ep.name) || s.prof.name || '')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w.charAt(0))
          .join('')
          .toUpperCase() || '?',
      epErr: !!epErrKey,
      epErrText,
      onEpName: setEp('name'),
      onEpPhone: setEp('phone'),
      saveEp,
      epBackProfile: () => epLeave(false),
      epBackShop: () => {
        set({
          page: 'shop',
          ep: null,
        });
        pgTop();
      },
      addrs: addrsVm,
      newAddr: s.newAddr,
      addrErr: !!s.addrErr,
      addrErrText:
        s.addrErr === 'outside' ? D.ui.locOut : s.addrErr === 'badlink' ? D.ui.locBadLink : D.ui.addrFields,
      onAddrLabel: setNA('label'),
      onAddrLine: setNA('line'),
      onAddrLink: setNA('link'),
      saveAddr: () => {
        const a = s.newAddr;
        if (!a.label.trim() || !a.line.trim()) {
          set({
            addrErr: 'fields',
          });
          return;
        }
        const p = parseMapLink(a.link);
        if (!p) {
          set({
            addrErr: 'badlink',
          });
          return;
        }
        if (!inPP(p.la, p.ln)) {
          set({
            addrErr: 'outside',
          });
          return;
        }
        set({
          addrs: s.addrs.concat([
            {
              id: s.nextAddr,
              label: a.label.trim(),
              line: a.line.trim(),
              district: nearDist(p.la, p.ln),
              lat: p.la,
              lng: p.ln,
              def: s.addrs.length === 0,
            },
          ]),
          nextAddr: s.nextAddr + 1,
          newAddr: {
            label: '',
            line: '',
            link: '',
          },
          addrErr: '',
        });
        self.flash(D.fn.tAddr);
      },
      wishItems,
      noWish: wishItems.length === 0,
      myOrders,
      noMyOrders: myOrders.length === 0,
      reviewOpen: !!s.rv && isCustomer,
      rv,
      rateBtns,
      closeReview: () =>
        set({
          rv: null,
        }),
      onRvText: (e) =>
        set({
          rv: Object.assign({}, s.rv, {
            text: e.target.value,
            err: false,
          }),
        }),
      submitReview,
      policyOpen: !!pol && isStore,
      policyTitle: pol ? pageTitle(pol, s.lang) || pageTitle(pol, 'en') : '',
      policyText,
      footPages,
      closePolicy: () =>
        set({
          policyKey: '',
        }),
      notesOpenNow: s.notesOpen && isCustomer,
      noteList,
      noNotes: s.notes.length === 0,
      closeNotes,
      ...xvm,
      ...xtg,
      adminNav,
      kpis,
      recent,
      adminTitle: titlesA[s.tab][0],
      adminSub: titlesA[s.tab][1],
      tabOverview: s.tab === 'overview',
      tabProducts: s.tab === 'products',
      tabOrders2: s.tab === 'orders',
      tabStore: s.tab === 'storefront',
      tabSettings: s.tab === 'settings',
      tabReports: s.tab === 'reports',
      goOrders: () =>
        set({
          tab: 'orders',
        }),
      aq: s.aq,
      onAq: (e) =>
        set({
          aq: e.target.value,
        }),
      adminProducts,
      noAdminProducts: adminList.length === 0,
      adminCountText: A.countP(adminList.length),
      orderChips,
      ordersShown,
      noOrders: ordersShown.length === 0,
      newProduct: () =>
        set({
          form: {
            id: null,
            images: [],
            imgUrl: '',
            imgErr: '',
            name: '',
            cat: catsSorted[0].id,
            price: '',
            desc: '',
            variants: [
              {
                sku: 'TLC-N' + s.nextPid + '-S-BLU',
                size: 'S',
                color: 'Blush',
                stock: '5',
              },
            ],
            err: '',
          },
        }),
      aoOpen,
      ao,
      closeAo: () =>
        set({
          ao: null,
          aoTrackErr: false,
        }),
      aoTrackErr: s.aoTrackErr,
      onAoTracking: (e) => {
        const v = e.target.value.trim();
        set({
          orders: s.orders.map((o) =>
            o.id === s.ao
              ? Object.assign(
                  {},
                  o,
                  {
                    tracking: v,
                  },
                  v && v !== (o.tracking || '')
                    ? {
                        history: o.history.concat([
                          {
                            st: 'TRACK',
                            note: v,
                            at: this.stamp(),
                          },
                        ]),
                      }
                    : {}
                )
              : o
          ),
          aoTrackErr: false,
        });
      },
      aoAdvance: () => {
        if (aoO) advanceOrder(aoO);
      },
      aoMarkPaid: () => {
        if (aoO) markPaid(aoO);
      },
      aoCancel: () => {
        if (aoO) cancelAdmin(aoO);
      },
      aoSaveTracking: () => self.flash(A.tTrackSaved, 'ok'),
      formOpen: !!f && isAdmin,
      form: Object.assign(
        {
          imgUrl: '',
          images: [],
        },
        fv
      ),
      formErrText: fv.err ? A.err[fv.err] || fv.err : '',
      formTitle: f && f.id ? A.editProduct : A.addProduct,
      formCta: f && f.id ? A.saveChanges : A.addProduct,
      formCats,
      formVariants,
      onFName: (e) =>
        upd({
          name: e.target.value,
        }),
      onFPrice: (e) =>
        upd({
          price: e.target.value,
        }),
      onFDesc: (e) =>
        upd({
          desc: e.target.value,
        }),
      addVariant: () =>
        upd({
          variants: s.form.variants.concat([
            {
              sku: 'TLC-NEW-' + (s.form.variants.length + 1),
              size: 'M',
              color: 'Ivory',
              stock: '5',
            },
          ]),
        }),
      closeForm: () =>
        set({
          form: null,
        }),
      saveForm,
      catRows,
      bannerRows,
      addBanner: () =>
        set({
          banners: s.banners.concat([
            {
              id: s.nextBanner,
              en: 'New promotion',
              km: '',
              active: false,
            },
          ]),
          nextBanner: s.nextBanner + 1,
        }),
      policyRows,
      reviewRows,
      noReviewRows: reviewRows.length === 0,
      rateRows,
      freeThr: String(s.freeThr),
      onFree: (e) => {
        const v = parseFloat(e.target.value);
        if (v >= 0)
          set({
            freeThr: v,
          });
      },
      khrRateStr: String(s.khrRate),
      onKhr: (e) => {
        const v = parseInt(e.target.value, 10);
        if (v > 0)
          set({
            khrRate: v,
          });
      },
      payRows,
      timeoutStr: String(s.payTimeout),
      onTimeout: (e) => {
        const v = parseInt(e.target.value, 10);
        if (v >= 1 && v <= 120)
          set({
            payTimeout: v,
          });
      },
      repKpis,
      repStatus,
      repPay,
      repTop,
      repProv,
      hasToast: !!s.toast,
      toast: s.toast,
      toastTone: s.toastTone || '',
      hasToastAct: s.toastAct === 'cart',
      toastGo: () =>
        set({
          cartOpen: true,
          step: 'cart',
          toast: '',
          toastAct: '',
        }),
      acctName: firstName,
    };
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
