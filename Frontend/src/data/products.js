import dressPhoto from '../assets/products/dress-01.jpg';
import shirtPhoto from '../assets/products/shirt-01.jpg';
import jacketPhoto from '../assets/products/jacket-01.jpg';

export const PRODUCT_PHOTOS = {
  dress: dressPhoto,
  shirt: shirtPhoto,
  jacket: jacketPhoto,
};

const unsplashPhoto = (id) =>
  'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=800&h=1000&q=80';
export const PRODUCT_IMAGES = {
  1: ['1704775983658-2773a9c0cce2', '1704775991545-fc0507822fea'],
  2: ['1610142991820-e02266a4a9f0', '1581655353564-df123a1eb820'],
  3: ['1579206464424-7e43a81cadc1', '1778661327316-a056b0e4df62'],
  4: ['1789110519554-bdca2e4549e5', '1785354985994-ca7f1e3f316b'],
  5: ['1789110853687-71692f0e86be', '1789110520148-bb52ba37759b'],
  6: ['1789110853398-539d78dd63bc', '1762342676887-bf683bb21695'],
  7: ['1791745342051-04dd56373a7e', '1791745342350-46849f5d3f17'],
  8: ['1789111161084-62ead1367853', '1743356914615-66062f1850e6'],
};

export const COLORS = {
  Blush: '#F2C6D4',
  Ivory: '#F3ECE2',
  Sage: '#BCCBB5',
  Charcoal: '#4A4244',
  Sky: '#BCD3E4',
  Oat: '#D9C9B2',
  Mint: '#BFE3DC',
  Black: '#1F1B1C',
  White: '#FAFAF8',
  Brown: '#6B4A3A',
  Navy: '#1F2A44',
  Denim: '#5B86B8',
};

export const COLOR_NAMES = ['Blush', 'Ivory', 'Sage', 'Charcoal', 'Sky', 'Oat', 'Mint', 'Black', 'White', 'Brown', 'Navy', 'Denim'];

export const SIZES = ['S', 'M', 'L', 'XL'];

export const REELS = [
  {
    id: 1,
    pid: 1,
    name: 'Sophea K.',
    dur: 14,
    bg: 'bg1',
    w: 120,
    l: -10,
    t: 26.8,
    f: -1,
    en: 'Tied the bow loose for work, knotted it for dinner. Fits true to size.',
    km: 'ខ្ញុំចងបូរលុងៗពេលទៅធ្វើការ ហើយចងតឹងពេលញ៉ាំអាហារពេលល្ងាច។ ទំហំត្រូវតាមទំហំធម្មតា។',
  },
  {
    id: 2,
    pid: 4,
    name: 'Dara M.',
    dur: 21,
    bg: 'bg3',
    w: 170,
    l: -63.9,
    t: 18.6,
    f: 1,
    en: 'A long, drapey leg that works with sneakers or heels. I sized down at the waist.',
    km: 'ជើងខោវែង ធ្លាក់ស្អាត ដាក់ជាមួយស្បែកជើងកីឡា ឬស្បែកជើងកែងខ្ពស់ក៏បាន។ ខ្ញុំជ្រើសទំហំតូចជាងមួយនៅចង្កេះ។',
  },
  {
    id: 3,
    pid: 6,
    name: 'Chantha L.',
    dur: 12,
    bg: 'bg2',
    w: 200,
    l: -70,
    t: -74,
    f: -1,
    en: 'The pleats hold their shape all day and it really swings when you walk.',
    km: 'ផ្លុំរក្សារាងពេញមួយថ្ងៃ ហើយរំញ័រស្អាតពេលដើរ។',
  },
  {
    id: 4,
    pid: 3,
    name: 'Mealea T.',
    dur: 17,
    bg: 'bg4',
    w: 100,
    l: 0,
    t: 51.8,
    f: 1,
    en: 'Cropped cardigan over a slip skirt. Soft, cosy and never itchy.',
    km: 'អាវកាឌីហ្គែនខ្លីពាក់លើសំពត់ទន់ ទន់ភ្លន់ ស្រួល ហើយមិនរមាស់ទេ។',
  },
  {
    id: 5,
    pid: 5,
    name: 'Bopha S.',
    dur: 19,
    bg: 'bg5',
    w: 150,
    l: -2,
    t: 16,
    f: -1,
    en: 'Breathable on hot afternoons in Phnom Penh. Wrinkles a little, looks lovely anyway.',
    km: 'ដកដង្ហើមបានល្អសម្រាប់រសៀលក្តៅក្នុងភ្នំពេញ។ ជ្រួញបន្តិច ប៉ុន្តែនៅតែស្អាត។',
  },
  {
    id: 6,
    pid: 7,
    name: 'Vanna R.',
    dur: 15,
    bg: 'bg1',
    w: 140,
    l: -30,
    t: 25,
    f: 1,
    en: 'Liquid drape and a true midi length. Dressed down with a tee for the weekend.',
    km: 'ក្រណាត់ធ្លាក់ទន់ និងប្រវែងមីឌីពិតប្រាកដ។ ដាក់ជាមួយអាវយឺតសម្រាប់ចុងសប្តាហ៍។',
  },
];

export const SHAPES = {
  tops: {
    p: 'M70 36 L100 48 L130 36 L170 64 L152 98 L136 86 L136 200 L64 200 L64 86 L48 98 L30 64 Z',
    d: 'M84 38 Q100 58 116 38 M64 190 L136 190',
  },
  pants: {
    p: 'M66 40 L134 40 L142 100 L160 210 L106 210 L100 118 L94 210 L40 210 L58 100 Z',
    d: 'M66 54 L134 54 M100 54 L100 118',
  },
  skirts: {
    p: 'M70 40 L130 40 L136 64 L166 210 Q100 226 34 210 L64 64 Z',
    d: 'M70 52 L130 52 M92 60 L84 214 M108 60 L116 214',
  },
  all: {
    p: 'M100 58 C100 44 120 44 120 58 C120 68 100 68 100 80 L178 136 L22 136 L100 80',
    d: '',
  },
};

export const SIZE_GUIDE = {
  tops: {
    h: ['bust', 'length', 'sleeve'],
    rows: {
      S: [86, 58, 20],
      M: [90, 60, 21],
      L: [94, 62, 22],
      XL: [98, 64, 23],
    },
  },
  pants: {
    h: ['waist', 'hip', 'inseam'],
    rows: {
      S: [66, 92, 76],
      M: [70, 96, 77],
      L: [74, 100, 78],
      XL: [78, 104, 79],
    },
  },
  skirts: {
    h: ['waist', 'hip', 'length'],
    rows: {
      S: [64, 90, 62],
      M: [68, 94, 63],
      L: [72, 98, 64],
      XL: [76, 102, 65],
    },
  },
};

export const categories = [
  {
    id: 'tops',
    en: 'Shirts / Tops',
    km: 'អាវ',
    order: 1,
    active: true,
    img: 'Blush',
  },
  {
    id: 'pants',
    en: 'Pants',
    km: 'ខោ',
    order: 2,
    active: true,
    img: 'Sky',
  },
  {
    id: 'skirts',
    en: 'Skirts',
    km: 'សំពត់',
    order: 3,
    active: true,
    img: 'Sage',
  },
];

export function buildProducts() {
  const V = (code, sizes, colors, base) => {
    const out = [];
    let i = 0;
    colors.forEach((c) =>
      sizes.forEach((z) => {
        out.push({
          sku: 'TLC-' + code + '-' + z + '-' + c.slice(0, 3).toUpperCase(),
          size: z,
          color: c,
          stock: Math.max(0, base - ((i * 2) % 5)),
        });

        i++;
      })
    );

    return out;
  };

  const P = (id, code, name, cat, price, sizes, colors, base, desc) => ({
    id,
    code,
    name,
    cat,
    price,
    desc,
    images: (PRODUCT_IMAGES[id] || []).map(unsplashPhoto),
    variants: V(code, sizes, colors, base),
  });

  return [
    P(
      1,
      'BLS',
      'Satin Bow Blouse',
      'tops',
      52,
      ['S', 'M', 'L', 'XL'],
      ['Ivory', 'Blush'],
      9,
      'Fluid satin with a tie neckline you can wear loose or knotted into a bow.'
    ),
    P(
      2,
      'TEE',
      'Soft Cotton Tee',
      'tops',
      28,
      ['S', 'M', 'L', 'XL'],
      ['Ivory', 'Blush', 'Sky'],
      10,
      'An everyday tee in brushed organic cotton with a relaxed, slightly boxy fit.'
    ),
    P(
      3,
      'CAR',
      'Ribbed Knit Cardigan',
      'tops',
      64,
      ['S', 'M', 'L'],
      ['Oat', 'Blush', 'Charcoal'],
      5,
      'A cosy cropped cardigan in soft ribbed cotton, finished with pearl-effect buttons.'
    ),
    P(
      4,
      'WLT',
      'Relaxed Wide-Leg Trousers',
      'pants',
      72,
      ['S', 'M', 'L'],
      ['Oat', 'Charcoal'],
      4,
      'Easy, drapey trousers with a high rise and a long, graceful leg.'
    ),
    P(
      5,
      'LNP',
      'Tailored Linen Pants',
      'pants',
      68,
      ['S', 'M', 'L', 'XL'],
      ['Sage', 'Ivory'],
      6,
      'Straight-leg linen pants with a clean front and a comfortable, breathable feel.'
    ),
    P(
      6,
      'PLS',
      'High-Rise Pleated Skirt',
      'skirts',
      58,
      ['S', 'M', 'L'],
      ['Charcoal', 'Blush'],
      5,
      'Knife pleats, a high waist and a swingy midi length that moves with you.'
    ),
    P(
      7,
      'SLK',
      'Satin Slip Midi Skirt',
      'skirts',
      62,
      ['S', 'M', 'L', 'XL'],
      ['Sky', 'Ivory'],
      7,
      'A bias-cut satin midi with an elastic waist and a soft, liquid drape.'
    ),
    P(
      8,
      'DNM',
      'Denim A-Line Skirt',
      'skirts',
      46,
      ['S', 'M', 'L', 'XL'],
      ['Sky', 'Oat'],
      8,
      'A classic A-line in washed denim with a button front and pockets.'
    ),
  ];
}
