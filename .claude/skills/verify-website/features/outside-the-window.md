# Outside the window: crawlers, webhooks, integrations, limits

Behaviour users and other systems rely on that has no screen.

## Sub-features

- `out-robots` `/robots.txt`; while the shop is open it also disallows `/{en,fr}/order/`.
- `out-sitemap` `/sitemap.xml`: closed lists `/` alone; open lists, in both languages with `fr`, `en` and `x-default` alternates, the home, shown categories, visible collections, visible products, conventions, about, contact and each legal page with text (never cart, checkout or an order).
- `out-favicon` `/favicon`.
- `out-media` uploaded images `/media/artworks/<file>` and self-hosted fonts `/media/fonts/<file>`.
- `out-seo` each page's title, description, canonical, alternates, Open Graph and JSON-LD in the HTML head; the same content as plain HTML for crawlers (prerender).
- `out-webhook` `POST /webhooks/sumup`: unsigned trigger that only asks SumUp to confirm that payment; always 204.
- `out-catalogue` `PUT /integrations/catalogue` (mossytrunk pushes products and stock; token `MOSSYTRUNK_TOKEN`).
- `out-orders-feed` `GET /integrations/orders` (mossytrunk pulls sales; settles stale orders first; 401 without the token).
- `out-settle` after a shop page or shop API answer, at most once a minute, unpaid orders past their 35 minutes are checked at SumUp and expire.
- `out-limits` rate limits: contact 5 per hour, quote and reservation 60 per minute, 300 newly reserved units per hour, checkout 10 per 10 minutes, wrong integration tokens 10 per minute; 429 with Retry-After.
- `out-door` shop door: closed means 302 to `/` for pages and 404 for the public API; `/beta/...` previews are editors only.

## How to get to it (user POV)

- Search engines and mossytrunk call these; customers hit them through the payment return and the page head.

## Driving it with scripts/verify

Preconditions: baseline; the shop closed for the closed-sitemap row, open (`steps/open-close-shop.mjs` publishes) for the others.

- **Crawlers.** `visitor.request.get('/robots.txt')` and `/sitemap.xml` are 200; open shop sitemap contains `/en/shop/moss-print`.
- **Webhook.** `request.post('/webhooks/sumup', { data: {} })` is 204 (proven in the tour).
- **Integrations.** `/integrations/orders` is 401 without a token and 200 with header `Authorization: Bearer test-mossytrunk-token-0123456789abcdef` (the `MOSSYTRUNK_TOKEN` of the test environment); both proven in the tour. `PUT /integrations/catalogue` not driven.
- **Closed sitemap.** while closed `/sitemap.xml` has only `/` (proven by hand after the tour).
- **Limits.** not driven.
- **Proof.** the HTTP status of each request (`robots.txt` 200, `/sitemap.xml` 200, `/webhooks/sumup` 204, `/integrations/orders` 401 without and 200 with the bearer token) printed by `steps/tour.mjs`; nothing is stored, so say which request was sent.

## Gotchas

- The webhook and feeds answer even while the shop is closed.
- Closing the shop changes the sitemap at once; verify both states.
