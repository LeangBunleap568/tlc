import { HERO_COPY, HERO_IMG } from '../../data/heroCopy';
import { clearToken, storage } from '../../services/apiClient';
import { THEME_KEY } from '../../services/userService';
import { formatKhr, formatPrice, formatUsd } from '../../utils/formatPrice';
import { toStyle } from '../../utils/toStyle';

export function uiVals(store, s, set, shared) {
  const DD = store.dict(),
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
  store._ns = NS;
  const curSlide = s.slide % NS;
  const caps = slideList.map((x) => slideCap(x, s.lang) || slideCap(x, 'en'));
  const TX = store.heroTexts(s.lang);

  const tp = (i) => TX[i].slice(0, s.ty[i]).join(''),
    rp = (i) => TX[i].slice(s.ty[i]).join(''),
    kc = (i) => (i === s.tyLine ? 'show' : '');
  const goSlide = (i) => () => {
    set({
      prevSlide: curSlide,
      slide: ((i % NS) + NS) % NS,
    });

    store.startTyping();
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
  Object.assign(shared, {
    DD,
    D,
    isKm,
    A,
    isGuest,
    isCustomer,
    isAdmin,
    isStore,
    now,
    fmt,
    alt,
    adm,
    colorsOf,
    stars,
    clock,
    pnOf,
    catsSorted,
    activeCats,
    catName,
    catById,
    siteUi,
    pageTitle,
    pageBody,
    pol,
    policyText,
    footPages,
    POSES,
    slideCap,
    slideSrc,
    firstName,
  });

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

      store.startTyping();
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
          email: store.apiOn ? '' : 'admin@thelittlecloset.example',
          pw: '',
          name: '',
          err: '',
          note: '',
          after: '',
        },
      });
    },
    adminSignOut: () => {
      clearToken();
      set({
        role: 'guest',
        page: 'shop',
        adminAuthed: false,
        auth: null,
      });

      store.flash(A.x.pf.adminOut, 'ok');
      store.startTyping();
      // Backend mode: drop the admin data and load the public shop again
      if (store.apiOn) store.loadFromApi();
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
    contactTg: () => store.flash(D.fn.tTg),
    contactMs: () => store.flash(D.fn.tMs),
    contactPh: () => store.flash(D.fn.tPh),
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

        store.startTyping('km');
      }
    },
    setEn: () => {
      if (s.lang !== 'en') {
        set({
          lang: 'en',
        });

        store.startTyping('en');
      }
    },
    toggleLang: () => {
      const nl = s.lang === 'km' ? 'en' : 'km';
      set({
        lang: nl,
      });

      store.startTyping(nl);
    },
    heroImg: HERO_IMG,
    goHome: () => {
      set({
        page: 'shop',
      });

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    },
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
    mNotes: () =>
      set({
        menuOpen: false,
        notesOpen: true,
      }),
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
    wishLabel: D.fn.wishLabel(s.wish.length),
    hasWish: isCustomer && s.wish.length > 0,
    wishCount: s.wish.length,
    notesOpen: s.notesOpen && isCustomer,
    initial: (s.prof.name.trim().charAt(0) || 'A').toUpperCase(),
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
    hasRecent: (s.recent || []).length > 0,
    booting: !!s.boot && isStore,
    mqItems: A.x.cr.mq.concat(A.x.cr.mq).map((t) => ({
      t,
    })),
    heroSlides,
    heroKey: curSlide,
    heroBtn: HERO_COPY[isKm ? 'km' : 'en'][store.heroCopyIdx()].btn || siteUi.shopBtn || D.ui.shopBtn,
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
      store._hover = true;
    },
    resumeCar: () => {
      store._hover = false;
    },
    social: () => store.flash(D.fn.social),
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
