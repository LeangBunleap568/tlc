# The Little Closet

Online clothing shop for Phnom Penh and Kandal province: a React storefront with an admin panel, an Express API and a PostgreSQL database.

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
| `DATABASE_URL` | one connection string instead of the five settings above. Managed hosts (Render, Railway, Neon, Supabase) give you this. When it is set, the five `DB_*` settings are ignored. A database name with spaces must be percent-encoded: `.../The%20Little%20Closet` |
| `DB_SSL` | leave empty. `DATABASE_URL` connects with SSL by default, because managed hosts refuse a plain connection. Set `disable` only for an internal address that does not want SSL (Render's internal URL) |
| `DB_CA_CERT` | optional: the host's CA certificate, to verify it properly instead of only encrypting |
| `JWT_SECRET` | a random text of 32+ characters (the server refuses to start with a shorter one) |
| `ADMIN_EMAIL` `ADMIN_PASSWORD` | first admin account; required in production |
| `CLIENT_URL` | the shop's address, for example `https://thelittlecloset.com` |
| `MAIL_USER` `MAIL_PASS` | Gmail address + App Password, so customers get verification and reset codes |
| `TELEGRAM_BOT_TOKEN` `TELEGRAM_ADMIN_CHAT_ID` | order notifications (optional) |
| `UPLOAD_DIR` | a folder on a disk that is kept between deploys (see below) |
| `TRUST_PROXY` | `1` when the host puts a proxy in front (Render, Railway, Nginx...) |

Never commit `.env`: it is in `.gitignore`.

### 2. Move the database to the host

Back up the live database first, then restore that backup into the host's empty database.
Take the backup with the **custom** format (`-F c`), which `pg_restore` needs:

```bash
pg_dump -h localhost -p 5432 -U postgres -d "The Little Closet" -F c -f tlc.dump
pg_restore --list tlc.dump | head        # proves the file is readable before you trust it
```

Restore it into the host (the connection string is the host's, so it needs no `-h/-U/-d` of its own):

```bash
pg_restore --no-owner --no-privileges --single-transaction -v \
           -d "postgresql://USER:PASSWORD@HOST:5432/DBNAME" tlc.dump
```

**PostgreSQL 14 → 16 (or 17).** A dump restores into a *newer* server, never an older one, so
14 → 16 is fine and needs no conversion. Two things to know:

- Use a `pg_restore` **at least as new as the server you restore into**. A 14 client usually
  works against a 16 server, but the supported direction is new client → old server, so install the
  16 client (or run the restore from the host's own shell) if it complains.
- `pg_dump` must be at least as new as the server you dump *from*. Dumping 14 with the 14 tools
  is correct; never dump a 16 database with the 14 tools.

What the flags are for:

| Flag | Why |
| --- | --- |
| `--no-owner` | the dump says every table is owned by your local `postgres` role, which does not exist on the host. Without this the restore fails on every object |
| `--no-privileges` | drops `GRANT`s that point at local roles, for the same reason |
| `--single-transaction` | all or nothing: a failure part-way leaves the database empty instead of half-filled |
| `-v` | prints each object as it is restored, so a failure says which one |
| `--clean --if-exists` | **only** when restoring over a database that already has tables. Leave both out for a fresh one; they do not mix with `--single-transaction` on an empty database |

Do **not** pass `--create`: the backup above holds no `CREATE DATABASE`, which is what lets it
restore into the host's own database name (the local name has spaces, the host's will not).

This shop uses no PostgreSQL extensions, so there is nothing to install first
(`gen_random_uuid()` is built in from PostgreSQL 13).

Afterwards, check the restore and let the server finish the job:

```bash
psql "postgresql://..." -c "SELECT count(*) FROM products;" -c "SELECT count(*) FROM orders;"
```

Then start the server once. It runs the newer schema pieces itself (`applySchemaUpdates`), which
only use `IF NOT EXISTS`, so a restored database gains any missing column or index on its own.
`npm run db:setup` is for a brand-new empty database only — never run it over a restore.

### 3. Build and start

From the project root:

```bash
npm run build      # builds Frontend/dist and installs the backend without dev tools
npm run db:setup   # first deploy only: creates the tables
npm start          # one server: website + API
```

On hosts like Render or Railway use `npm run build` as the build command and `npm start` as the start command.

### 4. Photos and videos

Uploaded photos and reel videos are saved as files in `UPLOAD_DIR` (default `Backend/uploads`), and the database only stores their links.

- Use a persistent disk and set `UPLOAD_DIR` to it. On hosts with a temporary disk, files are lost on every redeploy or restart.
- Copy your current `Backend/uploads` folder to the server, so the products you already added keep their photos.
- Back up this folder together with the database.

### 5. Before going live, check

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
