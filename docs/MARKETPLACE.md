# Marketplace tickets (ADR-024, ADR-025)

Planned on 2026-12-03 from Philip's decisions. **Building starts after Philip finishes the
test guide.** Work in order: nothing goes public until Phase A is done and production
hosting exists (T-005, T-103).

Each ticket follows the usual rules: its own branch, migration and tests (unit, integration
and cross-tenant for new routes), docs updated, and Philip's approval before any download,
paid account or change to an accepted ADR.

## Before building (Philip, outside the code)

- [ ] **Paystack:** confirm subaccounts, split payments, refunds on split payments, how
      they check a hotel's account, and settlement times. Needed before T-189.
- [ ] **Lawyer:** guest terms, hotel terms (listing, commission, suspension), and Noventra's
      role as a platform that takes commission but doesn't hold money. Needed before launch.
- [ ] **NDPC:** data-controller registration for guest data across hotels.
- [ ] **Map tiles:** choose a provider. OpenStreetMap's own servers don't allow heavy use, so
      pick one with a free tier, such as MapTiler or Stadia. Needed for T-193.
- [ ] **People:** recruit the first agents in Lagos and Abuja (T-198).

## Phase A: money and trust

### T-187 Subscription prices (ADR-025)

- Billing works out the monthly price as base plus per room:
  - up to 20 rooms: ₦165,000;
  - 21–60 rooms: ₦165,000 + ₦4,000 per room above 20;
  - 61+ rooms: ₦325,000 + ₦3,000 per room above 60.
- Discounts and terms:
  - group discount of 15% from the third hotel;
  - yearly (2 months free) and quarterly billing;
  - first month free;
  - founding discount of 15% for the first year.
- One plan with every feature. The old plan names migrate to it; fair-use allowances stay.
- Owner billing (S30) shows how the price is worked out. The platform admin can set a price
  per hotel only with a reason, recorded in the audit log.
- **Done when:** the price calculation is unit-tested at 1, 20, 21, 60, 61 and 150 rooms;
  invoices use it; existing subscriptions migrate.

### T-188 Payout accounts (Paystack subaccounts)

- Owner only, with two-step sign-in: enter the bank and account number, and Paystack confirms
  the account name.
- **The name must match the registered business name**; a personal account needs the owner's
  verified identity (T-190).
- The Paystack subaccount is created on approval.
- **Changes:**
  - a 48-hour hold;
  - a WhatsApp and email alert to the owner;
  - Noventra's review, approved by two people.
  - The old account keeps receiving payments until then.
- Every step is in the audit log.
- **Done when:** a mismatched name is refused; a change can't take effect before 48 hours
  and two approvals; there are cross-tenant tests.

### T-189 Split payments and commission

- Booking-page and marketplace payments go to the hotel's subaccount.
- Commission:
  - subscribers: 0%;
  - free listings: 10%, or 8% while the hotel is verified, answers within 30 minutes and is
    rated 4 or more;
  - founding hotels: 8% for the first year.
- Commission is recorded per booking in an append-only ledger (ADR-008).
- Refunds follow the hotel's cancellation policy, as Paystack splits allow (confirm first).
  Commission is returned only on a real cancellation.
- **Done when:** splits are correct for each rate; refunds are tested with the fake provider;
  the ledger balances against payments.

### T-190 Hotel verification

- A Noventra admin queue checks:
  - the CAC number and documents;
  - the agent visit (photos and video with time and GPS, T-198);
  - that the payout name matches.
- Two people approve. The result is a **Verified** badge, with re-verification every year.
- Admins can suspend and reinstate a hotel (two people, with a reason), and the hotel and its
  guests with bookings are told.
- **Done when:** an unverified hotel never appears in search; every decision is audited.

## Phase B: search

### T-191 Listing profile and the public listings table

- Properties gain:
  - a map point;
  - city and area (from a fixed list per country);
  - a category (hotel, guest house, serviced apartment, resort) and a star rating;
  - amenities from a fixed list (24-hour power, parking, pool, airport pickup, gym, Wi-Fi,
    restaurant, bar, conference room…).
- Listing photos are uploaded by the hotel or marked "Verified photo" from the agent visit.
- The Owner turns on **"Show on Noventra search"** (off by default) and sees a preview.
- **The public `listings` table** holds only published fields:
  - name, area, map point, category, amenities, photos;
  - the "from" price, rating, badges and the kind (instant or request).
- The worker keeps the table current from outbox events. Search never reads tenant tables.
- **Done when:** a hotel's private data can't reach the table (tests); turning the switch
  off removes the listing within a minute.

### T-192 Search API

- Public, read-only and rate-limited.
- Search by:
  - city, area or map box;
  - dates and guests;
  - price range, amenities, category and rating.
- Instant hotels show live availability and prices from the existing quote logic; request
  hotels show a "from" price.
- **Ranking:** instant first, then verified, then response time, rating and founding.
  Paid placement isn't sold.
- Results are cached briefly.
- **Done when:** a search never shows a hotel with no room on those dates as "Book now";
  there are load tests on a seeded city of 300 hotels.

### T-193 Search pages on the site

- `/hotels`: search with a list and a map (map library and tile provider approved first).
- `/hotels/<city>/<area>`: city and area pages, built for search engines, with a sitemap.
- `/hotels/<city>/<hotel>`: the hotel profile, which leads into the existing booking page
  (instant) or the request form (T-195).
- Works on slow phones: the list first, the map after. The CSP stays strict.
- The landing page gains "Find a hotel".
- **Done when:** the pages are checked at phone, tablet and desktop widths in light and dark.

## Phase C: free listings

### T-194 List your hotel

- **"List your hotel"** on the site, or by WhatsApp:
  - the owner sends the details and photos;
  - a Noventra admin or agent completes the listing.
- This creates a **listing-only** hotel: an Owner account, but no subscription and no full
  system.
- The owner gets a small listing manager: room types, prices, photos and blocked dates.
- The listing is pending until it's verified (T-190) and has a payout account (T-188).
- **Done when:** a listing-only hotel can't open the full system's screens; it can upgrade
  later without losing anything.

### T-195 Request to book

1. The guest sends a request with dates and room.
2. The hotel is alerted by WhatsApp and in the app, and accepts or declines within 30 minutes.
3. On acceptance the guest has 2 hours to pay online (a split payment, T-189). Unpaid
   requests expire.
4. **The phone number and exact address are shown after payment.**

- Response times are recorded and feed the 8% rate and the ranking.
- Slow or declined requests suggest other hotels nearby to the guest.
- **Done when:** the whole flow works with the fake providers; expired requests release
  nothing; the guest is never charged before the hotel accepts.

### T-196 Results report and upgrade

- A monthly report to each listed hotel:
  - views, requests, bookings and response time;
  - commission paid next to what the subscription would have cost.
- **One-click upgrade** to the subscription, keeping the listing, reviews and bookings.
- **Done when:** the report figures match the ledgers; the upgrade keeps all data.

## Phase D: growth and safety

### T-197 Trust and safety

- Guests can report a listing (fake, wrong photos, different price, refused refund):
  - three open reports pause it until Noventra reviews;
  - price complaints for free listings lead to suspension.
- Unusual cancellation patterns (booked online, then cancelled near arrival) are flagged.
- Hotels can reply to reviews publicly and report abusive ones.
- One admin queue holds all of this; reinstating needs two people.
- **Done when:** every action is audited; a paused listing disappears from search within a
  minute.

### T-198 Agents

- Agent accounts, invited by Noventra, with:
  - the hotels they brought;
  - the verification-visit capture (photos and video with time and GPS, from a phone);
  - their earnings.
- **Pay rules:**
  - ₦15,000 per hotel, only after it's verified and has had its first real booking;
  - 20% of the hotel's first 3 months if it subscribes.
- Payouts are manual at first, from a statement.
- Random re-checks; a removed agent loses unpaid earnings.
- **Done when:** fake or duplicate hotels earn nothing (tests); statements match the ledger.

### T-199 Founding hotels

- The first 30 verified hotels per city get:
  - a **Founding hotel** badge;
  - top placement in that city for 6 months;
  - 15% off the subscription for a year (ADR-025), or the 8% rate for a year on free
    listings (T-189).
- The admin can see and close each city's founding list.

### T-200 Prices on the landing page

- A pricing section and a calculator ("How many rooms?"), from the same price calculation
  as T-187 (shared code).
- "Talk to us" stays.
- Replaces T-184's "no prices".

### T-201 Terms and launch checklist

- Guest terms, hotel terms and the commission policy as pages on the site, using the
  lawyer's text (Philip provides it).
- A launch checklist per city:
  - 30 verified hotels;
  - agents active;
  - Paystack splits live;
  - terms published.
- Only after that does city advertising start.
