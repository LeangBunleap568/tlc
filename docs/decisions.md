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
