import heroModel from '../assets/images/hero-model.jpg';
import promoSample from '../assets/videos/promo-sample.mp4';

export const HERO_IMG = heroModel;

export const PROMO_VIDEO = promoSample;

export const HERO_HI = {
  en: ['Good morning', 'Good afternoon', 'Good evening'],
  km: ['អរុណសួស្តី', 'ទិវាសួស្តី', 'សាយណ្ហសួស្តី'],
};

export const HERO_BACK = {
  en: ['WELCOME', 'back', (n) => 'So good to see you again, ' + n + '.'],
  km: ['សូមស្វាគមន៍', 'ការត្រឡប់មកវិញ', (n) => 'រីករាយណាស់ដែលបានជួប ' + n + ' ម្តងទៀត'],
};

// One entry per hero slide (same order as the slides in AppContext).
// Slide 1 is the greeting; slides 2-5 each describe the product in their photo.
export const HERO_COPY = {
  en: [
    {
      eyebrow: '',
      l1: 'WELCOME TO',
      l2: 'our closet',
      sub: 'Soft knits, glossy satin and sweet polka dots. New pieces just landed.',
      btn: '',
    },
    {
      eyebrow: 'New this week',
      l1: 'SOFT',
      l2: 'knits',
      sub: 'A fitted mint rib-knit with an off-shoulder crossover neckline. Fresh, easy and cool.',
      btn: 'Shop Tops',
    },
    {
      eyebrow: 'Date-night ready',
      l1: 'DOTTED IN',
      l2: 'satin',
      sub: 'A glossy polka-dot halter mini dress with a high neck and a soft A-line skirt.',
      btn: 'Shop Dresses',
    },
    {
      eyebrow: 'The little black top',
      l1: 'LACE &',
      l2: 'structure',
      sub: 'A corset-style cami with scalloped lace trim. Dress it up or keep it casual.',
      btn: 'Shop Tops',
    },
    {
      eyebrow: 'Sweet & soft',
      l1: 'PRETTY IN',
      l2: 'pink',
      sub: 'Puff sleeves, a ribbon tie and a ruffled hem for soft, romantic weekend looks.',
      btn: 'Shop New In',
    },
  ],
  km: [
    {
      eyebrow: '',
      l1: 'សូមស្វាគមន៍',
      l2: 'មកកាន់ហាង',
      sub: 'អាវត្បាញទន់ សាទីនរលោង និងលំនាំចំណុចគួរឲ្យស្រឡាញ់ ទើបមកដល់ថ្មីៗ',
      btn: '',
    },
    {
      eyebrow: 'ថ្មីប្រចាំសប្តាហ៍',
      l1: 'អាវត្បាញ',
      l2: 'ទន់ភ្លន់',
      sub: 'អាវត្បាញឆ្នូតពណ៌បៃតងមីន បើកស្មា កឆ្លាក់ខ្វែង ពាក់ស្រួល ស្រស់ថ្លា',
      btn: 'ទិញអាវ',
    },
    {
      eyebrow: 'ត្រៀមសម្រាប់ពេលល្ងាច',
      l1: 'សាទីន',
      l2: 'ចំណុចខ្មៅ',
      sub: 'រ៉ូបខ្លីសាទីនរលោង លំនាំចំណុចខ្មៅ កខ្ពស់ សំពត់រាង A ទន់ភ្លន់',
      btn: 'ទិញរ៉ូប',
    },
    {
      eyebrow: 'អាវខ្មៅដ៏សាមញ្ញ',
      l1: 'ឡាស និង',
      l2: 'រាងស្អាត',
      sub: 'អាវខ្សែស្មារាងខូសេត គែមដាំឡាស ពាក់ចេញក្រៅ ឬពាក់ធម្មតាក៏ស្អាត',
      btn: 'ទិញអាវ',
    },
    {
      eyebrow: 'ផ្អែមល្ហែម ទន់ភ្លន់',
      l1: 'ស្រស់ស្អាតក្នុង',
      l2: 'ពណ៌ផ្កាឈូក',
      sub: 'ដៃប៉ោង ខ្សែបូចង និងចុងអាវរបាំង សម្រាប់ស្ទីលចុងសប្តាហ៍ទន់ភ្លន់',
      btn: 'ទិញម៉ូដថ្មី',
    },
  ],
};
