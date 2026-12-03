# ADR-024: Noventra marketplace: guests find hotels, hotels find Noventra

- **Status:** Accepted (Philip, 2026-12-03)
- **Date:** 2026-12-03

## Context

Each hotel has its own booking page (`/<slug>` on the site), but guests can't find hotels
on Noventra, and hotels have no reason to hear about Noventra from guests. Philip wants a
public search across hotels that brings guests to hotels and, through that, brings hotel
owners to the subscription. Hotels.ng and Booking.com already exist. Noventra's edge is that it
runs the hotel's own system: live rooms and prices, instant confirmation, and reviews only
from real stays.

## Decision

1. **Search at the site's `/hotels`**, with city and area pages, a list and a map.
2. **Two kinds of listing:**
   - **Noventra hotels (subscribers):** live price and availability, **Book now**, and
     **0% commission**.
   - **Free listings:** **request to book**. The hotel accepts, the guest pays online, and
     **10% commission** is taken from each paid booking, or **8%** for a hotel that is
     verified, answers within 30 minutes and is rated 4 or more.
3. **Money goes straight to each hotel** through Paystack subaccounts and split payments.
   Noventra never holds guest money. Commission is split off at payment time.
4. **A free-listed booking must be paid online** (at least a deposit covering the commission)
   before it is confirmed. The hotel's phone number and exact address are shown after booking.
5. **Opt-in.** Only the Owner can show a hotel on search, and only a verified, live hotel
   appears. Free listings appear only after verification.
6. **Verification:** CAC registration, an agent visit with photos and video tagged with time
   and GPS, and a payout account whose name matches the registered business. Two people at
   Noventra approve it.
7. **Payout account changes:** Owner only, with two-step sign-in, a 48-hour hold, WhatsApp
   and email alerts, and Noventra's review.
8. **Tenant isolation stays.** Search reads only a public `listings` projection holding what
   each hotel chose to publish, kept current by the worker. It never reads tenant tables
   across hotels.
9. **Cities in order:** Lagos and Abuja, then Port Harcourt and Owerri, then Enugu, Ibadan,
   Benin City, Uyo, Calabar and Kano (this confirms ADR-022). Guest advertising in a city
   starts only once it has 30 verified hotels.
10. **Growth:** city agents, paid only after a hotel is verified and has had its first real
    booking; "Founding hotel" badges for the first 30 hotels per city.

The tickets are in [docs/MARKETPLACE.md](../MARKETPLACE.md).

## Consequences

- Schema changes the spec does not cover: a map point, amenities and category on
  properties; the `listings` projection; payout accounts and subaccounts; commissions;
  verifications; listing requests; agents. Each comes in its own ticket and migration.
- New platform surfaces: verification, reports, suspensions, agents and payouts.
- Paystack must confirm subaccounts, splits, refunds on split payments and their checks on
  hotel accounts before T-188 goes live. A lawyer must review the guest and hotel terms
  before the marketplace is public.
- The marketplace stays private until the money and trust tickets (T-187 to T-190) are done
  and production hosting exists (T-005, T-103).
- Fraud can't be made impossible. The design makes it hard and quick to catch: name-matched
  payouts, verified visits, two-person approvals, the audit log, reports and suspensions.
