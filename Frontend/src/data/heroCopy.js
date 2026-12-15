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

export const HERO_COPY = {
  en: [
    { eyebrow: '', l1: 'WELCOME TO', l2: 'our closet', sub: 'So happy you stopped by The Little Closet.', btn: '' },
    {
      eyebrow: 'New this week',
      l1: 'SOFT',
      l2: 'layers',
      sub: 'Light, easy pieces made to layer from morning to night.',
      btn: 'Shop New In',
    },
    {
      eyebrow: 'Everyday ease',
      l1: 'DRESSED IN',
      l2: 'you',
      sub: 'Pick the pieces that make you smile every day.',
      btn: 'Shop Everyday',
    },
    {
      eyebrow: 'Quiet outerwear',
      l1: 'FIND YOUR',
      l2: 'style',
      sub: 'Timeless jackets and coats, picked fresh for you every week.',
      btn: 'Shop Outerwear',
    },
    {
      eyebrow: 'The weekend edit',
      l1: 'MADE FOR',
      l2: 'weekends',
      sub: 'Relaxed looks for slow mornings, coffee dates and city walks.',
      btn: 'Shop the Edit',
    },
  ],
  km: [
    { eyebrow: '', l1: 'សូមស្វាគមន៍', l2: 'មកកាន់ហាង', sub: 'រីករាយណាស់ដែលបានជួបអ្នកនៅ The Little Closet', btn: '' },
    {
      eyebrow: 'ថ្មីប្រចាំសប្តាហ៍',
      l1: 'ស្រទាប់',
      l2: 'ទន់ភ្លន់',
      sub: 'សម្លៀកបំពាក់ស្រាលៗ ងាយស្រួលពាក់ជាស្រទាប់ ពីព្រឹកដល់ល្ងាច',
      btn: 'ទិញម៉ូដថ្មី',
    },
    {
      eyebrow: 'ស្រស់ស្រាយរាល់ថ្ងៃ',
      l1: 'ស្អាតតាម',
      l2: 'បែបអ្នក',
      sub: 'ជ្រើសរើសឈុតដែលធ្វើឱ្យអ្នកញញឹមរាល់ថ្ងៃ',
      btn: 'ទិញឈុតប្រចាំថ្ងៃ',
    },
    {
      eyebrow: 'អាវក្រៅស្ងប់ស្ងាត់',
      l1: 'រកឃើញស្ទីល',
      l2: 'របស់អ្នក',
      sub: 'អាវក្រៅ និងអាវធំបែបបុរាណ ជ្រើសរើសថ្មីៗសម្រាប់អ្នករៀងរាល់សប្តាហ៍',
      btn: 'ទិញអាវក្រៅ',
    },
    {
      eyebrow: 'ជម្រើសចុងសប្តាហ៍',
      l1: 'សម្រាប់',
      l2: 'ចុងសប្តាហ៍',
      sub: 'ស្ទីលសាមញ្ញ សម្រាប់ព្រឹកសម្រាក ការណាត់ផឹកកាហ្វេ និងដើរលេងក្នុងក្រុង',
      btn: 'ទិញជម្រើសនេះ',
    },
  ],
};
