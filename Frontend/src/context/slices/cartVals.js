import { areaOf } from '../../data/deliveryArea';
import { placeOrderRequest, loadCatalog } from '../../services/shopApi';
import { fieldsVm, focusFirst, clearField } from '../../utils/formErrors';

export function cartVals(store, s, set, shared) {
  const {
    D,
    isKm,
    A,
    isGuest,
    isCustomer,
    isStore,
    now,
    fmt,
    alt,
    clock,
    pnOf,
    siteUi,
    scrollShop,
    openAuth,
    vmP,
    sel,
    selVar,
    pushLine,
    firstName,
  } = shared;
  const defAddr = s.addrs.find((a) => a.def) || s.addrs[0];
  const DIST = store.DISTRICTS,
    ppName = isKm ? 'ភ្នំពេញ' : 'Phnom Penh';
  const distName = (id) => {
    const d = DIST.find((x) => x.id === id);
    return d ? (isKm ? d.km : d.id) : id || '';
  };

  // The shop delivers in Phnom Penh and Kandal province
  const provOf = (id) => ((DIST.find((x) => x.id === id) || {}).prov === 'Kandal' ? 'Kandal' : 'Phnom Penh');
  const provText = (id) => (provOf(id) === 'Kandal' ? (isKm ? 'ខេត្តកណ្តាល' : 'Kandal') : ppName);
  const place = (o) => distName(o.district) + ', ' + provText(o.district);
  const OUT_LAT =
    /\b(siem\s*reap|battambang|kampot|sihanoukville|kampong|kompong|takeo|kep|kratie|pursat|svay\s*rieng|prey\s*veng|koh\s*kong|mondulkiri|ratanakiri|stung\s*treng|preah\s*vihear|banteay\s*meanchey|oddar\s*meanchey|pailin|tbou?ng\s*khmum)\b/i;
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
      const f = store.findVar(g.sku);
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

  const addToCart = () => {
    if (!sel) return;
    if (!selVar || selVar.stock <= 0) {
      set({
        sizeErr: true,
      });

      return;
    }

    store.flyToCart();
    set(
      Object.assign(pushLine(selVar.sku, s.qty, selVar.stock), {
        pid: null,
      })
    );

    store.flash(
      D.fn.tAdded(pnOf(sel), selVar.size, D.col[selVar.color] || selVar.color),
      'ok',
      'cart',
      3600
    );
  };

  const cartKey = isGuest ? 'guestCart' : 'custCart';
  const lines = [];
  s[cartKey].forEach((l) => {
    const f = store.findVar(l.sku);
    if (f)
      lines.push({
        l,
        p: f.p,
        v: f.v,
      });
  });

  // District of a pin: Kandal by its border, Phnom Penh by the closest khan
  function nearDistOf(la, ln) {
    const area = areaOf(la, ln);
    if (area && area !== 'Phnom Penh') return area;
    let best = DIST[0],
      bd = 1e9;
    DIST.forEach((d) => {
      if (d.prov) return;
      const q = (d.lat - la) * (d.lat - la) + (d.lng - ln) * (d.lng - ln);
      if (q < bd) {
        bd = q;
        best = d;
      }
    });
    return best.id;
  }

  // The price of the chosen size/colour (falls back to the product price)
  const unitPrice = (x) => (x.v && x.v.price != null ? x.v.price : x.p.price);
  const count = lines.reduce((a, x) => a + x.l.qty, 0),
    subtotal = lines.reduce((a, x) => a + x.l.qty * unitPrice(x), 0);
  const rateFee = (prov) => {
    const r = s.rates.find((x) => x.en === prov);
    return r ? r.fee : 0;
  };

  // Backend mode: delivery fee of the district where the map pin is
  const apiFee = () => {
    const fees = s.distFees || {};
    const pinned = typeof s.co.lat === 'number' ? nearDistOf(s.co.lat, s.co.lng) : '';
    return pinned && fees[pinned] !== undefined ? fees[pinned] : rateFee('Phnom Penh');
  };
  const shipFee =
    lines.length === 0
      ? 0
      : store.apiOn
        ? subtotal >= s.freeThr
          ? 0
          : apiFee()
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
      totalText: fmt(x.l.qty * unitPrice(x)),
      decLabel: D.fn.decL(vl.name),
      incLabel: D.fn.incL(vl.name),
      eachText: A.x.each(fmt(unitPrice(x))),
      later: () => {
        set({
          [cartKey]: s[cartKey].filter((c) => c.sku !== x.l.sku),
          wish: s.wish.indexOf(x.p.id) >= 0 ? s.wish : s.wish.concat([x.p.id]),
        });

        store.flash(A.x.savedLater(vl.name), 'ok');
      },
      removeLabel: D.fn.remL(vl.name),
      dec: setQty(x.l.qty - 1),
      inc: setQty(Math.min(x.l.qty + 1, x.v.stock, 10)),
      remove: () => {
        set({
          [cartKey]: s[cartKey].filter((c) => c.sku !== x.l.sku),
        });

        store.flash(D.fn.remDone(vl.name), 'ok');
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

  // Cash on delivery, plus KHQR when the shop turned it on (and, with the backend, Bakong is set up).
  // Demo mode follows the same rule. ABA PayWay is not offered until it is really built.
  const payIds = ['cod'].concat(s.payOn.khqr ? ['khqr'] : []);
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

  // Frame of the small map picture (Phnom Penh)
  const PPB = {
    la0: 11.45,
    la1: 11.7,
    ln0: 104.76,
    ln1: 105.05,
  };

  const inArea = (la, ln) => !!areaOf(la, ln);

  const nearDist = nearDistOf;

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
    store.setState((st) => ({
      co: Object.assign({}, st.co, p),
      coErr: '',
    }));
  const updEp = (p) =>
    store.setState((st) => ({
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

    // Browsers only give GPS on HTTPS or localhost.
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      upd({
        geo: 'insecure',
      });

      return;
    }

    upd({
      geo: 'busy',
    });

    const onPos = (pos) => {
      const la = pos.coords.latitude,
        ln = pos.coords.longitude;
      if (inArea(la, ln))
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
    };

    // 1st try: precise GPS. If it times out or is unavailable, try once more
    // with network location before giving up.
    navigator.geolocation.getCurrentPosition(
      onPos,
      (err) => {
        if (err && err.code === 1) {
          upd({
            geo: 'denied',
          });

          return;
        }

        navigator.geolocation.getCurrentPosition(
          onPos,
          (err2) =>
            upd({
              geo: err2 && err2.code === 1 ? 'denied' : 'fail',
            }),
          {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 60000,
          }
        );
      },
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

    if (!inArea(p.la, p.ln)) {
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
      insecure: D.ui.locInsecure,
      fail: D.ui.locFail,
    };

    const msg = msgMap[geo] || (has ? D.ui.locOk : '');
    // A Kandal pin outside the picture is drawn at its edge
    const x = has ? Math.max(14, Math.min(286, ((o.lng - PPB.ln0) / (PPB.ln1 - PPB.ln0)) * 300)) : 0,
      y = has ? Math.max(32, Math.min(144, ((PPB.la1 - o.lat) / (PPB.la1 - PPB.la0)) * 150)) : 0;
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

  const cl = locVm(s.co, updCo, () => store.state.co, true);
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
            // The saved line is "house no., street, sangkat": use it unless the customer typed one
            street: (s.co.street || '').trim() ? s.co.street : a.line || '',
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

  // Fields of the checkout form that get their own red line, checked together
  const CO_IDS = { name: 'co-name', phone: 'co-phone', sangkat: 'co-sangkat', street: 'co-street' };

  const coFieldErrs = () => {
    const errs = {};
    if (!s.prof.name.trim()) errs.name = 'epName';
    // Backend mode: a phone number is required, not optional
    if (store.apiOn && !validPhone(s.prof.phone)) errs.phone = 'epPhone';
    else if ((s.prof.phone || '').trim() && !validPhone(s.prof.phone)) errs.phone = 'epPhone';
    // Backend mode: the rider needs a real sangkat and house/street, not only the map pin
    if (store.apiOn && !(s.co.sangkat || '').trim()) errs.sangkat = 'coSangkatReq';
    if (store.apiOn && !(s.co.street || '').trim()) errs.street = 'coStreetReq';
    return errs;
  };

  // Shows every wrong field at once and puts the cursor in the first one.
  // Returns true when the form is not ready to be sent.
  const coFieldsFail = () => {
    const errs = coFieldErrs();
    if (!Object.keys(errs).length) return false;
    set({ coErr: '', coErrs: errs });
    focusFirst(CO_IDS, errs, ['name', 'phone', 'sangkat', 'street']);
    return true;
  };

  const checkReady = (needLoc) => {
    if (lines.length === 0) return 'empty';
    if (lines.some((x) => x.l.qty > x.v.stock)) return 'stock';
    if (Object.keys(coFieldErrs()).length) return 'phone';
    if (needLoc && (typeof s.co.lat !== 'number' || !inArea(s.co.lat, s.co.lng))) return 'needLoc';
    return '';
  };

  const toPay = () => {
    if (coFieldsFail()) return;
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

  if (s.confettiAt && s.confettiAt !== store._cfAt) {
    store._cfAt = s.confettiAt;
    setTimeout(() => store.confetti(), 60);
  }

  // Backend mode: send the order to the API (cash on delivery or KHQR)
  const placeViaApi = () => {
    if (store._placing) return;
    const co = s.co,
      pf = s.prof;
    // Same key if the customer clicks again or retries, so the order is never made twice
    store._orderKey = store._orderKey || 'web-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    store._placing = true;
    set({ coBusy: true, coErr: '' });
    placeOrderRequest(
      lines.map((x) => ({ sku: x.v.sku, quantity: x.l.qty })),
      {
        name: pf.name.trim(),
        phone: pf.phone.trim(),
        district: nearDist(co.lat, co.lng),
        lat: co.lat,
        lng: co.lng,
        note: co.note,
        sangkat: (co.sangkat || '').trim(),
        street: (co.street || '').trim(),
      },
      store._orderKey,
      payId === 'khqr' ? 'KHQR' : 'COD'
    )
      .then((order) => {
        store._orderKey = null;
        const clearCo = (st) =>
          Object.assign({}, st.co, { lat: null, lng: null, src: '', link: '', geo: '', dest: 'pp', prov: '', branch: '' });
        if (order.status === 'PENDING_PAYMENT') {
          // KHQR: the stock is reserved; show the QR and wait for the bank (AppContext.payAction)
          store.setState((st) => ({
            orders: [order].concat(st.orders.filter((o) => o.id !== order.id)),
            custCart: [],
            step: 'pay',
            coBusy: false,
            payOrderId: order.id,
            payInfo: null,
            coErr: '',
            co: clearCo(st),
          }));
          store.payAction('load');
          loadCatalog()
            .then(({ products }) => store.setState({ products }))
            .catch(() => {});
          return;
        }
        store.setState((st) => ({
          orders: [order].concat(st.orders.filter((o) => o.id !== order.id)),
          custCart: [],
          step: 'done',
          coBusy: false,
          confettiAt: Date.now(),
          payOrderId: order.id,
          placed: order.id,
          coErr: '',
          co: Object.assign({}, st.co, { lat: null, lng: null, src: '', link: '', geo: '', dest: 'pp', prov: '', branch: '' }),
          notes: [{ id: st.nextNote, k: 'placed', oid: order.id, st: '', read: false, at: store.stamp() }].concat(st.notes),
          nextNote: st.nextNote + 1,
        }));
        // Stock changed: load the latest numbers
        loadCatalog()
          .then(({ products }) => store.setState({ products }))
          .catch(() => {});
      })
      .catch((err) => {
        set({ coBusy: false, coErr: 'server', coErrMsg: err.message });
      })
      .finally(() => {
        store._placing = false;
      });
  };

  const confirmPay = () => {
    if (coFieldsFail()) return;
    const co = s.co,
      pf = s.prof,
      e = checkReady(true);
    if (e === 'empty') return;
    if (e) {
      needFail(e);
      return;
    }
    if (store.apiOn) {
      placeViaApi();
      return;
    }

    const id = '#' + s.nextOrd,
      la = co.lat,
      ln = co.lng;
    const where = {
      dest: 'pp',
      province: provOf(nearDist(la, ln)),
      district: nearDist(la, ln),
      pin: la.toFixed(5) + ', ' + ln.toFixed(5),
      mapUrl: mapUrlOf(la, ln),
      locSrc: co.src,
      address: (co.note || '').trim() || 'Shared location pin',
    };
    // Same rules as the backend: a new order is PLACED; only a KHQR order is paid now, COD is paid on delivery
    const paidNow = payId === 'khqr';
    const order = Object.assign(
      {
        id,
        mine: true,
        customer: pf.name.trim(),
        phone: pf.phone.trim(),
        date: store.TODAY,
        lines: lines.map((x) => ({
          sku: x.v.sku,
          pid: x.p.id,
          size: x.v.size,
          color: x.v.color,
          qty: x.l.qty,
          price: unitPrice(x),
        })),
        fulfil: 'delivery',
        note: '',
        pay: payId,
        paid: paidNow,
        dreq: true,
        status: 'PLACED',
        tracking: '',
        reservedUntil: null,
        ship: shipFee,
        subtotal,
        total,
        history: [
          {
            st: 'PLACED',
            at: store.stamp(),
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
      ]
        .slice(0, paidNow ? 2 : 1)
        .concat(s.notes),
      nextNote: s.nextNote + (paidNow ? 2 : 1),
    });
  };

  const po = s.orders.find((o) => o.id === s.payOrderId);
  const poDone = s.orders.find((o) => o.id === s.placed);
  const payActive = !!po && po.status === 'PENDING_PAYMENT',
    payExpired = !!po && po.status === 'CANCELLED';
  if (po && !store._qr) store._qr = {};
  const qrPath = po ? (store._qr[po.id] = store._qr[po.id] || store.qrPath(po.id)) : '';

  // Backend KHQR: what the server says about the payment on the screen
  const pi = po && po.api && s.payInfo && s.payInfo.order_no === po.id ? s.payInfo : null;
  const payApi = !!(po && po.api);

  const simulatePaid = () => {
    if (!po) return;
    if (payApi) {
      store.payAction('sim:paid');
      return;
    }
    set({
      orders: store.setStatus(s.orders, po.id, 'PACKING', {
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

  Object.assign(shared, {
    provText,
    distName,
    place,
    validPhone,
    coPrefill,
    dlvOf,
    trackSteps,
    mergeCarts,
    count,
    payIds,
    inArea,
    nearDist,
    mapUrlOf,
    parseMapLink,
    updEp,
    locVm,
  });

  // Receipt on the "Order placed" screen
  const doneLines = poDone
    ? poDone.lines.map((l) => {
        const p = s.products.find((x) => x.id === l.pid);
        const vl = p ? vmP(p, l.color) : null;
        return {
          name: l.name || (p ? pnOf(p) : l.sku),
          meta: D.fn.meta(l.size, D.col[l.color] || l.color) + ' · ×' + l.qty,
          priceText: fmt(l.price * l.qty),
          path: vl ? vl.path : '',
          hex: vl ? vl.hex : '#F2C6D4',
          img: vl ? vl.img : '',
          hasImg: !!(vl && vl.hasImg),
        };
      })
    : [];
  const doneStepList = poDone ? trackSteps(poDone) : [];
  const doneCur = doneStepList.find((x) => x.cls === 'cur') || doneStepList[0] || null;

  return {
    doneSteps: doneStepList,
    doneLines,
    doneSubText: poDone ? fmt(poDone.subtotal) : '',
    doneShipText: poDone ? (poDone.ship === 0 ? D.fn.free : fmt(poDone.ship)) : '',
    doneTotalAlt: poDone ? alt(poDone.total) : '',
    doneDate: poDone && poDone.history && poDone.history[0] ? poDone.history[0].at : '',
    donePaid: !!(poDone && poDone.paid),
    doneCurTitle: doneCur ? doneCur.title : '',
    doneCurSub: doneCur ? doneCur.sub : '',
    doneProgress: doneStepList.length
      ? Math.round((Math.max(0, doneStepList.findIndex((x) => x.cls === 'cur')) / (doneStepList.length - 1)) * 100) + '%'
      : '0%',
    doneId: s.placed || '',
    doneMethod: poDone ? D.pay[poDone.pay].t : '',
    doneTotal: poDone ? fmt(poDone.total, true) : '',
    ui: Object.assign({}, D.ui, siteUi, {
      thanks: D.fn.thanks(firstName),
      confirmed: D.fn.confirmed(s.placed),
      doneNote: D.fn.doneNote(poDone ? poDone.pay : 'cod'),
      okChip: poDone && poDone.paid ? D.ui.paidDone : D.ui.confirmedChip,
    }),
    cartLabel: D.fn.cartLabel(count),
    cartCount: count,
    hasCount: count > 0,
    itemsNText: A.x.itemsN(count),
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
    cl,
    coErr: ['stock', 'phone', 'needLoc', 'server'].indexOf(s.coErr) >= 0,
    coErrText:
      s.coErr === 'server'
        ? s.coErrMsg || ''
        : s.coErr === 'stock'
        ? D.ui.stockErr
        : s.coErr === 'needLoc'
          ? D.ui.locNeed
          : D.ui.needPhone,
    sumHead: D.ui.locTitle,
    sumMain: cl.pinText,
    sumNote: cl.note || '',
    hasSumNote: !!cl.note,
    coName: s.prof.name,
    coPhone: s.prof.phone,
    coF: fieldsVm(CO_IDS, s.coErrs || {}, (k) => D.ui[k] || k),
    coSangkat: s.co.sangkat || '',
    coStreet: s.co.street || '',
    onCoSangkat: (e) =>
      set({
        co: Object.assign({}, s.co, { sangkat: e.target.value }),
        coErr: '',
        coErrs: clearField(s.coErrs, 'sangkat'),
      }),
    onCoStreet: (e) =>
      set({
        co: Object.assign({}, s.co, { street: e.target.value }),
        coErr: '',
        coErrs: clearField(s.coErrs, 'street'),
      }),
    onCoSangkatBlur: () => {
      if (store.apiOn && !(store.state.co.sangkat || '').trim())
        store.setState((st) => ({ coErrs: Object.assign({}, st.coErrs, { sangkat: 'coSangkatReq' }) }));
    },
    onCoStreetBlur: () => {
      if (store.apiOn && !(store.state.co.street || '').trim())
        store.setState((st) => ({ coErrs: Object.assign({}, st.coErrs, { street: 'coStreetReq' }) }));
    },
    onCoName: (e) =>
      set({
        prof: Object.assign({}, s.prof, {
          name: e.target.value,
        }),
        coErr: '',
        coErrs: clearField(s.coErrs, 'name'),
      }),
    onCoPhone: (e) =>
      set({
        prof: Object.assign({}, s.prof, {
          phone: e.target.value,
        }),
        coErr: '',
        coErrs: clearField(s.coErrs, 'phone'),
      }),
    onCoNameBlur: () => {
      if (!store.state.prof.name.trim())
        store.setState((st) => ({ coErrs: Object.assign({}, st.coErrs, { name: 'epName' }) }));
    },
    onCoPhoneBlur: () => {
      const p = store.state.prof.phone || '';
      if (p.trim() && !validPhone(p))
        store.setState((st) => ({ coErrs: Object.assign({}, st.coErrs, { phone: 'epPhone' }) }));
    },
    phoneCls:
      ((s.prof.phone || '').trim() && !validPhone(s.prof.phone)) || !s.prof.name.trim() ? 'warn' : '',
    phoneBad: !!(((s.prof.phone || '').trim() && !validPhone(s.prof.phone)) || !s.prof.name.trim()),
    sumLoc: cl.has ? cl.pinText : '—',
    hasSaved: isCustomer && savedChips.length > 0,
    savedChips,
    payOpts,
    toPay,
    confirmPay,
    coBusy: !!s.coBusy,
    apiMode: !!store.apiOn,
    backToLoc: () =>
      set({
        step: 'form',
        coErr: '',
      }),
    pay2Khqr: payId === 'khqr' && !store.apiOn,
    pay2KhqrApi: payId === 'khqr' && !!store.apiOn,
    pay2Aba: payId === 'aba',
    dqrPath: store.qrPath('NEW' + s.nextOrd),
    payOrderId: s.payOrderId,
    payActive,
    payExpired,
    payClock: clock(((po && po.reservedUntil) || 0) - now),
    payStLabel: po ? D.st[po.status] : '',
    payStCls: po ? 'st-' + po.status : '',
    payTotal: po ? fmt(po.total, true) : '',
    payTotalAlt: po ? alt(po.total) : '',
    payIsKhqr: !!po && po.pay === 'khqr' && !payApi,
    // Backend KHQR pay screen
    payApi,
    payQrImg: pi && pi.qr_image ? pi.qr_image : '',
    payQrLoading: payApi && !pi,
    payFailed: !!pi && pi.payment_status === 'FAILED',
    payCanNewQr: !!pi && pi.can_new_qr,
    payNewQr: () => store.payAction('new'),
    payCanCheck: !!pi && !!pi.qr_image,
    payCheckOff: !pi || !pi.can_check || !!s.payBusy,
    payCheck: () => store.payAction('check'),
    payCanSim: payApi ? !!pi && pi.can_simulate : true,
    simWrong: () => store.payAction('sim:wrong_amount'),
    payBusy: !!s.payBusy,
    payIsAba: !!po && po.pay === 'aba',
    qrPath,
    abaRedirect: () => store.flash(D.fn.tAba),
    simulatePaid,
    payLater: () => {
      set({
        cartOpen: false,
        step: 'cart',
      });

      store.flash(D.fn.tLater);
    },
    simulateTimeout: () => {
      if (po && payApi) store.payAction('sim:expire');
      else if (po) store.expire([po.id]);
    },
    viewMyOrders: () =>
      set({
        cartOpen: false,
        step: 'cart',
        page: 'account',
        acctTab: 'orders',
      }),
  };
}
