import { AUTH_DELAY_MS, OTP_TTL_MS, cleanOtpInput, generateOtp } from '../../services/authService';
import { clearToken, setToken, storage } from '../../services/apiClient';
import { AVATAR_KEY, AVATAR_COLORS, avatarClass, avatarColor } from '../../services/userService';
import { fieldsVm, focusFirst, clearField, okEmail, apiField } from '../../utils/formErrors';
import {
  loginRequest,
  registerRequest,
  verifyEmailRequest,
  resendVerifyRequest,
  forgotRequest,
  checkResetRequest,
  resetPasswordRequest,
  cancelMyOrder,
  loadCatalog,
} from '../../services/shopApi';

export function accountVals(store, s, set, shared) {
  const {
    D,
    isKm,
    A,
    isCustomer,
    isStore,
    fmt,
    pnOf,
    place,
    validPhone,
    coPrefill,
    dlvOf,
    trackSteps,
    mergeCarts,
    vmP,
    openProduct,
    count,
    inArea,
    nearDist,
    mapUrlOf,
    parseMapLink,
    updEp,
    locVm,
    pageTitle,
    pol,
    policyText,
    footPages,
  } = shared;

  const signIn = (after, profPatch) => {
    const meU = s.users.find((u) => u.me);
    if (meU && meU.status === 'suspended') {
      set({
        auth: null,
      });

      store.flash(A.x.us.suspendedMsg, 'warn');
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
    store.flash(m.n ? D.fn.tMerged(m.n) : D.fn.tSigned, 'ok');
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

    const d = store.authDelay == null ? AUTH_DELAY_MS : store.authDelay;
    if (!d) {
      fn();
      return;
    }

    setTimeout(() => {
      if (store.state.auth)
        store.setState((st) => ({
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
        errField: '',
      }),
    });
  // k is a translation key; field says which input it belongs under.
  const failAuth = (k, field) => {
    const f = field || AUTH_ERR_FIELD[k] || '';
    set({
      auth: Object.assign({}, s.auth, {
        err: k,
        errField: f,
      }),
    });

    const mode = (store.state.auth && store.state.auth.mode) || 'login';
    if (f) focusFirst(AUTH_IDS[mode] || {}, { [f]: k }, [f]);
  };
  const failNow = (err, field) => {
    const f = field || AUTH_ERR_FIELD[err] || '';
    store.setState((st) => ({
      auth: st.auth ? Object.assign({}, st.auth, { busy: false, err, errField: f }) : null,
    }));

    const mode = (store.state.auth && store.state.auth.mode) || 'login';
    if (f) focusFirst(AUTH_IDS[mode] || {}, { [f]: err }, [f]);
  };

  // A 400 from the backend is a plain sentence. When it names a field of this
  // form, show it under that field instead of only above the button.
  const failApi = (e, mode) => {
    if (e.status === 401) return failNow('errWrongPw');
    const ids = AUTH_IDS[mode || (store.state.auth && store.state.auth.mode) || 'login'] || {};
    const field = e.status === 400 ? apiField(e.message, Object.keys(ids)) : '';
    failNow(e.message, field);
  };
  const viaApi = (request, onOk) => {
    store.setState((st) => ({
      auth: Object.assign({}, st.auth, { busy: true, err: '' }),
    }));
    request
      .then((res) => {
        store.setState((st) => ({
          auth: st.auth ? Object.assign({}, st.auth, { busy: false }) : null,
        }));
        onOk(res);
      })
      .catch((e) => failApi(e));
  };
  const sendOtp = (mode) => {
    const code = generateOtp();
    try {
      console.log('[The Little Closet demo] OTP for ' + (s.auth && s.auth.email) + ': ' + code);
    } catch (e) {}
    set({
      auth: Object.assign({}, store.state.auth, {
        mode,
        otp: code,
        otpExp: Date.now() + OTP_TTL_MS,
        tries: 0,
        otpIn: '',
        err: '',
      }),
    });
  };

  const OT = A.x.otp;

  // Error key -> the field it belongs under. Keys not listed here stay a
  // form-wide message (server problems, "too many tries", and so on).
  const AUTH_ERR_FIELD = {
    errEmail: 'email',
    errNoAcct: 'email',
    errNotAdmin: 'email',
    errAdminSusp: 'email',
    errUseAdmin: 'email',
    errPw: 'pw',
    errPw6: 'pw',
    errWrongPw: 'pw',
    errName: 'name',
    errCode: 'otp',
    errExp: 'otp',
    errMax: 'otp',
    errMatch: 'pw2',
  };

  // The input id of each field, per step of the sign-in modal
  const AUTH_IDS = {
    login: { email: 'a-email', pw: 'a-pw' },
    admin: { email: 'ad-email', pw: 'ad-pw' },
    register: { name: 'r-name', email: 'r-email', pw: 'r-pw' },
    verify: { otp: 'verify-in' },
    forgot: { email: 'f-email' },
    otp: { otp: 'otp-in' },
    newpw: { pw: 'np-1', pw2: 'np-2' },
    sent: {},
  };

  const authErrText = (key) => (key ? D.ui[key] || OT[key] || A.x.pf[key] || key : '');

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

  // Every field of the sign-in modal, so a step can be rendered without
  // checking which keys exist for its mode.
  const authF = fieldsVm(
    Object.assign(
      { email: 'a-email', pw: 'a-pw', pw2: 'np-2', name: 'r-name', otp: 'otp-in' },
      AUTH_IDS[am] || {}
    ),
    auth.errField ? { [auth.errField]: auth.err } : {},
    authErrText
  );

  // On blur only the shape of a value is checked, so an untouched empty form
  // does not turn red before the customer has typed anything. Submit checks
  // everything.
  const blurAuth = (test, key) => () => {
    const a = store.state.auth;
    if (!a) return;
    if (test(a)) failAuth(key);
  };

  const pageAccount = isCustomer && s.page === 'account',
    pageProfile = isCustomer && s.page === 'profile',
    pageEditP = isCustomer && s.page === 'editprofile' && !!s.ep,
    pageShop = isStore && !pageAccount && !pageEditP && !pageProfile;
  const hidOrd = s.hiddenOrders || [];
  // Backend orders always show: COD before it is paid, KHQR while it waits for the money (with "Pay now")
  const myPaid = s.orders.filter((o) => o.mine && (o.api || (o.paid && o.status !== 'PENDING_PAYMENT')));
  const myOrdersRaw = s.showHidden ? myPaid : myPaid.filter((o) => hidOrd.indexOf(o.id) < 0);
  const nHidden = myPaid.filter((o) => hidOrd.indexOf(o.id) >= 0).length;
  const ckey = isCustomer ? 'custCart' : 'guestCart';

  const saveToCart = (o) => {
    let cart = s[ckey].slice(),
      n = 0;
    o.lines.forEach((l) => {
      const f = store.findVar(l.sku);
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
      store.flash(A.x.noStock, 'warn');
      return;
    }

    set({
      [ckey]: cart,
    });

    store.flash(A.x.savedCart(n), 'ok');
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
    // Demo mode only: the real shop asks for the location at every order and keeps no address book
    !store.apiOn && {
      label: D.ui.tabAddresses,
      id: 'addr',
      count: 0,
    },
    {
      label: D.ui.profile,
      id: 'profile',
      count: 0,
    },
  ].filter(Boolean).map((n) => ({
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
      o.status === 'DELIVERED' ? 4 : store.STAGES.indexOf(o.status) >= 0 ? store.STAGES.indexOf(o.status) : 4;
    const pend = o.status === 'PENDING_PAYMENT';
    return {
      id: o.id,
      date: o.date,
      statusLabel: D.st[o.status],
      stCls: 'st-' + o.status,
      totalText: fmt(o.total, true),
      payText: D.fn.orderPayText(D.pay[o.pay].t, o.paid),
      provText: [place(o), o.address].filter(Boolean).join(' · '),
      locLine: [o.address, place(o)].filter(Boolean).join(', '),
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
          // Reviews are demo-only (out of scope for the MVP)
          canReview: !store.apiOn && o.status === 'DELIVERED' && !s.reviews.some((r) => r.by === 'me' && r.pid === l.pid),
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
      timeline: store.STAGES.map((st, i) => ({
        label: D.st[st],
        cls: idx === 4 || i < idx ? 'done' : i === idx ? 'cur' : '',
      })),
      note: !!stNote[o.status],
      noteText: stNote[o.status] || '',
      saveCart: () => saveToCart(o),
      canHide: ['DELIVERED', 'CANCELLED', 'REFUNDED'].indexOf(o.status) >= 0 && hidOrd.indexOf(o.id) < 0,
      hideLabel: A.x.hideOrd(o.id),
      hide: () => {
        set({
          hiddenOrders: hidOrd.concat([o.id]),
        });

        store.flash(A.x.hidOrd(o.id), 'ok');
      },
      hasMap: !!o.mapUrl,
      mapUrl: o.mapUrl || '#',
      // Returns are not part of the first version (business rules), so they are hidden with the backend
      canReturn: !o.api && o.status === 'DELIVERED',
      // The customer can cancel only before the shop starts packing
      canCancel: !!o.api && (o.status === 'PLACED' || o.status === 'CONFIRMED'),
      // KHQR order still waiting for the money: open the pay screen again
      canPay: !!o.api && o.status === 'PENDING_PAYMENT' && o.pay === 'khqr',
      payNow: () => {
        set({ cartOpen: true, step: 'pay', payOrderId: o.id, payInfo: null });
        store.payAction('load');
      },
      cancel: () => {
        store.ask({
          title: A.x.cf.cancelT,
          message: A.x.cf.cancelM(o.id),
          danger: true,
          okLabel: A.x.cf.cancelOk,
          cancelLabel: A.x.cf.keepOrder,
          onOk: () =>
            cancelMyOrder(o.id)
              .then((upd) => {
                store.setState((st) => ({ orders: st.orders.map((x) => (x.id === upd.id ? upd : x)) }));
                store.flash(D.ui.cancelOrder + ' ' + o.id, 'ok');
                loadCatalog()
                  .then(({ products }) => store.setState({ products }))
                  .catch(() => {});
              })
              .catch((err) => store.flash(err.message, 'warn')),
        });
      },
      requestReturn: () => {
        set({
          orders: store.setStatus(s.orders, o.id, 'RETURN_REQUESTED'),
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

        store.flash(D.fn.tReturn(o.id));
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

          store.flash(D.fn.wRemDone(pnOf(p)), 'ok');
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

  const ADDR_IDS = { label: 'ad-label', line: 'ad-line', link: 'ad-link' };

  const setNA = (k) => (e) =>
    set({
      newAddr: Object.assign({}, s.newAddr, {
        [k]: e.target.value,
      }),
      addrErr: '',
      addrErrs: clearField(s.addrErrs, k),
    });
  const ep = s.ep || {
    name: '',
    avatar: '',
    phone: '',
    lat: null,
    lng: null,
    src: '',
    link: '',
    geo: '',
    note: '',
    err: '',
  };

  const EP_IDS = { name: 'ep-name', phone: 'ep-phone' };
  const epF = fieldsVm(EP_IDS, ep.errs || {}, (k) => D.ui[k] || k);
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
  const el = locVm(ep, updEp, () => store.state.ep || {}, false);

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
        avatar: avatarColor(s.prof.avatar),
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
      errs: clearField(store.state.ep && store.state.ep.errs, k),
    });

  // Blur only checks the shape of a value that was typed
  const blurAddr = (field, test, key) => () => {
    const a = store.state.newAddr;
    if (!a || !test(a)) return;
    store.setState((st) => ({
      addrErr: '',
      addrErrs: Object.assign({}, st.addrErrs, { [field]: key }),
    }));
  };

  const blurEp = (field, test, key) => () => {
    const e = store.state.ep;
    if (!e || !test(e)) return;
    store.setState({ ep: Object.assign({}, e, { err: '', errs: { [field]: key } }) });
  };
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

    // Field problems first, all at once, so the customer sees every red line
    // in one go instead of fixing them one by one.
    const errs = {};
    if (!e.name.trim()) errs.name = 'epName';
    if ((e.phone || '').trim() && !validPhone(e.phone)) errs.phone = 'epPhone';
    if (Object.keys(errs).length) {
      set({ ep: Object.assign({}, e, { err: '', errs }) });
      focusFirst(EP_IDS, errs, ['name', 'phone']);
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
      typeof e.lat === 'number' && inArea(e.lat, e.lng)
        ? {
            lat: e.lat,
            lng: e.lng,
            src: e.src || 'saved',
          }
        : null;
    const prof = Object.assign({}, s.prof, {
      avatar: avatarColor(e.avatar),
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

    storage.write(AVATAR_KEY, prof.avatar);
    store.flash(D.fn.tProfile, 'ok');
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
          errs: clearField(s.rv && s.rv.errs, 'rating'),
        }),
      }),
  }));

  const RV_IDS = { rating: 'rv-rating', text: 'rv-text' };

  const submitReview = () => {
    const errs = {};
    if (!(rv.rating > 0)) errs.rating = 'reviewNeedStars';
    if (rv.text.trim().length < 3) errs.text = 'reviewNeedText';
    if (Object.keys(errs).length) {
      set({
        rv: Object.assign({}, s.rv, {
          err: false,
          errs,
        }),
      });

      focusFirst(RV_IDS, errs, ['rating', 'text']);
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

    store.flash(D.fn.tReview, 'ok');
  };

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
  return {
    mAcct: () => {
      set({
        menuOpen: false,
        page: 'profile',
      });

      pgTop();
    },
    notesLabel: D.fn.notesLabel(unread),
    hasUnread: unread > 0,
    unreadCount: unread,
    toggleNotes: () => {
      if (s.notesOpen) closeNotes();
      else
        set({
          notesOpen: true,
        });
    },
    openAccount: () => {
      set({
        page: 'profile',
      });

      pgTop();
    },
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
      clearToken();
      set({
        soBusy: true,
      });

      setTimeout(
        () => {
          store.setState({
            soBusy: false,
          });

          store.setState({
            role: 'guest',
            adminAuthed: false,
            page: 'shop',
            notesOpen: false,
            cartOpen: false,
          });

          store.flash(D.fn.tOut);
          store.startTyping();
        },
        store.authDelay == null ? 700 : store.authDelay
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
    // Profile "closet rail": the last 3 different pieces this customer bought
    profPieces: (() => {
      const seen = {};
      const out = [];
      myPaid
        .slice()
        .sort((a, b) => String(b.date || b.id).localeCompare(String(a.date || a.id)))
        .forEach((o) =>
          o.lines.forEach((l) => {
            if (out.length >= 3 || seen[l.pid]) return;
            const p = s.products.find((x) => x.id === l.pid);
            if (!p || !p.images || !p.images[0]) return;
            seen[l.pid] = true;
            out.push({ key: l.pid, img: p.images[0], label: pnOf(p) });
          })
        );
      return out;
    })(),
    profPiecesText: A.x.pf.pieces(myPaid.reduce((n, o) => n + o.lines.reduce((m, l) => m + (l.qty || 1), 0), 0)),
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
    authErrOn: !!auth.err && !auth.errField,
    authErr: authErrText(auth.err),
    authF,
    onAuthEmailBlur: blurAuth((a) => !!(a.email || '').trim() && !okEmail(a.email), 'errEmail'),
    onAuthPwBlur: blurAuth((a) => a.mode === 'register' && !!a.pw && a.pw.length < 6, 'errPw6'),
    onPw1Blur: blurAuth((a) => !!a.pw1 && a.pw1.length < 6, 'errPw6'),
    onPw2Blur: blurAuth((a) => !!a.pw2 && !!a.pw1 && a.pw1 !== a.pw2, 'errMatch'),
    onOtpBlur: blurAuth((a) => !!(a.otpIn || '').trim() && (a.otpIn || '').trim().length !== 6, 'errCode'),
    authOtp: am === 'otp',
    authNewPw: am === 'newpw',
    otpDemo: OT.demo(auth.email || ''),
    otpCode: auth.otp || '',
    otpIn: auth.otpIn || '',
    apiMode: !!store.apiOn,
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
      if (store.apiOn) {
        viaApi(loginRequest(auth.email.trim(), auth.pw), ({ token, user }) => {
          setToken(token);
          if (user.role === 'ADMIN') {
            // Admin accounts can shop too: sign in as a customer, Admin stays one click away
            store.setState({ adminAuthed: true, adminName: user.name });
            signIn(auth.after, { name: user.name, email: user.email });
            store.loadUserData(user, true);
            return;
          }
          if (!user.is_verified) {
            // Must confirm the email first: ask for the code that was emailed
            resendVerifyRequest(user.email).catch(() => {});
            store.setState((st) => ({
              auth: Object.assign({}, st.auth, { mode: 'verify', name: user.name, otpIn: '', err: '' }),
            }));
            return;
          }
          signIn(auth.after, {
            name: user.name,
            email: user.email,
          });
          store.loadUserData(user);
        });
        return;
      }
      const lu = s.users.find((x) => x.email.toLowerCase() === auth.email.trim().toLowerCase());
      if (lu && lu.pw && lu.pw !== auth.pw) return failAuth('errWrongPw');
      if (lu && lu.role === 'admin') return failAuth('errUseAdmin');
      withBusy(() =>
        signIn(auth.after, {
          email: auth.email.trim(),
        })
      );
    },
    adminIntroOn: !!s.adminIntro,
    adminIntroName: s.adminName || '',
    skipAdminIntro: () => store.skipAdminIntro(),
    doAdminLogin: () => {
      if (auth.busy) return;
      if (!okEmail(auth.email)) return failAuth('errEmail');
      if (!auth.pw) return failAuth('errPw');
      if (store.apiOn) {
        viaApi(loginRequest(auth.email.trim(), auth.pw), ({ token, user }) => {
          if (user.role !== 'ADMIN') return failNow('errNotAdmin');
          setToken(token);
          store.loadUserData(user);
          set({
            role: 'admin',
            adminAuthed: true,
            adminName: user.name,
            auth: null,
            reel: null,
            pid: null,
            cartOpen: false,
            notesOpen: false,
            rv: null,
            policyKey: '',
          });

          store.flash(A.x.pf.adminIn(user.name), 'ok');
          store.playAdminIntro();
        });
        return;
      }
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

        store.flash(A.x.pf.adminIn(u.name), 'ok');
        store.playAdminIntro();
      });
    },
    doRegister: () => {
      if (!auth.name.trim()) return failAuth('errName');
      if (!okEmail(auth.email)) return failAuth('errEmail');
      if (auth.pw.length < 6) return failAuth('errPw6');
      if (store.apiOn) {
        viaApi(registerRequest(auth.name.trim(), auth.email.trim(), auth.pw), ({ token }) => {
          setToken(token);
          store.setState((st) => ({
            auth: Object.assign({}, st.auth, { mode: 'verify', otpIn: '', err: '' }),
          }));
        });
        return;
      }
      upAuth({
        mode: 'verify',
      });
    },
    doVerify: () => {
      if (store.apiOn) {
        if (auth.busy) return;
        const code = (auth.otpIn || '').trim();
        if (code.length !== 6) return failAuth('errCode');
        viaApi(verifyEmailRequest(auth.email.trim(), code), ({ user }) => {
          signIn(auth.after, {
            name: user.name,
            email: user.email,
          });
          store.loadUserData(user);
        });
        return;
      }
      signIn(auth.after, {
        name: auth.name.trim() || s.prof.name,
        email: auth.email.trim(),
      });
    },
    resendVerify: () => {
      if (store.apiOn) resendVerifyRequest(auth.email.trim()).catch(() => {});
      store.flash(D.fn.sentTo(auth.email));
    },
    doForgot: () => {
      if (!okEmail(auth.email)) return failAuth('errEmail');
      if (store.apiOn) {
        // The backend answers the same way for every email, so nobody can test which emails exist
        viaApi(forgotRequest(auth.email.trim()), () =>
          store.setState((st) => ({
            auth: Object.assign({}, st.auth, { mode: 'otp', otp: '', otpIn: '', tries: 0, err: '' }),
          }))
        );
        return;
      }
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
      const a = store.state.auth;
      if (store.apiOn) {
        if (a.busy) return;
        const code = (a.otpIn || '').trim();
        if (code.length !== 6) return failAuth('errCode');
        viaApi(checkResetRequest(a.email.trim(), code), () =>
          store.setState((st) => ({
            auth: Object.assign({}, st.auth, { mode: 'newpw', code, pw1: '', pw2: '', otpIn: '', err: '' }),
          }))
        );
        return;
      }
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
      if (store.apiOn) {
        forgotRequest(store.state.auth.email.trim()).catch(() => {});
        store.flash(OT.resent, 'ok');
        return;
      }
      sendOtp('otp');
      store.flash(OT.resent, 'ok');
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
      const a = store.state.auth;
      if ((a.pw1 || '').length < 6) return failAuth('errPw6');
      if (a.pw1 !== a.pw2) return failAuth('errMatch');
      if (store.apiOn) {
        if (a.busy) return;
        viaApi(resetPasswordRequest(a.email.trim(), a.code, a.pw1), () => {
          store.setState((st) => ({
            auth: Object.assign({}, st.auth, {
              mode: 'login',
              pw: '',
              pw1: '',
              pw2: '',
              code: '',
              err: '',
              note: OT.saved,
            }),
          }));
          store.flash(OT.saved, 'ok');
        });
        return;
      }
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

      store.flash(OT.saved, 'ok');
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
    tabAddr: s.acctTab === 'addr' && !store.apiOn,
    tabWish: s.acctTab === 'wish',
    tabOrders: s.acctTab === 'orders',
    signOut: () => {
      store.ask({
        title: A.x.cf.outT,
        message: A.x.cf.outM,
        okLabel: A.x.cf.signOutOk,
        onOk: () => {
          clearToken();
          store.forgetUserData();
          set({
            role: 'guest',
            adminAuthed: false,
            page: 'shop',
            notesOpen: false,
            cartOpen: false,
            auth: null,
          });

          store.flash(D.fn.tOut);
          store.startTyping();
        },
      });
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
    epAvCls: avatarClass(ep.avatar),
    avatarPicks: AVATAR_COLORS.map((key) => ({
      key,
      cls: avatarClass(key),
      label: (A.x.epx.avNames || {})[key] || key,
      on: avatarColor(ep.avatar) === key,
      pick: () => updEp({ avatar: key }),
    })),
    epErr: !!epErrKey,
    epErrText,
    epF,
    onEpNameBlur: blurEp('name', (e) => !String(e.name || '').trim(), 'epName'),
    onEpPhoneBlur: blurEp(
      'phone',
      (e) => !!String(e.phone || '').trim() && !validPhone(e.phone),
      'epPhone'
    ),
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
    addrF: fieldsVm(ADDR_IDS, s.addrErrs || {}, (k) => D.ui[k] || k),
    onAddrLabel: setNA('label'),
    onAddrLine: setNA('line'),
    onAddrLink: setNA('link'),
    onAddrLabelBlur: blurAddr('label', (a) => !String(a.label || '').trim(), 'addrLabelReq'),
    onAddrLineBlur: blurAddr('line', (a) => !String(a.line || '').trim(), 'addrLineReq'),
    onAddrLinkBlur: blurAddr(
      'link',
      (a) => !!String(a.link || '').trim() && !parseMapLink(a.link),
      'locBadLink'
    ),
    saveAddr: () => {
      const a = s.newAddr;
      const errs = {};
      if (!a.label.trim()) errs.label = 'addrLabelReq';
      if (!a.line.trim()) errs.line = 'addrLineReq';

      const p = a.link.trim() ? parseMapLink(a.link) : null;
      if (!a.link.trim()) errs.link = 'addrLinkReq';
      else if (!p) errs.link = 'locBadLink';
      else if (!inArea(p.la, p.ln)) errs.link = 'locOut';

      if (Object.keys(errs).length) {
        set({ addrErr: '', addrErrs: errs });
        focusFirst(ADDR_IDS, errs, ['label', 'line', 'link']);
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
        addrErrs: {},
      });

      store.flash(D.fn.tAddr);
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
    rvF: fieldsVm(RV_IDS, rv.errs || {}, (k) => D.ui[k] || k),
    onRvText: (e) =>
      set({
        rv: Object.assign({}, s.rv, {
          text: e.target.value,
          err: false,
          errs: clearField(s.rv && s.rv.errs, 'text'),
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
  };
}
