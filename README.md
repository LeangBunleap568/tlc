# The Little Closet

Online clothing shop for Phnom Penh: a React storefront with an admin panel, and an Express backend.

## Project structure

```
TLC/
├── Frontend/          React + Vite website (shop, account, admin)
│   ├── public/
│   ├── src/
│   │   ├── assets/        images, icons, sample video
│   │   ├── components/    UI by area: admin, auth, button, checkout, common, home, modals, profile
│   │   ├── context/       AppContext.jsx and slices/ (all app state)
│   │   ├── data/          products, users, reviews, translations (Khmer / English)
│   │   ├── hooks/         useApp and small hooks for one area each
│   │   ├── services/      helpers for orders, media, auth, Telegram, apiClient.js
│   │   ├── styles/        plain CSS: variables, global, navbar, hero, components, admin
│   │   ├── utils/         formatPrice, toStyle
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── Backend/           Express API
│   ├── src/
│   │   ├── config/        database, environment and third-party setup
│   │   ├── controllers/   handle requests and send responses
│   │   ├── middlewares/   run during a request (auth, errors, uploads)
│   │   ├── models/        database tables and queries
│   │   ├── routes/        API endpoints mapped to controllers
│   │   ├── services/      business logic
│   │   ├── utils/         small helper functions
│   │   ├── app.js         creates the Express app
│   │   └── server.js      starts the server
│   ├── .env
│   └── package.json
├── .gitignore         one ignore list for the whole project
├── .prettierrc        one code style for both apps
└── README.md
```

Each app keeps its own `package.json`, `node_modules` and `.env`, because they use different packages and settings.

## Run it

Frontend (http://localhost:5173):

```bash
cd Frontend
npm install
npm run dev
```

Backend:

```bash
cd Backend
npm install
npm run dev
```

## Demo accounts

| Role     | Email                         | Password |
| -------- | ----------------------------- | -------- |
| Customer | leang.bunleap@example.com     | demo1234 |
| Admin    | admin@thelittlecloset.example | admin123 |

## Notes

- The frontend still runs on its own: data lives in React state and `localStorage`. Uploaded videos are kept in the browser (IndexedDB).
- To connect the backend, copy `Frontend/.env.example` to `Frontend/.env`, set `VITE_API_BASE_URL`, and call `apiRequest()` from `Frontend/src/services/apiClient.js`.
- Product photos load from Unsplash, so the shop needs an internet connection to show them.
