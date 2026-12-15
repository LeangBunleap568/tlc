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
  meRequest,
  loadWishlist,
  loadMyOrders,
  loadAdminOrders,
  loadDeliverers,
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

import { REELS_KEY } from '../services/productService';
import { THEME_KEY, TEMPLATE_KEY, SITE_KEY, CONTENT_KEY } from '../services/userService';
import {
  loadReelVideos,
  pickFiles,
  loadImg,
  urlImg,
  vidMeta,
  cropVideo,
  cropImg,
  fileToImg,
} from '../services/mediaService';

import { HERO_HI, HERO_BACK, HERO_COPY } from '../data/heroCopy';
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
          nextPid: Math.max(st.nextPid, ...products.map((p) => p.id + 1)),
        }));
        loadStoreInfo()
          .then((info) => this.setState(info))
          .catch(() => {});
        return this.restoreSession();
      })
      .catch((err) => {
        console.warn('[API] Backend not reachable, showing demo data: ' + err.message);
        this.flash('Backend is offline. Showing demo data.', 'warn', '', 5000);
      });
  }

  // After a page reload: if a login token is saved, ask the backend who it belongs to
  async restoreSession() {
    if (!getToken()) return;
    try {
      const user = await meRequest();
      if (user.role === 'ADMIN') {
        this.setState({ role: 'admin', adminAuthed: true, adminName: user.name });
      } else {
        this.setState({ role: 'customer' });
      }
      await this.loadUserData(user);
    } catch (e) {
      // The token expired or is not valid any more
      clearToken();
    }
  }

  // Loads the signed-in user's own data from the backend
  async loadUserData(user) {
    if (!this.apiOn) return;
    try {
      if (user.role === 'ADMIN') {
        const [{ cats, products }, orders, deliverers] = await Promise.all([
          loadCatalog(true),
          loadAdminOrders(),
          loadDeliverers(),
        ]);
        this.setState({ cats, products, orders, deliverers });
        return;
      }
      const [wish, orders] = await Promise.all([loadWishlist(), loadMyOrders()]);
      this.setState((st) => ({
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

  // Sign-out with the real backend: forget the user's data on this screen
  forgetUserData() {
    if (!this.apiOn) return;
    this.setState({ orders: [], wish: [], custCart: [], deliverers: [] });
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

    this.loadFromApi();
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

  startTyping(lang) {
    clearTimeout(this._ty);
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
