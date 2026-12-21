import { DISTRICTS } from '../data/users';

export const STAGES = ['PENDING_PAYMENT', 'PACKING', 'SHIPPED', 'DELIVERED'];

export const ALL_STATUSES = [
  'PENDING_PAYMENT',
  'PACKING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'REFUNDED',
];

export const NEXT_STATUS = {
  PACKING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
  RETURN_REQUESTED: 'REFUNDED',
};

export const NEXT_ACTION_TEXT = {
  PACKING: 'Start delivery',
  SHIPPED: 'Mark completed',
  RETURN_REQUESTED: 'Refund',
};

export const TODAY = 'Dec 8, 2026';

export function seedOrders(products) {
  const fee = {
    'Phnom Penh': 1.5,
  };

  const sk = (pid, z, c) =>
    'TLC-' + products.find((p) => p.id === pid).code + '-' + z + '-' + c.slice(0, 3).toUpperCase();
  const mk = (id, mine, customer, phone, spec, district, pay, paid, status, tracking, reserved) => {
    const lines = spec.map((x) => {
      const p = products.find((q) => q.id === x[0]);
      return {
        sku: sk(x[0], x[1], x[2]),
        pid: x[0],
        size: x[1],
        color: x[2],
        qty: x[3],
        price: p.price,
      };
    });

    const subtotal = lines.reduce((a, l) => a + l.qty * l.price, 0);
    const ship = subtotal >= 50 ? 0 : fee['Phnom Penh'];
    const dd = DISTRICTS.find((x) => x.id === district) || DISTRICTS[0],
      n0 = parseInt(id.slice(1), 10),
      la = dd.lat + ((n0 % 7) - 3) * 0.0011,
      ln = dd.lng + ((n0 % 5) - 2) * 0.0013,
      pin = la.toFixed(5) + ', ' + ln.toFixed(5),
      mapUrl = 'https://www.google.com/maps?q=' + la.toFixed(5) + ',' + ln.toFixed(5);
    const MAIN = STAGES.slice(1);
    const path =
      status === 'CANCELLED'
        ? ['PENDING_PAYMENT', 'CANCELLED']
        : status === 'RETURN_REQUESTED'
          ? MAIN.concat([status])
          : status === 'REFUNDED'
            ? MAIN.concat(['RETURN_REQUESTED', status])
            : status === 'PENDING_PAYMENT'
              ? [status]
              : MAIN.slice(0, MAIN.indexOf(status) + 1);
    return {
      id,
      mine,
      customer,
      phone,
      date: 'Dec ' + Math.max(1, 8 - (1052 - parseInt(id.slice(1), 10))) + ', 2026',
      lines,
      province: 'Phnom Penh',
      district,
      fulfil: 'delivery',
      note: '',
      pin: pin,
      mapUrl: mapUrl,
      locSrc: 'saved',
      address:
        'No. ' + (10 + (parseInt(id.slice(2), 10) % 60)) + ', Street ' + (100 + parseInt(id.slice(2), 10)),
      pay,
      paid,
      status,
      tracking,
      reservedUntil: reserved,
      ship,
      subtotal,
      total: subtotal + ship,
      history: path.map((st, i) => {
        const d0 = Math.max(1, 8 - (1052 - parseInt(id.slice(1), 10)));
        return {
          st,
          at: 'Dec ' + Math.min(8, d0 + i) + ', 2026',
        };
      }),
    };
  };

  const t0 = Date.now();
  return [
    mk(
      '#1050',
      false,
      'Maya Chen',
      '097 333 444',
      [
        [4, 'S', 'Oat', 1],
        [1, 'M', 'Ivory', 1],
      ],
      'Tuol Kouk',
      'khqr',
      true,
      'PACKING',
      '',
      null
    ),
    mk(
      '#1049',
      false,
      'Priya Nair',
      '096 555 666',
      [[7, 'L', 'Sky', 1]],
      'Russey Keo',
      'khqr',
      true,
      'PACKING',
      '',
      null
    ),
    mk(
      '#1048',
      true,
      'Leang Bunleap',
      '012 345 678',
      [
        [5, 'M', 'Sage', 1],
        [2, 'S', 'Ivory', 1],
      ],
      'Chamkar Mon',
      'khqr',
      true,
      'SHIPPED',
      'CE123456789KH',
      null
    ),
    mk(
      '#1047',
      false,
      'Hannah Lee',
      '095 777 888',
      [[8, 'S', 'Sky', 1]],
      'Mean Chey',
      'khqr',
      true,
      'DELIVERED',
      'CE555000111KH',
      null
    ),
    mk(
      '#1046',
      true,
      'Leang Bunleap',
      '012 345 678',
      [[1, 'S', 'Blush', 1]],
      'Chamkar Mon',
      'khqr',
      true,
      'DELIVERED',
      'CE998877665KH',
      null
    ),
    mk(
      '#1045',
      false,
      'Chloe Bennett',
      '093 222 999',
      [
        [3, 'M', 'Oat', 1],
        [6, 'S', 'Blush', 1],
      ],
      'Doun Penh',
      'khqr',
      true,
      'RETURN_REQUESTED',
      'CE222333444KH',
      null
    ),
    mk(
      '#1044',
      false,
      'Emma Walker',
      '092 123 987',
      [[5, 'L', 'Ivory', 1]],
      'Dangkao',
      'khqr',
      false,
      'CANCELLED',
      '',
      null
    ),
    mk(
      '#1043',
      false,
      'Isla Turner',
      '091 765 432',
      [[4, 'M', 'Charcoal', 1]],
      'Prampir Meakkakra',
      'khqr',
      true,
      'REFUNDED',
      'CE111222333KH',
      null
    ),
  ];
}

export function findVar(sku, products) {
  const list = products;
  for (let i = 0; i < list.length; i++) {
    const v = list[i].variants.find((x) => x.sku === sku);
    if (v)
      return {
        p: list[i],
        v,
      };
  }

  return null;
}

export function stockOf(p) {
  return p.variants.reduce((a, v) => a + v.stock, 0);
}

export function restock(products, lines) {
  return products.map((p) => {
    const hit = lines.filter((l) => l.pid === p.id);
    if (!hit.length) return p;
    return Object.assign({}, p, {
      variants: p.variants.map((v) => {
        const q = hit.filter((l) => l.sku === v.sku).reduce((a, l) => a + l.qty, 0);
        return q
          ? Object.assign({}, v, {
              stock: v.stock + q,
            })
          : v;
      }),
    });
  });
}

export function stamp() {
  const d = new Date();
  return (
    d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }) +
    ' · ' +
    d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    })
  );
}

export function setStatus(orders, oid, status, extra) {
  return orders.map((o) =>
    o.id === oid
      ? Object.assign({}, o, extra || {}, {
          status,
          history: o.history.concat([
            {
              st: status,
              at: stamp(),
            },
          ]),
        })
      : o
  );
}

export function qrPath(seedStr) {
  let h = 7;
  for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) % 2147483647;

  const rnd = () => {
    h = (h * 48271) % 2147483647;
    return h / 2147483647;
  };

  const N = 29,
    out = [];
  const finder = (x, y) => x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let on;
      if (x < 8 && y < 8) on = x < 7 && y < 7 && finder(x, y);
      else if (x >= N - 8 && y < 8) on = x - (N - 7) >= 0 && y < 7 && finder(x - (N - 7), y);
      else if (x < 8 && y >= N - 8) on = x < 7 && y - (N - 7) >= 0 && finder(x, y - (N - 7));
      else on = rnd() > 0.52;
      if (on) out.push('M' + x + ' ' + y + 'h1v1h-1z');
    }
  return out.join('');
}
