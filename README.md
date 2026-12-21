# The Little Closet

Online clothing shop for Phnom Penh: a React storefront with an admin panel, an Express API and a PostgreSQL database.

In production a single Node server does everything: it serves the built website and the API (`/api`) from one address.

## Project structure

```
TLC/
├── Frontend/          React + Vite website (shop, account, admin)
│   ├── src/
│   │   ├── components/    UI by area: admin, auth, button, checkout, common, home, modals, profile
│   │   ├── context/       AppContext.jsx, router.js and slices/ (all app state)
│   │   ├── data/          translations (Khmer / English), hero text, demo data for development
│   │   ├── services/      apiClient.js, shopApi.js (calls to the backend)
│   │   └── styles/        plain CSS
│   └── vite.config.js     dev server on :5173, sends /api to the backend on :5000
├── Backend/           Express API
│   ├── database/tlc01_schema.sql   all tables (used by npm run db:setup)
│   ├── src/               config, controllers, middlewares, models, routes, services, utils
│   ├── uploads/           product photos and reel videos (not in git)
│   └── dev/               tests and helper scripts (not needed to run the app)
├── package.json       root scripts: build, start, db:setup
└── README.md
```

## Run it on your computer (development)

Needs Node 20+ and PostgreSQL.

```bash
cd Backend
# create .env with the database password, JWT_SECRET, ...
npm install
npm run db:setup          # creates the database and tables (once)
npm run dev               # API on http://localhost:5000
```

In a second terminal:

```bash
cd Frontend
npm install
npm run dev               # shop on http://localhost:5173
```

The admin panel is at http://localhost:5173/admin. While developing, a "Preview as Guest / Customer / Admin" bar is shown at the top; it is left out of the production build.

## Put it in production

### 1. Settings (`Backend/.env` or the host's environment variables)

| Setting | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | the port your host gives you (often set for you) |
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` | your production PostgreSQL |
| `JWT_SECRET` | a random text of 32+ characters (the server refuses to start with a shorter one) |
| `ADMIN_EMAIL` `ADMIN_PASSWORD` | first admin account; required in production |
| `CLIENT_URL` | the shop's address, for example `https://thelittlecloset.com` |
| `MAIL_USER` `MAIL_PASS` | Gmail address + App Password, so customers get verification and reset codes |
| `TELEGRAM_BOT_TOKEN` `TELEGRAM_ADMIN_CHAT_ID` | order notifications (optional) |
| `UPLOAD_DIR` | a folder on a disk that is kept between deploys (see below) |
| `TRUST_PROXY` | `1` when the host puts a proxy in front (Render, Railway, Nginx...) |

Never commit `.env`: it is in `.gitignore`.

### 2. Build and start

From the project root:

```bash
npm run build      # builds Frontend/dist and installs the backend without dev tools
npm run db:setup   # first deploy only: creates the tables
npm start          # one server: website + API
```

On hosts like Render or Railway use `npm run build` as the build command and `npm start` as the start command.

### 3. Photos and videos

Uploaded photos and reel videos are saved as files in `UPLOAD_DIR` (default `Backend/uploads`), and the database only stores their links.

- Use a persistent disk and set `UPLOAD_DIR` to it. On hosts with a temporary disk, files are lost on every redeploy or restart.
- Copy your current `Backend/uploads` folder to the server, so the products you already added keep their photos.
- Back up this folder together with the database.

### 4. Before going live, check

- [ ] Sign in at `/admin` with the production admin account (use a strong `ADMIN_PASSWORD`).
- [ ] Settings → Social media links: add the shop's real pages (icons stay hidden until a link is set).
- [ ] Settings in the database (`settings` table): `telegram_url`, `messenger_url`, `phone` for the "Ask the seller" buttons.
- [ ] Delivery fees per district, free-shipping amount and KHR rate: set them in the database (`districts` and `settings` tables). The Admin → Settings page does not save these to the database yet.
- [ ] Payment: decide how payments are confirmed (see Notes).
- [ ] Place one test order from a phone, start to finish.

## Notes

- **Payments:** checkout offers cash on delivery and KHQR (Bakong: `BAKONG_MODE` mock / sit / live; mock is for development only and is refused with `NODE_ENV=production`). ABA PayWay is hidden until a real integration works. Delivery is Phnom Penh only.
- **Prices per size:** each size/colour can have its own price and sale price in the database. The shop shows "From $X" when they differ, and the admin form keeps each size's own price unless the product price is changed.
- **Demo data** (sample products, orders, reels) is only used while developing or when `VITE_API_BASE_URL` is empty. The production build always shows the real shop from the database.
