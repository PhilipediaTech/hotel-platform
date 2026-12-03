# ADR-025: Subscription prices: base plus per room, in naira, published

- **Status:** Accepted (Philip, 2026-12-03). Settles ADR-019.
- **Date:** 2026-12-03

## Context

ADR-019 proposed a price per active room with minimums. Philip wants prices shown openly to
owners and flexible for small hotels, but never below $100 a month (in naira). Noventra's
own cost per hotel is about $15–40 a month (Channex, WhatsApp, AI, servers).

## Decision

One plan with every feature, priced by the hotel's size, in naira:

| Rooms    | Monthly price                       |
| -------- | ----------------------------------- |
| Up to 20 | ₦165,000                            |
| 21–60    | ₦165,000 + ₦4,000 per room above 20 |
| 61+      | ₦325,000 + ₦3,000 per room above 60 |

- **Groups:** each hotel at its size, 15% off from the third hotel.
- **Pay yearly:** 2 months free. **Pay quarterly** is also offered.
- **First month free** while the hotel sets up.
- **Founding hotels** (the first 30 per city): 15% off for the first year.
- 0% commission on Noventra bookings, as in ADR-024.
- Prices are reviewed every 6 months against the exchange rate (₦1,500 to the dollar when set).
- Hotels too small for this use the free listing (ADR-024). The app shows them what they
  paid in commission next to what a subscription would have cost.
- The AI and WhatsApp fair-use allowances (T-118) stay, so costs can't run away.

## Consequences

- Billing (T-100, T-124) moves from price-per-room-with-minimum to this calculation (T-187).
  The old plan names (ESSENTIALS, PROFESSIONAL, GROUP) become one plan plus the group discount.
- The landing page shows the prices and a calculator (T-200). This replaces T-184's "no prices".
