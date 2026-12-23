import { HERO_COPY, HERO_IMG } from '../../data/heroCopy';
import { clearToken, storage } from '../../services/apiClient';
import { THEME_KEY, avatarClass } from '../../services/userService';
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
      'The Little Closet is an online boutique in Phnom Penh. We deliver across all 14 khans of Phnom Penh to your shared live location. We do not deliver outside Phnom Penh.\n\nOpening hours: 9:00 to 20:00, every day.\nContact: message us on Telegram or Facebook.',
    ],
    km: [
      'ព័ត៌មានហាង',
      'The Little Closet ជាហាងអនឡាញនៅភ្នំពេញ។ យើងដឹកជញ្ជូនទាំង ១៤ ខណ្ឌក្នុងភ្នំពេញ ទៅទីតាំងដែលអ្នកចែករំលែក។ យើងមិនដឹកជញ្ជូនទៅក្រៅភ្នំពេញទេ។\n\nម៉ោងបើក៖ ៩:០០ ដល់ ២០:០០ រៀងរាល់ថ្ងៃ។\nទំនាក់ទំនង៖ ផ្ញើសារមកយើងតាម Telegram ឬ Facebook។',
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
  // dir: 'next' | 'prev'. Dots pass nothing, so we work it out from the index.
  const goSlide = (i, dir) => () => {
    const to = ((i % NS) + NS) % NS;
    if (to === curSlide) return;
    store._slideAt = Date.now(); // autoplay waits a full turn after the user changes the slide
    set({
      prevSlide: curSlide,
      slide: to,
      slideDir: dir || (to > curSlide ? 'next' : 'prev'),
    });

    store.startTyping();
  };

  // Swipe the hero carousel left/right (touch, pen and mouse drag).
  // The whole photo column listens (not only the photo), so it is easy to grab.
  // While dragging we only move a CSS variable on the stage (no setState),
  // so the photo follows the finger smoothly. On release: dragged far enough, or a
  // quick flick → change slide, otherwise the CSS transition snaps it back.
  const SWIPE_START = 6; // px before we decide: swipe or page scroll
  const SWIPE_MIN = 36; // px for a slow drag
  const FLICK_MIN = 14; // px for a quick flick...
  const FLICK_SPEED = 0.3; // ...at this speed (px per ms)
  const onSwipeStart = (e) => {
    if (NS < 2 || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('button')) return; // arrows and dots keep their normal click
    const el = e.currentTarget.querySelector('.cstage');
    store._sw = { x: e.clientX, y: e.clientY, dx: 0, on: false, el, pts: [] };
    if (e.pointerType !== 'mouse') store._hover = true; // pause autoplay while touching
  };
  const onSwipeMove = (e) => {
    const w = store._sw;
    if (!w) return;
    if (!w.on) {
      const mx = Math.abs(e.clientX - w.x);
      const my = Math.abs(e.clientY - w.y);
      if (Math.max(mx, my) < SWIPE_START) return;
      if (my > mx * 1.5) {
        // the user is scrolling the page, not swiping
        store._sw = null;
        if (e.pointerType !== 'mouse') store._hover = false;
        return;
      }
      w.on = true;
      if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
      w.el.classList.add('dragging');
    }
    const dx = e.clientX - w.x;
    w.dx = dx;
    // Keep the last 100 ms of movement to measure the flick speed
    w.pts = w.pts.filter((p) => e.timeStamp - p.t < 100);
    w.pts.push({ x: e.clientX, t: e.timeStamp });
    w.el.style.setProperty('--dx', dx + 'px');
    w.el.style.setProperty('--dr', (dx / 30).toFixed(2) + 'deg');
    // --p: 0 → 1 as you drag, so the card behind moves forward to meet you
    w.el.style.setProperty('--p', Math.min(Math.abs(dx) / 220, 1).toFixed(3));
    w.el.classList.toggle('drag-r', dx > 0); // dragging right → show the previous card behind instead
  };
  const onSwipeEnd = (e) => {
    const w = store._sw;
    store._sw = null;
    if (!w) return;
    if (e.pointerType !== 'mouse') store._hover = false;
    w.el.classList.remove('dragging', 'drag-r');
    w.el.style.removeProperty('--dx');
    w.el.style.removeProperty('--dr');
    w.el.style.removeProperty('--p');
    // pointercancel = the browser took over (page scroll): just snap back
    if (!w.on || e.type === 'pointercancel') return;
    const p0 = w.pts.find((p) => e.timeStamp - p.t < 100);
    const speed = p0 ? (e.clientX - p0.x) / Math.max(e.timeStamp - p0.t, 1) : 0;
    const flick =
      Math.abs(w.dx) >= FLICK_MIN && Math.abs(speed) >= FLICK_SPEED && Math.sign(speed) === Math.sign(w.dx);
    if (!flick && Math.abs(w.dx) < SWIPE_MIN) return;
    if (w.dx < 0) goSlide(curSlide + 1, 'next')();
    else goSlide(curSlide - 1, 'prev')();
  };

  // on = current card · nx = next card, peeking from behind · pv = previous card (hidden on the left)
  // 'out' stays on pv so the old .slide.out styles still work.
  const nxSlide = (curSlide + 1) % NS;
  const pvSlide = (curSlide - 1 + NS) % NS;
  const slideCls = (i) =>
    NS < 2 ? (i === curSlide ? 'on' : '') : i === curSlide ? 'on' : i === nxSlide ? 'nx' : i === pvSlide ? 'pv out' : '';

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
    // Guests open the admin sign-in; a signed-in admin shopping as a customer goes back to the dashboard
    canGoAdmin: isGuest || (isCustomer && !!s.adminAuthed),
    toGuest: () => {
      // A signed-in admin shops as a customer with the same account
      if (s.adminAuthed && store.me) {
        store.switchMode('customer');
        return;
      }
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
        store.switchMode('admin');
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
          email: '',
          pw: '',
          name: '',
          err: '',
          note: '',
          after: '',
        },
      });
    },
    adminSignOut: () => {
      store.ask({
        title: A.x.cf.outT,
        message: A.x.cf.outAdminM,
        okLabel: A.x.cf.signOutOk,
        onOk: () => {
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
      });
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
    // Real links from the shop settings; the old demo message when none is set
    contactTg: () =>
      s.contact && s.contact.telegram
        ? window.open(s.contact.telegram, '_blank', 'noopener,noreferrer')
        : store.flash(D.fn.tTg),
    contactMs: () =>
      s.contact && s.contact.messenger
        ? window.open(s.contact.messenger, '_blank', 'noopener,noreferrer')
        : store.flash(D.fn.tMs),
    contactPh: () =>
      s.contact && s.contact.phone
        ? (window.location.href = 'tel:' + s.contact.phone.replace(/[^\d+]/g, ''))
        : store.flash(D.fn.tPh),
    // The Messenger button is hidden unless a real messenger_url is set, so the
    // "(prototype)" fallback above is never shown to a customer.
    hasMessenger: !!(s.contact && s.contact.messenger),
    // Live shop: only the contacts saved in the settings (never the demo phone number)
    hasTelegram: !store.apiOn || !!(s.contact && s.contact.telegram),
    hasPhone: !store.apiOn || !!(s.contact && s.contact.phone),
    hasContact: !store.apiOn || !!(s.contact && (s.contact.telegram || s.contact.messenger || s.contact.phone)),
    shopPhone: (s.contact && s.contact.phone) || D.ui.phoneNum,
    lang: s.lang,
    rootLang: s.lang,
    kmc: isKm ? 'km' : '',
    uiCls:
      (isKm ? 'kmui' : '') +
      (s.theme === 'dark' ? ' dark' : '') +
      ' tpl-' +
      (s.theme === 'dark' ? s.tplD : s.tplL),
    theme: s.theme,
    // Navbar "settings" dropdown (design "A · Pill menu"): language, currency, theme, admin
    navSetOpen: !!s.navSetOpen,
    navSetLabel: (isKm ? 'ខ្មែរ' : 'EN') + ' · ' + (s.cur === 'KHR' ? '៛' : '$'),
    toggleNavSet: () => set({ navSetOpen: !s.navSetOpen }),
    closeNavSet: () => set({ navSetOpen: false }),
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
    // Profile page EN / ខ្មែរ switch
    langEnCls: s.lang === 'km' ? '' : 'on',
    langKmCls: s.lang === 'km' ? 'on' : '',
    langName: s.lang === 'km' ? 'ខ្មែរ' : 'English',
    setLangEn: () => {
      if (s.lang === 'en') return;
      set({ lang: 'en' });
      store.startTyping('en');
    },
    setLangKm: () => {
      if (s.lang === 'km') return;
      set({ lang: 'km' });
      store.startTyping('km');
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
    avCls: avatarClass(s.prof.avatar),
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
    prevLook: goSlide(curSlide - 1, 'prev'),
    nextLook: goSlide(curSlide + 1, 'next'),
    stageCls: 'cstage' + (NS > 1 ? ' swipe' : '') + (s.slideDir === 'prev' ? ' go-prev' : ''),
    heroArtCls: 'heroart' + (NS > 1 ? ' canswipe' : ''),
    onSwipeStart,
    onSwipeMove,
    onSwipeEnd,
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
    // One click handler per network, or null when the admin has not set a link
    soc: Object.fromEntries(
      Object.entries(s.social || {}).map(([k, url]) => [
        k,
        url ? () => window.open(url, '_blank', 'noopener,noreferrer') : null,
      ])
    ),
    hasSocial: Object.values(s.social || {}).some(Boolean),
    confirmOpen: !!s.confirm,
    confirmTitle: (s.confirm && s.confirm.title) || '',
    confirmMsg: (s.confirm && s.confirm.message) || '',
    confirmOkTxt: (s.confirm && s.confirm.okLabel) || D.ui.confirmOk,
    confirmCancelTxt: (s.confirm && s.confirm.cancelLabel) || D.ui.cancel,
    confirmDanger: !!(s.confirm && s.confirm.danger),
    confirmCls: s.confirm && s.confirm.danger ? 'danger' : '',
    confirmBusy: !!(s.confirm && s.confirm.busy),
    confirmOkTxtNow:
      s.confirm && s.confirm.busy
        ? D.ui.confirmWorking
        : (s.confirm && s.confirm.okLabel) || D.ui.confirmOk,
    doConfirm: () => store.runAsk(),
    cancelConfirm: () => store.closeAsk(),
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
