# Decisions log

Choices made while working without a written spec. The brief named
`docs/project-context.md`, `docs/business-logic.md` and `docs/plan.md`, but no
`docs/` folder existed in the repository, so the business rules below were read
out of `Backend/database/tlc01_schema.sql`, the Express controllers and the
frontend slices instead. These files are written at the end of the work.

## D1 — Missing spec documents (all PARTs)

`docs/business-logic.md` did not exist. Rules used instead, taken from code:

- Delivery is Phnom Penh only, 14 khans, each with its own `delivery_fee_usd`
  (`districts` table, `tlc01_schema.sql`).
- An address always needs a map pin: `addresses.latitude/longitude` are
  `NOT NULL`.
- Order flow: `PLACED → CONFIRMED → PACKING → SHIPPED → DELIVERED`, with
  `CANCELLED` reachable from the early steps (`API_NEXT` in `adminVals.js`,
  `orderService.js`).
- A second failed delivery attempt cancels the order
  (`delivery_attempts BETWEEN 0 AND 2`).
- Payments are out of scope for this work, as instructed.

## D2 — Field errors keep the existing slice/component split (PART 1)

The codebase keeps every decision in `context/slices/*` and leaves components
reading a prepared view model off `useApp()`. Field errors follow the same
shape: a slice holds `errs` (`{ field: 'translationKey' }`) and exposes a
per-field view model built by `fieldVm()`; `FieldError` only renders what it is
given. No validation logic was added to components.

## D3 — Error message source (PART 1)

Messages reuse the keys already in `data/translations.js` (`errEmail`, `errPw6`,
`epPhone`, …) so both languages stay in one place. New keys were added to the
same `ui`/`a.x` blocks rather than to a new file.

## D4 — Approved business rules (P1, 2026-12-21)

Approved by the owner. The full rulebook is `docs/business-logic.md` in the
project; these are the parts the P1 code follows.

- **Phnom Penh only** (changed by D6: Kandal province was added). No province delivery or province fee. The backend checks
  the district and the map pin; the checkout (demo mode too), the admin
  settings page and all texts (EN + KM) no longer offer or promise delivery to
  other provinces. `settings.province_fee_usd` stays in the database untouched
  (no schema change) but is no longer read or saved.
- **KHQR and COD only.** ABA PayWay is hidden: not offered at checkout (demo
  mode too), no admin switch, `pay_methods` refuses `aba`, an old `aba` value in
  the database is ignored, and an ABA order is refused (400).
- **No address change after a verified KHQR payment.** `PUT
  /api/orders/:orderNo/address` returns 409 when `payment_status` is `PAID`,
  checked again on the locked order row. The old "keep the paid delivery fee"
  rule is removed: an unpaid order that changes its address pays the fee of the
  new district.
- **Demo mode follows the same rules.** A new demo order starts as PLACED; only
  a KHQR demo order is marked paid. Mock (simulated) Bakong payments are
  refused when `NODE_ENV=production`.

## D5 — Stock is put back only once (P1)

Status changes check the status they started from inside the transaction
(`... WHERE id = $1 AND status = $2`). If another admin, Telegram or the
customer changed the order first, the second request gets 409 and changes
nothing, so a cancelled order never puts its stock back twice. Tests:
`Backend/dev/tests/p1-rules.test.js`.

## D6 — Kandal province is delivered too (2026-12-24)

Asked for by the owner: delivery is no longer Phnom Penh only.

- 11 Kandal districts are rows in `districts` (`province = 'Kandal'`), added by the
  schema block `kandal` when the server starts. Starting fees: Ta Khmau $3, Koh Thum and
  Leuk Daek $5, the others $4. The admin changes them in Shipping and payment.
- The pin picks the district by the real border (`Frontend/src/data/deliveryArea.js`).
  The server refuses a pin outside Phnom Penh and Kandal
  (`Backend/src/utils/deliveryArea.js`).
- Free delivery above the free-delivery amount applies to Kandal too.

## D7 — The shared location is the address (2026-12-24)

Asked for by the owner: it works like sending a Google Maps location to a friend.

- Checkout needs name, phone and a location. Sangkat, house number and street are no
  longer asked (the server still accepts them); a landmark note is optional.
- No address book: the shop does not keep a location for the next order. Only the order
  itself keeps its pin, because the deliverer needs it.
- The map link of an order opens Google Maps with directions to the pin.

## D8 — Exact place: better GPS and a map the customer can move (2026-12-24)

- The shop listens to the GPS for up to 12 seconds and keeps the most exact answer (it stops at 20 m).
  Worse than 100 m: the customer is told how far off it can be and asked to move the pin.
- Checkout shows a real map (Leaflet + OpenStreetMap, `LocationMap.jsx`). The pin stays in the
  middle and the customer moves the map; the middle of the map is saved with the order.
