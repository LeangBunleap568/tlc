export const DISTRICTS = [
  {
    id: 'Chamkar Mon',
    km: 'ចំការមន',
    lat: 11.5456,
    lng: 104.9322,
    al: ['chamkarmorn'],
  },
  {
    id: 'Doun Penh',
    km: 'ដូនពេញ',
    lat: 11.5718,
    lng: 104.9181,
    al: ['daunpenh'],
  },
  {
    id: 'Prampir Meakkakra',
    km: 'ប្រាំពីរមករា',
    lat: 11.56,
    lng: 104.91,
    al: ['7makara', 'sevenmakara', 'prampimakara'],
  },
  {
    id: 'Tuol Kouk',
    km: 'ទួលគោក',
    lat: 11.578,
    lng: 104.899,
    al: ['toulkork', 'tuolkork'],
  },
  {
    id: 'Dangkao',
    km: 'ដង្កោ',
    lat: 11.485,
    lng: 104.89,
    al: ['dongkor', 'dangkor'],
  },
  {
    id: 'Mean Chey',
    km: 'មានជ័យ',
    lat: 11.51,
    lng: 104.93,
    al: [],
  },
  {
    id: 'Russey Keo',
    km: 'ឬស្សីកែវ',
    lat: 11.62,
    lng: 104.91,
    al: ['russeikeo', 'ruesseikeo'],
  },
  {
    id: 'Sen Sok',
    km: 'សែនសុខ',
    lat: 11.6,
    lng: 104.88,
    al: [],
  },
  {
    id: 'Pou Senchey',
    km: 'ពោធិ៍សែនជ័យ',
    lat: 11.54,
    lng: 104.82,
    al: ['posenchey', 'pursenchey'],
  },
  {
    id: 'Chroy Changvar',
    km: 'ជ្រោយចង្វារ',
    lat: 11.6,
    lng: 104.94,
    al: ['chrouychangvar'],
  },
  {
    id: 'Prek Pnov',
    km: 'ព្រែកព្នៅ',
    lat: 11.65,
    lng: 104.85,
    al: ['prekphnov'],
  },
  {
    id: 'Chbar Ampov',
    km: 'ច្បារអំពៅ',
    lat: 11.53,
    lng: 104.97,
    al: [],
  },
  {
    id: 'Kamboul',
    km: 'កំបូល',
    lat: 11.48,
    lng: 104.79,
    al: ['kambol'],
  },
];

export const profile = {
  avatar: 'rose',
  name: 'Leang Bunleap',
  email: 'leang.bunleap@example.com',
  phone: '012 345 678',
  note: 'Please call on arrival.',
  loc: {
    lat: 11.5449,
    lng: 104.9261,
    src: 'saved',
  },
};

export const addresses = [
  {
    id: 1,
    label: 'Home',
    line: '12 Street 278, Boeng Keng Kang 1',
    district: 'Chamkar Mon',
    lat: 11.5449,
    lng: 104.9261,
    def: true,
  },
  {
    id: 2,
    label: 'Office',
    line: '45 Street 51, Phsar Kandal 1',
    district: 'Doun Penh',
    lat: 11.5683,
    lng: 104.922,
    def: false,
  },
];

// Demo list, used only when the backend is offline.
// With the backend on, the admin's Users page loads the real users from the database.
export const users = [
  {
    id: 4,
    name: 'Leang Bunleap',
    email: 'leangbunleap007@gmail.com',
    phone: '',
    role: 'customer',
    status: 'active',
    joined: 'Dec 2026',
    me: true,
  },
  {
    id: 3,
    name: 'Store Admin',
    email: 'admin@gmail.com',
    phone: '',
    role: 'admin',
    status: 'active',
    joined: 'Dec 2026',
  },
];
