# The Little Closet (React + Vite)

The Little Closet storefront and admin panel, moved from the single exported HTML file into a React project with plain CSS.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173. Use `npm run build` for a production build in `dist/`.

## Demo accounts

| Role     | Email                         | Password   |
| -------- | ----------------------------- | ---------- |
| Customer | leang.bunleap@example.com     | demo1234   |
| Admin    | admin@thelittlecloset.example | admin123   |

Forgot password sends a 6-digit demo OTP. It is shown in the dialog and also printed to the browser console.

## How the code is organised

| Folder            | What lives there                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `src/context`     | `AppContext.jsx` holds all app state (cart, orders, auth, admin, theme) and builds the values the UI reads |
| `src/hooks`       | `useApp` returns everything; the other hooks return just the slice one area needs (`useCart`, `useOtp`, `useTheme`...) |
| `src/components`  | UI split by area: `common`, `home`, `auth`, `profile`, `checkout`, `admin`                           |
| `src/data`        | Seed products, users, reviews and the Khmer / English translations                                  |
| `src/services`    | Helpers for orders, media, auth, Telegram and storage, plus `apiClient.js` for a future backend      |
| `src/styles`      | Plain CSS, loaded in this order: variables, global, navbar, hero, components, admin                 |
| `src/utils`       | `formatPrice.js` for USD / KHR formatting                                                            |

Some component files export more than one component. For example, `ProductCard.jsx` also exports the product detail modal and the review modal, and `AdminDashboard.jsx` also exports the order detail, Telegram dispatch and content editor dialogs.

## Data and storage

Everything runs in the browser. There is no backend yet.

- State lives in React. Theme, background template, site text, slides and style reels are saved to `localStorage`.
- Uploaded images and videos stay in this browser only, as data URLs or blob URLs. See `UPLOAD_NOTE` in `src/services/mediaService.js`.
- To connect a backend later, copy `.env.example` to `.env`, set `VITE_API_BASE_URL`, and call `apiRequest()` from `src/services/apiClient.js`.

## Images

`src/assets/images/hero-model.jpg` and the files in `src/assets/products/` are placeholders. The original hero photo was not saved inside the exported HTML file. Replace them with your real photos and keep the same file names.

Fonts load from Google Fonts, so the first load needs an internet connection.
