import { addWish, removeWish } from '../../services/shopApi';
import { DEMO_ACCOUNT } from '../../services/authService';
import { removeReview } from '../../services/reviewService';

export function shopVals(store, s, set, shared) {
  const {
    DD,
    D,
    isKm,
    A,
    isCustomer,
    isAdmin,
    isStore,
    fmt,
    colorsOf,
    stars,
    pnOf,
    activeCats,
    catName,
    catById,
    siteUi,
  } = shared;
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
  // Product photos for the category tiles (design "B · Fanned photos").
  // Newest products first; only products that have a photo and an active category.
  const withPic = s.products
    .filter((p) => p.active !== false && p.images && p.images[0])
    .filter((p) => {
      const c = catById(p.cat);
      return c && c.active;
    })
    .slice()
    .sort((a, b) => b.id - a.id);
  const catPics = (catId) =>
    withPic
      .filter((p) => p.cat === catId)
      .slice(0, 3)
      .map((p) => p.images[0]);
  // "All pieces": one photo from each category first, so the fan looks mixed
  const allPics = () => {
    const out = [];
    const seen = {};
    withPic.forEach((p) => {
      if (out.length < 3 && !seen[p.cat]) {
        seen[p.cat] = true;
        out.push(p.images[0]);
      }
    });
    withPic.forEach((p) => {
      if (out.length < 3 && out.indexOf(p.images[0]) < 0) out.push(p.images[0]);
    });
    return out;
  };
  const fanOf = (pics) => ({
    pics,
    hasPics: pics.length > 0,
    fanCls: 'cfanbox n' + pics.length,
  });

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
      path: store.SH.all.p,
      hex: '#F2C6D4',
      ...fanOf(allPics()),
    },
  ].concat(
    activeCats.map((c) => ({
      trend: c.id === topCat,
      name: catName(c),
      count: D.fn.count(s.products.filter((p) => p.cat === c.id).length),
      on: curCat === c.id,
      cls: curCat === c.id ? 'on' : '',
      go: goCat(c.id),
      path: (store.SH[c.id] || store.SH.tops).p,
      hex: store.C[c.img] || '#F2C6D4',
      ...fanOf(catPics(c.id)),
    }))
  );

  const sizeChips = [''].concat(store.SIZES).map((z) => ({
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
  const toggleWish = (id) => () => {
    if (!isCustomer) {
      openAuth('login', D.ui.noteWish, '');
      return;
    }

    const on = s.wish.indexOf(id) >= 0;
    set({
      wish: on ? s.wish.filter((x) => x !== id) : s.wish.concat([id]),
    });

    // Backend mode: save it; undo on screen if the save fails
    if (store.apiOn) {
      (on ? removeWish(id) : addWish(id)).catch((err) => {
        store.setState((st) => ({
          wish: on ? st.wish.concat([id]) : st.wish.filter((x) => x !== id),
        }));
        store.flash(err.message, 'warn');
      });
    }

    store.flash(on ? D.fn.tWishOff : D.fn.tWishOn);
  };

  const wished = (id) => isCustomer && s.wish.indexOf(id) >= 0;

  const pubRev = (pid) => s.reviews.filter((r) => r.pid === pid && r.status === 'published');

  const avg = (pid) => {
    const l = pubRev(pid);
    return l.length ? Math.round((l.reduce((a, r) => a + r.rating, 0) / l.length) * 10) / 10 : 0;
  };

  // True when the sizes/colours of a product do not all cost the same
  const hasPriceRange = (p) => {
    const ps = (p.variants || []).map((v) => (v.price != null ? v.price : p.price));
    return ps.length > 1 && Math.min(...ps) !== Math.max(...ps);
  };

  const vmP = (p, cname) => {
    const sh = store.SH[p.cat] || store.SH.tops,
      cols = colorsOf(p),
      c = catById(p.cat);
    return {
      id: p.id,
      img: (p.images && p.images[0]) || '',
      hasImg: !!(p.images && p.images.length),
      name: pnOf(p),
      cat: c ? catName(c) : '',
      price: (hasPriceRange(p) ? (isKm ? 'ចាប់ពី ' : 'From ') : '') + fmt(p.price),
      hex: store.C[cname || cols[0]] || '#F2C6D4',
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
      store.SIZES.map((z) => p.variants.find((x) => x.color === col && x.size === z && x.stock > 0)).find(
        Boolean
      ) || p.variants.find((x) => x.stock > 0);
    if (!v) return;
    set(pushLine(v.sku, 1, v.stock));
    store.flyToCart();
    store.flash(D.fn.tAdded(pnOf(p), v.size, D.col[v.color] || v.color), 'ok', 'cart', 3600);
  };

  const shown = list.map((p) => {
    const tot = store.stockOf(p),
      w = wished(p.id),
      cols = colorsOf(p).filter((c) => p.variants.some((v) => v.color === c && v.stock > 0));
    const ccol = (s.cardCol || {})[p.id] || cols[0] || colorsOf(p)[0];
    return Object.assign(vmP(p, ccol), {
      img2: (p.images && p.images[1]) || '',
      hasImg2: !!(p.images && p.images[1]),
      swatches: (cols.length ? cols : colorsOf(p)).map((c) => ({
        hex: store.C[c],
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
        hex: store.C[c],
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

  // Previous / next product inside the popup, in the same order as the grid
  // (current category, search, filters and sort). Falls back to all products.
  let pmNav = { has: false, count: '', prev: () => {}, next: () => {}, thumbs: [] };
  if (sel) {
    const navList = list.some((p) => p.id === sel.id) ? list : s.products.filter((p) => p.active !== false);
    const N = navList.length;
    const at = navList.findIndex((p) => p.id === sel.id);
    if (N > 1 && at >= 0) {
      const go = (p, dir) => () => {
        openProduct(p)();
        set({ pmDir: dir });
      };
      const prevP = navList[(at - 1 + N) % N];
      const nextP = navList[(at + 1) % N];
      // up to 5 thumbnails, current one in the middle
      const span = Math.min(5, N);
      const start = Math.max(0, Math.min(at - Math.floor(span / 2), N - span));
      pmNav = {
        has: true,
        count: at + 1 + ' / ' + N,
        prev: go(prevP, 'prev'),
        next: go(nextP, 'next'),
        thumbs: navList.slice(start, start + span).map((p) => {
          const v = vmP(p);
          const on = p.id === sel.id;
          return {
            key: p.id,
            img: v.img,
            hasImg: v.hasImg,
            st: 'background: ' + v.hex,
            on,
            cls: on ? 'on' : '',
            label: v.name,
            go: on ? () => {} : go(p, navList.indexOf(p) > at ? 'next' : 'prev'),
          };
        }),
      };
      // ← → keys in AppContext call these
      store._pmPrev = pmNav.prev;
      store._pmNext = pmNav.next;
    }
  }
  if (!pmNav.has) {
    store._pmPrev = null;
    store._pmNext = null;
  }
  if (sel) {
    const cols = colorsOf(sel);
    selColor = cols.indexOf(s.selColor) >= 0 ? s.selColor : cols[0];
    selColorName = D.col[selColor] || selColor;
    selVar = s.selSize ? sel.variants.find((v) => v.size === s.selSize && v.color === selColor) : null;
    const tot = store.stockOf(sel),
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
    // Show the price of the chosen size (sale shown with the old price crossed out)
    if (selVar && selVar.price != null) {
      pm.price = fmt(selVar.price);
      pm.wasPrice = selVar.sale != null && selVar.base != null ? fmt(selVar.base) : '';
    } else {
      pm.wasPrice = '';
    }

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

    // Title split into words so each word can blur in (key changes with the product → replays)
    pm.nameWords = String(pm.name || '')
      .split(' ')
      .map((t, i) => ({ key: sel.id + '-' + i, t, st: '--wd: ' + i * 70 + 'ms' }));
    // Price as single characters: digits roll like an odometer (CSS moves each 0–9 column)
    pm.priceChars = String(pm.price || '')
      .split('')
      .map((ch, i) => {
        const d = '0123456789'.indexOf(ch);
        return { key: i, ch, isNum: d >= 0, st: d >= 0 ? '--d: ' + d + '; --dl: ' + i * 40 + 'ms' : '' };
      });
    pmColors = cols.map((c) => ({
      name: c,
      label: D.col[c] || c,
      hex: store.C[c],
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

    pmSizes = store.SIZES.filter((z) => sel.variants.some((v) => v.size === z)).map((z) => {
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

        store.flash(A.x.us.myRevDeleted, 'ok');
      },
    }));

    const sg = store.SG[sel.cat];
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

      store.SIZES.forEach((z) => {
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

  // Small rose tag on each way tile (design "H · Shop tags"), picked by where the tile goes
  const wayTag = (t) => {
    if (t === 'reels') return D.ui.wayTagWatch;
    if (t === 'shop' || t.indexOf('cat:') === 0) return D.ui.wayTagShop;
    if (t === 'top') return D.ui.wayTagNew;
    return D.ui.wayTagInfo;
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
            tag: wayTag(w.target || ''),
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

  Object.assign(shared, { scrollShop, openAuth, vmP, openProduct, sel, selVar, pushLine, WICON, wayText });
  return {
    toCustomer: () => {
      if (isCustomer) return;
      if (isAdmin)
        set({
          role: 'guest',
          page: 'shop',
        });
      openAuth('login', '', '');
      store.startTyping();
    },
    way: wayFor(reelCards.length > 0),
    goReelsSec,
    goShopSec,
    goInfoSec,
    goTopSec,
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
    navCats,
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
    mLogin: () => {
      set({
        menuOpen: false,
      });

      openAuth('login', '', '');
    },
    onQ: (e) => {
      const v = e.target.value;
      set({
        q: v,
        page: 'shop',
      });

      if (v && !s.q) scrollShop();
    },
    openWishlist: () => {
      if (isCustomer)
        set({
          page: 'account',
          acctTab: 'wish',
        });
      else openAuth('login', D.ui.noteWish, '');
    },
    openLogin: () => openAuth('login', '', ''),
    recentItems: (s.recent || [])
      .map((id) => s.products.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) =>
        Object.assign(vmP(p), {
          open: openProduct(p),
        })
      ),
    hot: (() => {
      const p = s.products.find((x) => x.id === 1) || s.products[0];
      // The live (production) shop starts with no products until the API answers
      if (!p) return null;
      return {
        name: pnOf(p),
        price: fmt(p.price),
        aria: A.x.an.shop + ': ' + pnOf(p),
        open: openProduct(p),
      };
    })(),
    shopNow: goCat('All'),
    shopDresses: goCat(
      activeCats.some((c) => c.id === 'dresses')
        ? 'dresses'
        : activeCats.some((c) => c.id === 'skirts')
          ? 'skirts'
          : 'All'
    ),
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
    pmNav,
    pmKey: sel ? 'p' + sel.id : '',
    pmDirCls: s.pmDir === 'prev' ? 'from-prev' : 'from-next',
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
  };
}
