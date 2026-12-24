import { HERO_IMG, PROMO_VIDEO } from '../../data/heroCopy';
import { PRODUCT_PHOTOS } from '../../data/products';
import { storage } from '../../services/apiClient';
import {
  createCategory,
  deleteCategory,
  deleteProduct,
  deleteUser,
  saveProduct,
  updateCategory,
  adminSetStatus,
  adminAssignDeliverer,
  adminDeliveryFailed,
  createDeliverer,
  loadDeliverers,
  delivererTelegramLink,
  loadCatalog,
  loadAdminReels,
  saveReel,
  updateReel,
  deleteReel,
  saveReelOrder,
  saveSocialLinks,
  saveShopSettings,
  saveDistrictFee,
  savePageContent,
  saveBannerContent,
  deleteContentItem,
} from '../../services/shopApi';

// Backend order steps: PLACED → CONFIRMED → PACKING → SHIPPED → DELIVERED
const API_NEXT = { PLACED: 'CONFIRMED', CONFIRMED: 'PACKING', PACKING: 'SHIPPED', SHIPPED: 'DELIVERED' };
const API_NEXT_TEXT = {
  en: { PLACED: 'Confirm order', CONFIRMED: 'Start packing', PACKING: 'Start delivery', SHIPPED: 'Mark delivered' },
  km: { PLACED: 'បញ្ជាក់ការបញ្ជាទិញ', CONFIRMED: 'ចាប់ផ្តើមវេចខ្ចប់', PACKING: 'ចាប់ផ្តើមដឹកជញ្ជូន', SHIPPED: 'សម្គាល់ថាបានដឹកដល់' },
};
const API_TEXT = {
  en: {
    deliverer: 'Deliverer',
    choose: 'Choose a deliverer',
    needDeliverer: 'Choose a deliverer before starting delivery.',
    addDeliverer: 'Add deliverer',
    name: 'Name',
    phone: 'Phone',
    needName: 'Enter the deliverer name.',
    needPhone: 'Enter the deliverer phone number.',
    badPhone: 'Enter a Cambodian number, for example 012 345 678.',
    failed: 'Delivery failed',
    failedAsk: 'Mark this delivery attempt as failed? The 2nd failed attempt cancels the order.',
    cancelAsk: 'Cancel this order? The stock goes back to the shop.',
    cancel: 'Cancel order',
    attempts: 'Failed attempts',
    tgLinked: 'Telegram connected · gets jobs from the bot',
    tgNotLinked: 'Telegram not connected',
    tgLink: 'Telegram link',
    tgCheck: 'Check again',
    tgCopied: 'Link copied · send it to the deliverer (valid 15 minutes)',
    tgHint: 'Send this link to the deliverer and ask them to press Start:',
    tgNow: 'Telegram connected',
    tgStill: 'Not connected yet',
  },
  km: {
    deliverer: 'អ្នកដឹក',
    choose: 'ជ្រើសរើសអ្នកដឹក',
    needDeliverer: 'សូមជ្រើសរើសអ្នកដឹក មុនចាប់ផ្តើមដឹកជញ្ជូន។',
    addDeliverer: 'បន្ថែមអ្នកដឹក',
    name: 'ឈ្មោះ',
    phone: 'លេខទូរស័ព្ទ',
    needName: 'សូមបញ្ចូលឈ្មោះអ្នកដឹក។',
    needPhone: 'សូមបញ្ចូលលេខទូរស័ព្ទអ្នកដឹក។',
    badPhone: 'សូមបញ្ចូលលេខកម្ពុជា ឧទាហរណ៍ 012 345 678។',
    failed: 'ដឹកមិនជោគជ័យ',
    failedAsk: 'សម្គាល់ថាការដឹកលើកនេះមិនជោគជ័យ? លើកទី២ នឹងលុបចោលការបញ្ជាទិញ។',
    cancelAsk: 'លុបចោលការបញ្ជាទិញនេះ? ស្តុកនឹងត្រឡប់ទៅហាងវិញ។',
    cancel: 'លុបចោលការបញ្ជាទិញ',
    attempts: 'ចំនួនដឹកបរាជ័យ',
    tgLinked: 'បានភ្ជាប់ Telegram · ទទួលការងារពី bot',
    tgNotLinked: 'មិនទាន់ភ្ជាប់ Telegram',
    tgLink: 'Link Telegram',
    tgCheck: 'ពិនិត្យម្តងទៀត',
    tgCopied: 'បាន copy link · សូមផ្ញើទៅអ្នកដឹក (ប្រើបាន 15 នាទី)',
    tgHint: 'ផ្ញើ link នេះទៅអ្នកដឹក ហើយឲ្យគាត់ចុច Start៖',
    tgNow: 'បានភ្ជាប់ Telegram ហើយ',
    tgStill: 'មិនទាន់ភ្ជាប់នៅឡើយ',
  },
};
import { fieldsVm, fieldVm, focusFirst, clearField, okPhone } from '../../utils/formErrors';
import { captureVideoFrame } from '../../services/mediaService';
import { removeReview } from '../../services/reviewService';
import { telegramShareUrl } from '../../services/telegramService';
import { THEME_KEY } from '../../services/userService';

export function adminVals(store, s, set, shared) {
  const {
    DD,
    D,
    isKm,
    A,
    isCustomer,
    isAdmin,
    adm,
    colorsOf,
    stars,
    pnOf,
    catsSorted,
    activeCats,
    catName,
    catById,
    provText,
    distName,
    dlvOf,
    trackSteps,
    vmP,
    payIds,
    pageTitle,
    pageBody,
    POSES,
    slideCap,
    slideSrc,
    WICON,
    wayText,
  } = shared;
  const AT = API_TEXT[isKm ? 'km' : 'en'];
  const DL_IDS = { name: 'dl-name', phone: 'dl-phone' };
  const apiNextText = API_NEXT_TEXT[isKm ? 'km' : 'en'];
  const short = {
    cod: 'COD',
    khqr: 'KHQR',
    aba: 'ABA',
  };

  const provName = (en) => {
    if (en === 'Kandal') return isKm ? 'ខេត្តកណ្តាល' : en;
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
  // Backend mode helpers: change the order on the server, then show the saved order
  const putOrder = (upd) =>
    store.setState((st) => ({ orders: st.orders.map((x) => (x.id === upd.id ? upd : x)) }));
  const reloadStock = () =>
    loadCatalog(true)
      .then(({ products }) => store.setState({ products }))
      .catch(() => {});
  const CF = A.x.cf;

  const apiAdvance = (o) => {
    const nx = API_NEXT[o.status];
    if (!nx) return;
    if (nx === 'SHIPPED' && !o.delivererId) {
      set({ ao: o.id });
      store.flash(AT.needDeliverer, 'warn');
      return;
    }

    store.ask({
      title: CF.statusT,
      message: CF.statusM(o.id, o.status, nx),
      okLabel: apiNextText[o.status] || CF.change,
      onOk: () =>
        adminSetStatus(o.id, nx)
          .then(({ order }) => {
            putOrder(order);
            if (nx === 'SHIPPED') store.setState({ tg: order.id, tgNote: '', ao: null });
            store.flash(A.tMarked(o.id, D.st[nx]), 'ok');
          })
          .catch((err) => store.flash(err.message, 'warn')),
    });
  };
  const advanceOrder = (o) => {
    if (o.api) return apiAdvance(o);
    const nx = store.NEXT[o.status];
    if (!nx) return;
    if (nx !== 'REFUNDED' && !o.mapUrl && o.dest !== 'prov') {
      set({
        ao: o.id,
      });

      store.flash(A.tNeedPin, 'warn');
      return;
    }

    if (!o.paid && nx !== 'REFUNDED') {
      set({
        ao: o.id,
      });

      store.flash(A.tUnpaid, 'warn');
      return;
    }

    const applyNext = () =>
    set(
      Object.assign(
        {
          orders: store.setStatus(
            s.orders,
            o.id,
            nx,
            nx === 'DELIVERED'
              ? {
                  paid: true,
                }
              : {}
          ),
          products: nx === 'REFUNDED' ? store.restock(s.products, o.lines) : s.products,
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

    store.ask({
      title: CF.statusT,
      message: CF.statusM(o.id, o.status, nx),
      okLabel: A.next[nx] || store.NEXTTXT[o.status] || CF.change,
      onOk: () => {
        applyNext();
        store.flash(A.tMarked(o.id, D.st[nx]), 'ok');
      },
    });
  };

  const cancelAdmin = (o) => {
    store.ask({
      title: CF.cancelT,
      message: CF.cancelM(o.id),
      danger: true,
      okLabel: CF.cancelOk,
      cancelLabel: CF.keepOrder,
      onOk: () => {
        if (o.api)
          return adminSetStatus(o.id, 'CANCELLED')
            .then(({ order }) => {
              putOrder(order);
              reloadStock();
              store.flash(A.tCancelled(o.id), 'bad');
            })
            .catch((err) => store.flash(err.message, 'warn'));

        set(
          Object.assign(
            {
              orders: store.setStatus(s.orders, o.id, 'CANCELLED', {
                reservedUntil: null,
              }),
              products: store.restock(s.products, o.lines),
            },
            notify(o, 'CANCELLED')
          )
        );

        store.flash(A.tCancelled(o.id), 'bad');
        return undefined;
      },
    });
  };

  const markPaid = (o) => {
    if (!o.mapUrl && o.dest !== 'prov') {
      set({
        ao: o.id,
      });

      store.flash(A.tNeedPin, 'warn');
      return;
    }

    set(
      Object.assign(
        {
          orders: store.setStatus(s.orders, o.id, 'PACKING', {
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

    store.flash(A.tPaid(o.id), 'ok');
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
    canAdvance: o.api
      ? !!API_NEXT[o.status]
      : !!store.NEXT[o.status] && (o.paid || o.status === 'RETURN_REQUESTED'),
    advText: o.api ? apiNextText[o.status] || '' : A.next[o.status] || '',
    advLabel: A.advLabel(o.id, (o.api ? apiNextText[o.status] : A.next[o.status]) || ''),
    advance: () => advanceOrder(o),
    manage: () =>
      set({
        ao: o.id,
      }),
  });

  // Orders waiting for the admin (backend orders also wait at PLACED and CONFIRMED)
  const needAction = s.orders.filter(
    (o) =>
      o.status === 'PACKING' ||
      o.status === 'RETURN_REQUESTED' ||
      (o.api && (o.status === 'PLACED' || o.status === 'CONFIRMED'))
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
    nav('deliverers', A.nav.deliverers, 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', 0),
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
        : distName(o.district) + ', ' + provText(o.district) + '\n' + X.mMap + ': ' + (o.mapUrl || '-');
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
                at: store.stamp(),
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
      store.flash(A.x.tgCopied, 'ok');
    },
    saveTgNote: () => {
      const o2 = tgSaveNote();
      if (o2) {
        set({
          orders: o2,
          tgNote: '',
        });

        store.flash(A.x.tgSaved, 'ok');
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
        });
      return Object.assign(base, {
        hasMap: !!o.mapUrl,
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
        history: aoO.history.map((h, i, arr) => ({
          label: h.st === 'NOTE' ? A.x.tgNoteH + ': ' + h.note : D.st[h.st],
          at: h.at,
          cls: i === arr.length - 1 ? 'cur' : 'done',
          cur: i === arr.length - 1 ? 'step' : 'false',
        })),
        steps: trackSteps(aoO),
        showSteps: aoO.status !== 'CANCELLED',
        canAdvance: aoO.api
          ? !!API_NEXT[aoO.status]
          : !!store.NEXT[aoO.status] && (aoO.paid || aoO.status === 'RETURN_REQUESTED'),
        advText: aoO.api ? apiNextText[aoO.status] || '' : A.next[aoO.status] || '',
        canMarkPaid: !aoO.api && aoO.status === 'PENDING_PAYMENT',
        // Backend rule: the admin can cancel only before packing starts
        canCancel: aoO.api
          ? ['PLACED', 'CONFIRMED'].indexOf(aoO.status) >= 0
          : ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PACKING'].indexOf(aoO.status) >= 0,
        isApi: !!aoO.api,
        canPickDeliverer: !!aoO.api && ['PLACED', 'CONFIRMED', 'PACKING'].indexOf(aoO.status) >= 0,
        delivererId: aoO.delivererId ? String(aoO.delivererId) : '',
        delivererName: aoO.delivererName || '',
        canFail: !!aoO.api && aoO.status === 'SHIPPED',
        attemptsText: aoO.attempts ? AT.attempts + ': ' + aoO.attempts + '/2' : '',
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
        history: [],
        steps: [],
        showSteps: false,
        canAdvance: false,
        advText: '',
        canMarkPaid: false,
        canCancel: false,
        isApi: false,
        canPickDeliverer: false,
        delivererId: '',
        delivererName: '',
        canFail: false,
        attemptsText: '',
      };
  const aqv = s.aq.trim().toLowerCase();
  const adminList = s.products.filter(
    (p) => !aqv || (p.name + ' ' + p.variants.map((v) => v.sku).join(' ')).toLowerCase().indexOf(aqv) >= 0
  );

  const adminProducts = adminList.map((p) => {
    const tot = store.stockOf(p),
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
              // Stock when the form was opened: the server adds only the admin's change to
              // today's stock, so orders placed while the form is open are not undone
              stockWas: v.stock,
            })),
            err: '',
          },
        }),
      remove: () => {
        const skus = p.variants.map((v) => v.sku);
        const removeHere = () => {
          store.setState((st) => ({
            products: st.products.filter((x) => x.id !== p.id),
            guestCart: st.guestCart.filter((l) => skus.indexOf(l.sku) < 0),
            custCart: st.custCart.filter((l) => skus.indexOf(l.sku) < 0),
            wish: st.wish.filter((x) => x !== p.id),
          }));

          store.flash(A.removed(p.name));
        };

        store.ask({
          title: CF.delProdT,
          message: CF.delProdM(pnOf(p)),
          danger: true,
          okLabel: CF.del,
          onOk: () => {
            if (!store.apiOn) {
              removeHere();
              return undefined;
            }

            return deleteProduct(p.id)
              .then(removeHere)
              .catch((e) => store.flash(e.message, 'warn', '', 5000));
          },
        });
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
  // Ids of the product form, used for the red border and for moving the cursor
  // to the first wrong field.
  const PF_IDS = { name: 'pf-name', price: 'pf-price' };
  const varId = (i, k) => 'pf-var-' + k + '-' + i;

  const upd = (patch) =>
    set({
      form: Object.assign({}, s.form, patch, {
        err: '',
      }),
    });

  // Typing in a field clears that field's error only
  const updField = (k, patch) =>
    set({
      form: Object.assign({}, s.form, patch, {
        err: '',
        errs: clearField(s.form && s.form.errs, k),
      }),
    });
  const updVar = (i, patch, field) =>
    set({
      form: Object.assign({}, s.form, {
        err: '',
        variants: s.form.variants.map((x, j) => (j === i ? Object.assign({}, x, patch) : x)),
        varErrs: field
          ? Object.assign({}, s.form.varErrs, {
              [i]: clearField(s.form.varErrs && s.form.varErrs[i], field),
            })
          : s.form.varErrs,
      }),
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

  const varErrOf = (i, k) => {
    const row = (fv.varErrs || {})[i];
    const key = row && row[k];
    return fieldVm(varId(i, k), key ? A.err[key] || key : '');
  };

  const formVariants = fv.variants.map((v, i) => ({
    size: v.size,
    color: v.color,
    sku: v.sku,
    stock: v.stock,
    skuF: varErrOf(i, 'sku'),
    stockF: varErrOf(i, 'stock'),
    onSize: (e) =>
      updVar(i, {
        size: e.target.value,
      }),
    onColor: (e) =>
      updVar(i, {
        color: e.target.value,
      }),
    onSku: (e) =>
      updVar(
        i,
        {
          sku: e.target.value,
        },
        'sku'
      ),
    onStock: (e) =>
      updVar(
        i,
        {
          stock: e.target.value,
        },
        'stock'
      ),
    remove: () =>
      upd({
        variants: s.form.variants.filter((x, j) => j !== i),
      }),
  }));

  const saveForm = () => {
    const price = parseFloat(f.price);
    const skus = f.variants.map((v) => v.sku.trim());
    const others = s.products
      .filter((p) => p.id !== f.id)
      .reduce((a, p) => a.concat(p.variants.map((v) => v.sku)), []);

    // Everything that is wrong, in one pass, so each field gets its own red line
    const errs = {};
    const varErrs = {};
    const varBad = (i, k, key) => {
      varErrs[i] = Object.assign({}, varErrs[i], { [k]: key });
    };

    if (!f.name.trim()) errs.name = 'name';
    if (!(price > 0)) errs.price = 'price';
    f.variants.forEach((v, i) => {
      const sku = skus[i];
      if (!sku) varBad(i, 'sku', 'sku');
      else if (skus.indexOf(sku) !== i) varBad(i, 'sku', 'skuUniq');
      else if (others.indexOf(sku) >= 0) varBad(i, 'sku', 'skuUsed');
      if (!/^\d+$/.test(String(v.stock).trim())) varBad(i, 'stock', 'stock');
    });

    const firstVar = Object.keys(varErrs).sort((a, b) => a - b)[0];
    if (Object.keys(errs).length || firstVar !== undefined || !f.variants.length) {
      set({
        form: Object.assign({}, f, {
          err: f.variants.length ? '' : 'vars',
          errs,
          varErrs,
        }),
      });

      const ids = Object.assign({}, PF_IDS);
      const order = ['name', 'price'];
      if (firstVar !== undefined) {
        Object.keys(varErrs[firstVar]).forEach((k) => {
          ids['v' + k] = varId(firstVar, k);
          errs['v' + k] = varErrs[firstVar][k];
          order.push('v' + k);
        });
      }

      focusFirst(ids, errs, order);
      return;
    }

    const orig = f.id ? s.products.find((p) => p.id === f.id) : null;
    const variants = f.variants.map((v) => {
      const was = orig ? orig.variants.find((x) => x.sku === v.sku.trim()) : null;
      return {
        sku: v.sku.trim(),
        size: v.size,
        color: v.color,
        stock: parseInt(v.stock, 10),
        stockWas: typeof v.stockWas === 'number' ? v.stockWas : undefined,
        base: was ? was.base : null,
        sale: was ? was.sale : null,
      };
    });

    const base = {
      origPrice: orig ? orig.price : undefined,
      images: (f.images || []).slice(),
      name: f.name.trim(),
      cat: f.cat,
      price: Math.round(price * 100) / 100,
      desc: f.desc.trim() || 'A new arrival from The Little Closet.',
      variants,
    };

    const writeForm = () => {
    if (store.apiOn) {
      if (f.busy) return;
      set({
        form: Object.assign({}, f, {
          err: '',
          busy: true,
        }),
      });
      saveProduct(f.id, base)
        .then((saved) => {
          store.setState((st) => ({
            products: f.id
              ? st.products.map((p) => (p.id === saved.id ? Object.assign({}, p, saved) : p))
              : st.products.concat([saved]),
            form: null,
          }));
          store.flash(f.id ? A.tUpdated : A.tAdded, 'ok');
        })
        .catch((e) => {
          store.setState((st) => ({
            form: st.form ? Object.assign({}, st.form, { busy: false }) : null,
          }));
          store.flash(e.message, 'warn', '', 5000);
        });
      return;
    }

    if (f.id) {
      set({
        products: s.products.map((p) => (p.id === f.id ? Object.assign({}, p, base) : p)),
        form: null,
      });

      store.flash(A.tUpdated, 'ok');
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

      store.flash(A.tAdded, 'ok');
    }
    };

    // Stock decides what shoppers can buy, so a change to it is confirmed with
    // the exact numbers before the product is saved.
    const was = f.id ? s.products.find((p) => p.id === f.id) : null;
    const stockMoves = was
      ? variants
          .map((v) => {
            const old = was.variants.find((x) => x.sku === v.sku);
            return old && old.stock !== v.stock ? { sku: v.sku, from: old.stock, to: v.stock } : null;
          })
          .filter(Boolean)
      : [];

    if (stockMoves.length) {
      store.ask({
        title: CF.stockT,
        message: stockMoves.map((m) => CF.stockM(m.sku, m.from, m.to)).join('\n'),
        okLabel: CF.save,
        onOk: () => writeForm(),
      });

      return;
    }

    writeForm();
  };

  const syncCat = (id, patch) => {
    if (!store.apiOn) return;
    store._catPatch = store._catPatch || {};
    store._catTimer = store._catTimer || {};
    store._catPatch[id] = Object.assign({}, store._catPatch[id], patch);
    clearTimeout(store._catTimer[id]);
    store._catTimer[id] = setTimeout(() => {
      const body = store._catPatch[id];
      delete store._catPatch[id];
      updateCategory(id, body).catch((e) => store.flash(e.message, 'warn', '', 5000));
    }, 600);
  };

  const swapOrder = (i, d) => () => {
    const a = catsSorted[i],
      b = catsSorted[i + d];
    if (!a || !b) return;
    syncCat(a.id, { order: b.order });
    syncCat(b.id, { order: a.order });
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

  const upCat = (id, patch) => {
    syncCat(id, patch);
    set({
      cats: s.cats.map((c) => (c.id === id ? Object.assign({}, c, patch) : c)),
    });
  };
  const catRows = catsSorted.map((c, i) => ({
    path: (store.SH[c.id] || store.SH.tops).p,
    hex: store.C[c.img] || '#F2C6D4',
    en: c.en,
    km: c.km,
    // Categories are edited in place, so the check runs on what is on screen
    enF: fieldVm('cat-en-' + c.id, c.en.trim() ? '' : A.x.catErrName),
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
        img: store.COLS[(store.COLS.indexOf(c.img) + 1) % store.COLS.length],
      }),
    delLabel: A.x.delCat(catName(c)),
    remove: () => {
      if (s.products.some((p) => p.cat === c.id)) {
        store.flash(A.x.catInUse, 'warn');
        return;
      }

      if (c.active && activeCats.length <= 1) {
        store.flash(A.keepCat, 'warn');
        return;
      }

      const removeHere = () =>
        store.setState((st) => ({
          cats: st.cats.filter((x) => x.id !== c.id),
          cat: st.cat === c.id ? 'All' : st.cat,
        }));

      store.ask({
        title: CF.delCatT,
        message: CF.delCatM(catName(c)),
        danger: true,
        okLabel: CF.del,
        onOk: () => {
          if (!store.apiOn) {
            removeHere();
            return undefined;
          }

          return deleteCategory(c.id)
            .then(removeHere)
            .catch((e) => store.flash(e.message, 'warn', '', 5000));
        },
      });
    },
    toggle: () => {
      if (c.active && activeCats.length <= 1) {
        store.flash(A.keepCat, 'warn');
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
  // Live shop: write one banner to the database (text on leaving the field, switch at once)
  const syncBan = (b) => {
    if (!store.apiOn) return;
    saveBannerContent(b)
      .then((saved) =>
        store.setState((st) => ({ banners: st.banners.map((x) => (x.id === b.id ? Object.assign({}, x, saved) : x)) }))
      )
      .catch((e) => store.flash(e.message, 'warn', '', 5000));
  };
  const curBan = (id) => store.state.banners.find((x) => x.id === id);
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
    // Saved when the admin leaves the field (not on every key)
    save: () => {
      const cur = curBan(b.id);
      if (cur) syncBan(cur);
    },
    toggle: () => {
      upBan(b.id, {
        active: !b.active,
      });
      syncBan(Object.assign({}, b, { active: !b.active }));
    },
    remove: () => {
      const drop = () =>
        store.setState((st) => ({
          banners: st.banners.filter((x) => x.id !== b.id),
        }));
      if (store.apiOn && b.dbId) {
        deleteContentItem(b.dbId)
          .then(drop)
          .catch((e) => store.flash(e.message, 'warn', '', 5000));
      } else drop();
    },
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
        store.ask({
          title: CF.delRevT,
          message: CF.delRevM(r.name),
          danger: true,
          okLabel: CF.del,
          onOk: () => {
            set({
              reviews: removeReview(s.reviews, r.id),
            });

            store.flash(A.x.us.revDeleted, 'ok');
          },
        });
      },
      delLabel: A.x.us.delRev(r.name),
    };
  });

  // Settings fields keep what the admin typed in setDraft, so a value that is
  // out of range stays on screen with a red line under it instead of being
  // thrown away silently.
  const SET_IDS = {
    freeThr: 'st-free',
    khrRate: 'st-khr',
    payTimeout: 'st-to',
  };
  s.rates.forEach((r, i) => {
    SET_IDS['fee' + i] = 'st-fee-' + i;
  });
  (s.distList || []).forEach((d) => {
    SET_IDS['dist' + d.id] = 'st-dist-' + d.id;
  });

  const sDraft = s.setDraft || {};
  const sErrs = s.setErrs || {};
  const setShown = (key, value) => (sDraft[key] === undefined ? String(value) : sDraft[key]);

  // Typing only fills the draft. Nothing reaches the shop until the admin presses
  // Save and confirms, so the confirm box can say exactly what will change.
  const SET_FIELDS = {};
  // api: where the value is saved in the backend: { s: 'settings column' } or { d: districtId }
  const setNum = (key, parse, ok, errKey, apply, label, current, api) => {
    SET_FIELDS[key] = { parse, ok, apply, label, current, api };
    return (e) => {
      const raw = e.target.value;
      const v = parse(raw);
      const good = Number.isFinite(v) && ok(v);
      store.setState((st) => ({
        setDraft: Object.assign({}, st.setDraft, { [key]: raw }),
        setErrs: good ? clearField(st.setErrs, key) : Object.assign({}, st.setErrs, { [key]: errKey }),
      }));
    };
  };

  const setF = fieldsVm(SET_IDS, sErrs, (k) => A.x.setErr[k] || k);

  // Everything in the draft that is valid and different from what the shop uses
  const setChangeList = () =>
    Object.keys(SET_FIELDS)
      .map((key) => {
        const raw = sDraft[key];
        if (raw === undefined) return null;
        const fld = SET_FIELDS[key];
        const v = fld.parse(raw);
        if (!Number.isFinite(v) || !fld.ok(v)) return null;
        if (v === fld.current) return null;
        return { key, value: v, from: fld.current, label: fld.label, apply: fld.apply, api: fld.api };
      })
      .filter(Boolean);

  const saveSettings = () => {
    if (Object.keys(sErrs).length) {
      store.flash(A.x.setFixFirst, 'warn');
      return;
    }

    const changes = setChangeList();
    if (!changes.length) {
      store.flash(A.x.setNoChange);
      return;
    }

    store.ask({
      title: A.x.cf.setT,
      message:
        A.x.cf.setM + '\n' + changes.map((c) => c.label + ': ' + c.from + ' → ' + c.value).join('\n'),
      okLabel: A.x.cf.save,
      onOk: () => {
        const done = () => {
          changes.forEach((c) => c.apply(c.value));
          store.setState({ setDraft: {}, setErrs: {}, setBusy: false });
          store.flash(A.x.setSaved, 'ok');
        };
        if (!store.apiOn) return done();
        // Backend: one request for the shop settings, one per changed district
        const body = {};
        const dist = [];
        changes.forEach((c) => {
          if (c.api && c.api.s) body[c.api.s] = c.value;
          if (c.api && c.api.d) dist.push([c.api.d, c.value]);
        });
        store.setState({ setBusy: true });
        Promise.resolve(Object.keys(body).length ? saveShopSettings(body) : null)
          .then(() => Promise.all(dist.map(([id, fee]) => saveDistrictFee(id, fee))))
          .then(done)
          .catch((e) => {
            store.setState({ setBusy: false });
            store.flash(e.message, 'warn');
          });
      },
    });
  };

  // Delivery fee of each district, Phnom Penh first (backend only)
  const distRows = (s.distList || []).map((d) => ({
    name: (isKm && d.km ? d.km : d.en) + (d.prov === 'Kandal' ? ' (' + provName('Kandal') + ')' : ''),
    label: A.feeLbl(isKm && d.km ? d.km : d.en),
    fee: setShown('dist' + d.id, d.fee),
    f: setF['dist' + d.id],
    onFee: setNum(
      'dist' + d.id,
      (t) => parseFloat(t),
      (v) => v >= 0 && v <= 100,
      'fee',
      (v) =>
        store.setState((st) => ({
          distList: st.distList.map((x) => (x.id === d.id ? Object.assign({}, x, { fee: v }) : x)),
          distFees: Object.assign({}, st.distFees, { [d.key]: v }),
        })),
      A.feeLbl(isKm && d.km ? d.km : d.en),
      d.fee,
      { d: d.id }
    ),
  }));

  // Social media links: typed into socDraft, saved to the backend with one button
  const SOC_NAMES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', telegram: 'Telegram', youtube: 'YouTube', x: 'X' };
  const socNow = s.social || {};
  const socDraft = s.socDraft || socNow;
  const socOk = (v) => !v.trim() || /^https?:\/\/\S+$/i.test(v.trim());
  const socRows = Object.keys(SOC_NAMES).map((k) => {
    const value = socDraft[k] || '';
    const bad = !socOk(value);
    return {
      key: k,
      id: 'st-soc-' + k,
      label: SOC_NAMES[k],
      value,
      cls: 'input' + (bad ? ' bad' : ''),
      bad,
      err: A.x.socBad,
      onChange: (e) => {
        const v = e.target.value;
        store.setState((st) => ({ socDraft: Object.assign({}, st.socDraft || st.social, { [k]: v }) }));
      },
    };
  });
  const socBad = socRows.some((r) => r.bad);
  const socDirty = Object.keys(SOC_NAMES).some((k) => (socDraft[k] || '').trim() !== (socNow[k] || ''));
  const saveSocial = () => {
    if (socBad || !socDirty || s.socBusy) return;
    if (!store.apiOn) return store.flash(A.x.socOffline, 'warn');
    store.setState({ socBusy: true });
    saveSocialLinks(socDraft)
      .then((social) => {
        store.setState({ social, socDraft: null, socBusy: false });
        store.flash(A.x.socSaved, 'ok');
      })
      .catch((e) => {
        store.setState({ socBusy: false });
        store.flash(e.message, 'warn');
      });
  };

  const rateRows = s.rates.map((r, i) => ({
    name: isKm && r.km ? r.km : r.en,
    label: A.feeLbl(isKm && r.km ? r.km : r.en),
    fee: setShown('fee' + i, r.fee),
    f: setF['fee' + i],
    onFee: setNum(
      'fee' + i,
      (t) => parseFloat(t),
      (v) => v >= 0 && v <= 100,
      'fee',
      (v) =>
        store.setState((st) => ({
          rates: st.rates.map((x, j) =>
            j === i
              ? Object.assign({}, x, {
                  fee: v,
                })
              : x
          ),
        })),
      A.feeLbl(isKm && r.km ? r.km : r.en),
      r.fee,
      { s: 'pp_fee_usd' }
    ),
  }));

  // Cash on delivery is always on; the shop can switch KHQR on or off. ABA PayWay is not offered.
  const payRows = ['khqr'].map((k) => ({
    label: D.pay[k].t,
    desc: D.pay[k].d,
    on: s.payOn[k],
    swCls: s.payOn[k] ? 'on' : '',
    swLabel: A.enable(D.pay[k].t),
    toggle: () => {
      if (s.payOn[k] && payIds.length <= 1) {
        store.flash(A.keepPay);
        return;
      }

      const payOn = Object.assign({}, s.payOn, { [k]: !s.payOn[k] });
      set({ payOn });
      if (store.apiOn) {
        const list = ['cod'].concat(payOn.khqr ? ['khqr'] : []);
        saveShopSettings({ pay_methods: list.join(',') }).catch((e) => {
          store.setState({ payOn: s.payOn }); // put the switch back
          store.flash(e.message, 'warn');
        });
      }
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
    store.ALLST.map((st) => {
      const n = s.orders.filter((o) => o.status === st).length;
      return {
        label: D.st[st],
        n,
        v: String(n),
      };
    })
  );

  const repPay = bars(
    ['cod', 'khqr'].map((k) => {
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

  const X = A.x;

  // Show the change at once, then tell the backend. If the backend says no,
  // the reels are read again so the screen matches the database.
  const refreshReels = () =>
    loadAdminReels()
      .then((reels) => store.setState({ reels }))
      .catch(() => {});

  // patch uses the API field names (visible, name, dur, ...), not the form names
  const upReel = (id, patch) => {
    set({
      reels: s.reels.map((r) => (r.id === id ? Object.assign({}, r, patch) : r)),
    });

    if (store.apiOn) {
      updateReel(id, patch).catch((err) => {
        store.flash(err.message, 'warn');
        refreshReels();
      });
    }
  };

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

    if (store.apiOn) {
      saveReelOrder(a.map((r) => r.id))
        .then((reels) => store.setState({ reels }))
        .catch((err) => {
          store.flash(err.message, 'warn');
          refreshReels();
        });
    }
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
        store.ask({
          title: CF.delReelT,
          message: CF.delReelM(nm),
          danger: true,
          okLabel: CF.del,
          onOk: () => {
            set({
              reels: s.reels.filter((x) => x.id !== r.id),
              reel: s.reel && s.reel.id === r.id ? null : s.reel,
              rf: s.rf && s.rf.id === r.id ? null : s.rf,
            });

            if (store.apiOn) {
              // The backend also deletes the video file
              deleteReel(r.id).catch((err) => {
                store.flash(err.message, 'warn');
                refreshReels();
              });
            }

            store.flash(A.removed(nm));
          },
        });
      },
    };
  });

  const rf = s.rf,
    rfv = Object.assign({}, blankRf, rf || {});
  const RF_IDS = { name: 'rf-name', pid: 'rf-prod', dur: 'rf-dur', video: 'rf-video', cover: 'rf-cover' };
  const upRf = (p, field) =>
    store.setState((st) => ({
      rf: Object.assign({}, st.rf, p, {
        err: '',
        errs: field ? clearField(st.rf && st.rf.errs, field) : (st.rf && st.rf.errs) || {},
      }),
    }));
  const autoCover = (url) => {
    if (!url) return;
    captureVideoFrame(url).then((cover) => {
      if (!cover) return;
      store.setState((st) =>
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
      upRf(
        {
          pid: p.id,
        },
        'pid'
      ),
  }));

  const saveRf = () => {
    const f = s.rf;
    if (!f) return;

    const dur = parseInt(f.dur, 10);
    const errs = {};
    if (!f.name.trim()) errs.name = 'name';
    if (!s.products.some((p) => p.id === f.pid)) errs.pid = 'prod';
    if (!(dur > 0 && dur < 600)) errs.dur = 'dur';
    if (f.video && !/^(https?:\/\/\S+|blob:\S+|data:video\/\S+|\/\S+)$/i.test(f.video)) errs.video = 'video';
    if (f.cover && !/^(https?:\/\/\S+|blob:\S+|data:image\/\S+|\/\S+)$/i.test(f.cover)) errs.cover = 'cover';
    if (Object.keys(errs).length) {
      set({ rf: Object.assign({}, f, { err: '', errs }) });
      focusFirst(RF_IDS, errs, ['name', 'pid', 'dur', 'video', 'cover']);
      return;
    }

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

    // With the backend on, the video is uploaded to the server and the reel is
    // saved in the database, so every visitor sees it. The form stays open until
    // that finishes, in case the upload fails.
    if (store.apiOn) {
      set({
        rf: Object.assign({}, f, {
          err: '',
          saving: true,
        }),
      });

      saveReel(f.id, item)
        .then((reels) => {
          set({
            reels,
            rf: null,
          });

          store.flash(f.id ? X.reelUpdated : X.reelAdded, 'ok');
        })
        .catch((e) => {
          store.setState((st) => ({
            rf: st.rf ? Object.assign({}, st.rf, { saving: false }) : null,
          }));

          store.flash(e.message, 'warn');
        });
      return;
    }

    // No backend: keep the reel in this browser only (demo mode)
    if (f.id) {
      set({
        reels: s.reels.map((r) => (r.id === f.id ? Object.assign({}, r, item) : r)),
        rf: null,
      });

      store.flash(X.reelUpdated, 'ok');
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

      store.flash(X.reelAdded, 'ok');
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
  const addCat = () => {
    const order = Math.max.apply(null, s.cats.map((c) => c.order).concat([0])) + 1;
    if (store.apiOn) {
      createCategory({
        en: 'New category ' + s.nextCat,
        km: 'ប្រភេទថ្មី ' + s.nextCat,
        order,
        active: true,
        img: 'Oat',
      })
        .then((cat) =>
          store.setState((st) => ({
            cats: st.cats.concat([cat]),
            nextCat: st.nextCat + 1,
          }))
        )
        .catch((e) => store.flash(e.message, 'warn', '', 5000));
      return;
    }
    set({
      cats: s.cats.concat([
        {
          id: 'c' + s.nextCat,
          en: X.newCat,
          km: '',
          order,
          active: true,
          img: 'Oat',
        },
      ]),
      nextCat: s.nextCat + 1,
    });
  };
  const HD = {
    en: {
      eyebrow: 'Good morning',
      l1: 'WELCOME TO',
      l2: 'our closet',
      sub: 'Soft knits, glossy satin and sweet polka dots. New pieces just landed.',
    },
    km: {
      eyebrow: 'អរុណសួស្តី',
      l1: 'សូមស្វាគមន៍',
      l2: 'មកកាន់ហាង',
      sub: 'អាវត្បាញទន់ សាទីនរលោង និងលំនាំចំណុចគួរឲ្យស្រឡាញ់ ទើបមកដល់ថ្មីៗ',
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
      setTimeout(() => store.startTyping(store.state.lang), 0);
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

    setTimeout(() => store.startTyping(store.state.lang), 0);
    store.flash(X.resetDone, 'ok');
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
    setTimeout(() => store.startTyping(store.state.lang), 0);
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
    store.setState((st) => ({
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
    store.setState((st) => ({
      mx: st.mx ? Object.assign({}, st.mx, o) : null,
    }));
  const openMxUrl = (url, target, aw, ah, extra) => {
    if (!url) return;
    store.urlImg(url).then((r) => {
      if (!r) {
        store.flash(MXT.loadFail, 'warn');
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
    store.vidMeta(url).then((m) => {
      if (!m) {
        store.flash(MXT.loadFail, 'warn');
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
    store.setState((st) => ({
      form: Object.assign({}, st.form, {
        imgUrl: v,
        imgErr: '',
      }),
    }));
  };

  const addImgUrl = () => {
    const v = ((s.form && s.form.imgUrl) || '').trim();
    if (!/^(https?:\/\/\S+|data:image\/\S+|blob:\S+|\/\S+)$/i.test(v)) {
      store.setState((st) => ({
        form: Object.assign({}, st.form, {
          imgErr: 'badUrl',
        }),
      }));

      return;
    }

    store.setState((st) => ({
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

  // Backend mode: pick photos, shrink them to max 1000px and show them in the form.
  // They are sent to the server when the product is saved (saveProduct in shopApi.js).
  // Demo mode (no backend) keeps upload off, because the browser storage is too small for photos.
  const uploadImgs = () => {
    if (!store.apiOn) {
      store.flash(X.up.offTip, 'warn');
      return;
    }
    store.pickFiles('image/*', true, (fs) => {
      const room = Math.max(0, 12 - fImgs.length);
      if (fs.length > room) store.flash(isKm ? 'រូបភាពអតិបរមា 12 សម្រាប់ផលិតផលមួយ' : 'Up to 12 photos per product', 'warn');
      Promise.all(fs.slice(0, room).map((fl) => store.fileToImg(fl, 1000))).then((urls) =>
        setImgs((a) => a.concat(urls.filter((u) => /^data:image\//.test(u))))
      );
    });
  };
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
    // Live shop: the two pages that swapped places get their new order in the database
    if (key === 'pages' && store.apiOn) {
      Promise.all([i, j].map((k) => (a[k].dbId ? savePageContent(a[k], k + 1) : null))).catch((e) =>
        store.flash(e.message, 'warn', '', 5000)
      );
    }
  };

  const tog = (key, id) => {
    if (key === 'slides') {
      const it = s.slides.find((x) => x.id === id);
      if (it && it.visible && s.slides.filter((x) => x.visible).length <= 1) {
        store.flash(XC.lastSlide, 'warn');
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
    if (key === 'pages' && store.apiOn) {
      const pg = s.pages.find((x) => x.id === id);
      if (pg) savePageContent(Object.assign({}, pg, { visible: !pg.visible })).catch((e) => store.flash(e.message, 'warn', '', 5000));
    }
  };

  const delItem = (key, id, title) => {
    if (key === 'slides') {
      const it = s.slides.find((x) => x.id === id);
      if (it && it.visible && s.slides.filter((x) => x.visible).length <= 1) {
        store.flash(XC.lastSlide, 'warn');
        return;
      }
    }

    store.ask({
      title: CF.delContentT,
      message: CF.delContentM(title || XC.untitled),
      danger: true,
      okLabel: CF.del,
      onOk: () => {
        // Live shop: a policy page is deleted in the database first
        const pg = key === 'pages' && store.apiOn ? s.pages.find((x) => x.id === id) : null;
        if (pg && pg.dbId) {
          deleteContentItem(pg.dbId)
            .then(() => {
              store.setState((st) => ({ pages: st.pages.filter((x) => x.id !== id) }));
              store.flash(XC.deleted, 'ok');
            })
            .catch((e) => store.flash(e.message, 'warn', '', 5000));
          return;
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

        store.flash(XC.deleted, 'ok');
      },
    });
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
    remove: () => delItem(key, x.id, title || XC.untitled),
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

  // Ids per kind: a slide caption, a way title, a policy page title and body
  const ED_IDS = { slides: 'ed-cen', ways: 'ed-ten', ten: 'ed-pten', ben: 'ed-ben' };

  const upEd = (o, field) =>
    store.setState((st) => ({
      ed: Object.assign({}, st.ed, o, {
        err: '',
        errs: field ? clearField(st.ed && st.ed.errs, field) : (st.ed && st.ed.errs) || {},
      }),
    }));
  const saveEd = () => {
    const e = store.state.ed;
    if (!e) return;

    const t = (v) => (v || '').trim();
    if (e.kind === 'slides') {
      if (!t(e.en)) {
        store.setState((st) => ({
          ed: Object.assign({}, st.ed, { err: '', errs: { slides: XC.errCap } }),
        }));

        focusFirst(ED_IDS, { slides: 1 }, ['slides']);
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
        store.setState((st) => ({
          ed: Object.assign({}, st.ed, { err: '', errs: { ways: XC.errTitle } }),
        }));

        focusFirst(ED_IDS, { ways: 1 }, ['ways']);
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
        const errs = {};
        if (!t(e.ten)) errs.ten = XC.errTitle;
        if (!t(e.ben)) errs.ben = XC.errBody;
        store.setState((st) => ({ ed: Object.assign({}, st.ed, { err: '', errs }) }));
        focusFirst(ED_IDS, errs, ['ten', 'ben']);
        return;
      }

      const item = {
        ten: t(e.ten),
        tkm: t(e.tkm),
        ben: t(e.ben),
        bkm: t(e.bkm),
        visible: e.visible !== false,
      };

      // Live shop: save to the database, then show the saved page (the editor stays open on an error)
      if (store.apiOn) {
        const old = e.id ? s.pages.find((x) => x.id === e.id) : null;
        const page = Object.assign({}, old || { key: null }, item);
        const sort = old ? s.pages.indexOf(old) + 1 : s.pages.length + 1;
        store.setState((st) => ({ ed: Object.assign({}, st.ed, { busy: true }) }));
        savePageContent(page, sort)
          .then((saved) => {
            store.setState((st) => ({
              pages: old ? st.pages.map((x) => (x.id === old.id ? saved : x)) : st.pages.concat([saved]),
              ed: null,
            }));
            store.flash(e.id ? XC.saved : XC.added, 'ok');
          })
          .catch((err) => store.setState((st) => ({ ed: Object.assign({}, st.ed, { busy: false, err: err.message }) })));
        return;
      }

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

    store.flash(e.id ? XC.saved : XC.added, 'ok');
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
    upEdImg: () => store.pickFiles('image/*', false, (fs) => openMxImg(fs[0], 'slide', 4, 5)),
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
        visible: !(store.state.ed && store.state.ed.visible !== false),
      }),
    edF: fieldsVm(ED_IDS, (edv && edv.errs) || {}, (k) => k),
    onEdEn: (e) =>
      upEd(
        {
          en: e.target.value,
        },
        edv && edv.kind === 'ways' ? 'ways' : 'slides'
      ),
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
      upEd(
        {
          ten: e.target.value,
        },
        'ten'
      ),
    onEdTkm: (e) =>
      upEd({
        tkm: e.target.value,
      }),
    onEdBen: (e) =>
      upEd(
        {
          ben: e.target.value,
        },
        'ben'
      ),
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
      store.flash(A.x.ap.applied(A.x.ap.n[k]), 'ok');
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
            store.flash(US.lastAdmin, 'warn');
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

          store.flash(ns === 'active' ? US.tAct(u.name) : US.tSusp(u.name), 'ok');
        },
        onRole: (e) => {
          const r = e.target.value;
          if (lastAdmin && r !== 'admin') {
            store.flash(US.lastAdmin, 'warn');
            set({
              users: s.users.slice(),
            });

            return;
          }

          if (r === u.role) return;
          store.ask({
            title: CF.roleT,
            message: CF.roleM(u.name, US.role[r]),
            okLabel: CF.change,
            onOk: () => {
              setU(u.id, {
                role: r,
              });

              store.flash(US.tRole(u.name, US.role[r]), 'ok');
            },
            // Put the dropdown back if the admin changes their mind
            onCancel: () => set({ users: s.users.slice() }),
          });
        },
        view: () =>
          set({
            uView: u.id,
          }),
        canRemove: !u.me && !lastAdmin && !(store.apiOn && store.me && store.me.id === u.id),
        remove: () => {
          store.ask({
            title: CF.delUserT,
            message: CF.delUserM(u.name),
            danger: true,
            okLabel: CF.del,
            onOk: () => {
              const removeHere = () => {
                store.setState((st) => ({
                  users: st.users.filter((x) => x.id !== u.id),
                  uView: st.uView === u.id ? null : st.uView,
                }));
                store.flash(US.tRemoved(u.name), 'ok');
              };

              if (!store.apiOn) {
                removeHere();
                return undefined;
              }

              // The row goes away only after the database has really deleted the user
              return deleteUser(u.id)
                .then(removeHere)
                .catch((e) => store.flash(e.message, 'warn', '', 5000));
            },
          });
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
      store.flash(XC.imgBad, 'warn');
      return;
    }

    if (f.size > 10 * 1024 * 1024) {
      store.flash(XC.imgBig, 'warn');
      return;
    }

    store.loadImg(f, 2400).then((r) => {
      if (!r) {
        store.flash(XC.imgBad, 'warn');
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
    const m = store.state.mx;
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

      store.flash(X.up.vidOk, 'ok');
      return;
    }

    store.cropImg(m).then((url) => {
      if (url === m.src && !/^data:/.test(url)) {
        store.flash(MXT.corsFail, 'warn');
        return;
      }

      if (m.target === 'slide') {
        upEd({
          img: url,
        });

        store.flash(XC.imgOk, 'ok');
      } else if (m.target === 'prod') {
        setImgs((a) =>
          m.idx == null || m.idx >= a.length ? a.concat([url]) : a.map((u, j) => (j === m.idx ? url : u))
        );

        store.flash(MXT.prodOk, 'ok');
      } else {
        upRf({
          cover: url,
        });

        store.flash(X.up.coverOk, 'ok');
      }

      store.setState({
        mx: null,
      });
    });
  };

  const exportVid = () => {
    const m = store.state.mx;
    if (!m || m.kind !== 'video' || m.prog >= 0) return;
    upMx({
      prog: 0,
    });

    store.cropVideo(m, (p) =>
      store.setState((st) => ({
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

        store.flash(MXT.vidDone(r.kb >= 1024 ? (r.kb / 1024).toFixed(1) + ' MB' : r.kb + ' KB'), 'ok');
      })
      .catch((e) => {
        upMx({
          prog: -1,
        });

        store.flash(e && e.message === 'cors' ? MXT.vidCors : MXT.vidFail, 'warn');
      });
  };

  const mxvm = {
    mxOpen: !!MX && isAdmin,
    mxv,
    exportVid,
    onMxT0: (e) => {
      const v = parseFloat(e.target.value) || 0;
      store.setState((st) =>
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
      store.setState((st) =>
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
      const e = store.state.ed;
      openMxUrl((e && e.img) || HERO_IMG, 'slide', 4, 5);
    },
    cropRfCover: () => {
      const r = store.state.rf;
      if (r && r.cover) openMxUrl(r.cover, 'cover', 9, 16);
    },
    cropRfVideo: () => {
      const r = store.state.rf;
      if (r && r.video) openMxVid(r.video, MXT.current, 0);
    },
    upProdImg: () =>
      store.pickFiles('image/*', false, (fs) => {
        const f = fs[0];
        if (!f || !/^image\//.test(f.type)) {
          store.flash(XC.imgBad, 'warn');
          return;
        }

        if (f.size > 10 * 1024 * 1024) {
          store.flash(XC.imgBig, 'warn');
          return;
        }

        store.loadImg(f, 2400).then((r) => {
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
      const m = store.state.mx;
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
        zoom: Math.min(3, Math.round((((store.state.mx || {}).zoom || 1) + 0.1) * 10) / 10),
      }),
    mxZoomOut: () =>
      upMx({
        zoom: Math.max(1, Math.round((((store.state.mx || {}).zoom || 1) - 0.1) * 10) / 10),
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
    rfF: fieldsVm(RF_IDS, rfv.errs || {}, (k) => X.reelErr[k] || k),
    rfSamples,
    rfProds,
    closeRf: () =>
      set({
        rf: null,
      }),
    saveRf,
    onRfName: (e) =>
      upRf(
        {
          name: e.target.value,
        },
        'name'
      ),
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
      upRf(
        {
          video: e.target.value.trim(),
        },
        'video'
      ),
    onRfCover: (e) =>
      upRf(
        {
          cover: e.target.value.trim(),
        },
        'cover'
      ),
    onRfDur: (e) =>
      upRf(
        {
          dur: e.target.value,
        },
        'dur'
      ),
    toggleRfVis: () =>
      upRf({
        visible: !(s.rf && s.rf.visible),
      }),
    upRfVideo: () =>
      store.pickFiles('video/*', false, (fs) => {
        const f = fs[0];
        if (!f || !/^video\//.test(f.type)) {
          store.flash(X.up.vidBad, 'warn');
          return;
        }

        if (f.size > 50 * 1024 * 1024) {
          store.flash(X.up.vidBig, 'warn');
          return;
        }

        openMxVid(URL.createObjectURL(f), f.name, Math.round(f.size / 1024));
      }),
    upRfCover: () => store.pickFiles('image/*', false, (fs) => openMxImg(fs[0], 'cover', 9, 16)),
    clearRfVideo: () =>
      upRf({
        video: '',
      }),
    rfCoverFromVideo: () => {
      const v = store.state.rf && store.state.rf.video;
      if (!v) {
        store.flash(X.up.frameNoVid, 'warn');
        return;
      }

      captureVideoFrame(v).then((cover) => {
        if (!cover) {
          store.flash(X.up.frameFail, 'warn');
          return;
        }

        upRf({ cover });
        store.flash(X.up.frameOk, 'ok');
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
    ad: Object.assign({}, A, {
      orderNLabel: A.orderN(ao.id),
    }),
    co,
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
    // Deliverers page (DelivererManagement keeps its own list and shares it with the order window)
    tabDeliverers: s.tab === 'deliverers',
    dlKm: isKm,
    dlFlash: (msg, tone) => store.flash(msg, tone),
    dlAsk: (opts) => store.ask(opts),
    setDelivererList: (list) => store.setState({ deliverers: list }),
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
      }),
    aoAdvance: () => {
      if (aoO) advanceOrder(aoO);
    },
    aoMarkPaid: () => {
      if (aoO) markPaid(aoO);
    },
    aoCancel: () => {
      if (aoO) cancelAdmin(aoO);
    },
    apiText: AT,
    deliverers: (s.deliverers || []).filter((d) => d.is_active !== false),
    newDl: s.newDl || { name: '', phone: '' },
    newDlF: fieldsVm(DL_IDS, (s.newDl && s.newDl.errs) || {}, (k) => AT[k] || k),
    onNewDlName: (e) =>
      set({
        newDl: Object.assign({}, s.newDl || { phone: '' }, {
          name: e.target.value,
          errs: clearField(s.newDl && s.newDl.errs, 'name'),
        }),
      }),
    onNewDlPhone: (e) =>
      set({
        newDl: Object.assign({}, s.newDl || { name: '' }, {
          phone: e.target.value,
          errs: clearField(s.newDl && s.newDl.errs, 'phone'),
        }),
      }),
    onNewDlPhoneBlur: () => {
      const d = store.state.newDl || {};
      if ((d.phone || '').trim() && !okPhone(d.phone))
        store.setState({ newDl: Object.assign({}, d, { errs: Object.assign({}, d.errs, { phone: 'badPhone' }) }) });
    },
    aoPickDeliverer: (e) => {
      if (!aoO || !e.target.value) return;
      adminAssignDeliverer(aoO.id, Number(e.target.value))
        .then(putOrder)
        .catch((err) => store.flash(err.message, 'warn'));
    },
    aoAddDeliverer: () => {
      const d = s.newDl || {};
      const errs = {};
      if (!(d.name || '').trim()) errs.name = 'needName';
      if (!(d.phone || '').trim()) errs.phone = 'needPhone';
      else if (!okPhone(d.phone)) errs.phone = 'badPhone';
      if (Object.keys(errs).length) {
        set({ newDl: Object.assign({}, d, { errs }) });
        focusFirst(DL_IDS, errs, ['name', 'phone']);
        return;
      }

      createDeliverer(d.name.trim(), d.phone.trim())
        .then((saved) =>
          loadDeliverers().then((list) => {
            store.setState({ deliverers: list, newDl: { name: '', phone: '' } });
            if (aoO) return adminAssignDeliverer(aoO.id, saved.id).then(putOrder);
          })
        )
        .catch((err) => store.flash(err.message, 'warn'));
    },
    // Deliverer of the open order: connected to the bot or not, and a link to connect
    aoDlTg: (() => {
      if (!aoO || !aoO.api || !aoO.delivererId) return null;
      const d = (s.deliverers || []).find((x) => String(x.id) === String(aoO.delivererId));
      if (!d) return null;
      return {
        connected: !!d.telegram_connected,
        url: !d.telegram_connected && s.dlTgLink && s.dlTgLink.id === d.id ? s.dlTgLink.url : '',
      };
    })(),
    aoDlTgLink: () => {
      if (!aoO || !aoO.delivererId) return;
      const id = Number(aoO.delivererId);
      delivererTelegramLink(id)
        .then((res) => {
          store.setState({ dlTgLink: { id, url: res.url } });
          try {
            navigator.clipboard.writeText(res.url);
          } catch (e) {
            /* the link is shown on the page anyway */
          }
          store.flash(AT.tgCopied, 'ok');
        })
        .catch((err) => store.flash(err.message, 'warn'));
    },
    aoDlTgCheck: () => {
      const id = aoO && aoO.delivererId;
      loadDeliverers()
        .then((list) => {
          store.setState({ deliverers: list });
          const d = list.find((x) => String(x.id) === String(id));
          store.flash(d && d.telegram_connected ? AT.tgNow : AT.tgStill, d && d.telegram_connected ? 'ok' : 'warn');
        })
        .catch((err) => store.flash(err.message, 'warn'));
    },
    aoFailed: () => {
      if (!aoO) return;
      store.ask({
        title: CF.failedT,
        message: CF.failedM(aoO.id),
        danger: true,
        okLabel: CF.failedOk,
        onOk: () =>
          adminDeliveryFailed(aoO.id)
            .then((upd) => {
              putOrder(upd);
              if (upd.status === 'CANCELLED') reloadStock();
              store.flash(AT.failed + ' · ' + upd.id, 'warn');
            })
            .catch((err) => store.flash(err.message, 'warn')),
      });
    },
    formOpen: !!f && isAdmin,
    form: Object.assign(
      {
        imgUrl: '',
        images: [],
      },
      fv
    ),
    formErrText: fv.err ? A.err[fv.err] || fv.err : '',
    formF: fieldsVm(PF_IDS, fv.errs || {}, (k) => A.err[k] || k),
    onFNameBlur: () => {
      const cur = store.state.form;
      if (cur && !String(cur.name || '').trim())
        store.setState({ form: Object.assign({}, cur, { errs: Object.assign({}, cur.errs, { name: 'name' }) }) });
    },
    onFPriceBlur: () => {
      const cur = store.state.form;
      if (cur && String(cur.price || '').trim() && !(parseFloat(cur.price) > 0))
        store.setState({ form: Object.assign({}, cur, { errs: Object.assign({}, cur.errs, { price: 'price' }) }) });
    },
    formTitle: f && f.id ? A.editProduct : A.addProduct,
    formCta: f && f.id ? A.saveChanges : A.addProduct,
    formCats,
    formVariants,
    onFName: (e) =>
      updField('name', {
        name: e.target.value,
      }),
    onFPrice: (e) =>
      updField('price', {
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
    addBanner: () => {
      const fresh = { en: 'New promotion', km: '', active: false };
      // Live shop: the row is made in the database first (switched off until the admin is ready)
      if (store.apiOn) {
        saveBannerContent(fresh)
          .then((saved) => store.setState((st) => ({ banners: st.banners.concat([saved]) })))
          .catch((e) => store.flash(e.message, 'warn', '', 5000));
        return;
      }
      set({
        banners: s.banners.concat([Object.assign({ id: s.nextBanner }, fresh)]),
        nextBanner: s.nextBanner + 1,
      });
    },
    policyRows,
    reviewRows,
    noReviewRows: reviewRows.length === 0,
    rateRows,
    distRows,
    setBusy: !!s.setBusy,
    setF,
    freeThr: setShown('freeThr', s.freeThr),
    onFree: setNum(
      'freeThr',
      (t) => parseFloat(t),
      (v) => v >= 0 && v <= 100000,
      'freeThr',
      (v) => store.setState({ freeThr: v }),
      A.freeThr,
      s.freeThr,
      { s: 'free_shipping_min_usd' }
    ),
    khrRateStr: setShown('khrRate', s.khrRate),
    onKhr: setNum(
      'khrRate',
      (t) => parseInt(t, 10),
      (v) => v >= 1000 && v <= 10000,
      'khrRate',
      (v) => store.setState({ khrRate: v }),
      A.khrRate,
      s.khrRate,
      { s: 'usd_to_khr_rate' }
    ),
    payRows,
    timeoutStr: setShown('payTimeout', s.payTimeout),
    onTimeout: setNum(
      'payTimeout',
      (t) => parseInt(t, 10),
      (v) => v >= 1 && v <= 120,
      'payTimeout',
      (v) => store.setState({ payTimeout: v }),
      A.timeout,
      s.payTimeout,
      { s: 'pay_timeout_min' }
    ),
    setChanges: setChangeList().length,
    setDirty: setChangeList().length > 0,
    setBad: Object.keys(sErrs).length > 0,
    saveSettings,
    socRows,
    socBad,
    socDirty,
    socBusy: !!s.socBusy,
    saveSocial,
    repKpis,
    repStatus,
    repPay,
    repTop,
    repProv,
  };
}
