# Public frame: header, menu, language, footer, preview banner

What surrounds every shop page (`/en/...`, `/fr/...`): language links, logo, cart link, menu, announcement bar, footer, and the draft banner an editor sees under `/beta`. Also the closed-shop door and the not-found page.

## Sub-features

- `frame-skip` "Skip to content" link, hidden until focused.
- `frame-announcement` announcement bar above the header; empty text hides it.
- `frame-language` EN / FR links at the top left and again in the footer.
- `frame-logo` studio logo (or name) links home.
- `frame-cart-link` "Cart" with the item-count bubble.
- `frame-menu` entries Home, Categories, Collections, Conventions, About, Contact; Categories and Collections open a panel listing them; Esc or a click outside closes it.
- `frame-menu-small` "Menu" button on small screens.
- `frame-hidden-label` "Hidden" next to a menu entry visitors cannot see (preview only).
- `frame-footer` studio name and introduction, "Find the studio" links, legal links (Terms of sale, Legal notice, Privacy, Shipping and returns; only pages that have text), copyright.
- `frame-progress` thin progress bar while a page loads; the new page title is announced to screen readers.
- `frame-draft-banner` preview banner "Draft": links Shop, Growing note, Back to the admin (editors on `/beta` only).
- `frame-door` while the shop is closed every public shop page answers 302 to `/`, the public shop API 404.
- `frame-not-found` "Page not found" with "Back to the home page" for any unknown `/en/...` address while open.

## How to get to it (user POV)

- Any `/en/...` or `/fr/...` page while the shop is open; as an editor the same pages under `/beta/en/...` any time (signed in).
- Visitors open `/`: it leads to `/en/` or `/fr/` by browser language once the shop is open, or shows the growing note while closed.
- The Menu button appears under a small viewport width only. Collections is absent while no collection is shown.
- `frame-announcement` shows only when "Announcement bar" has text (admin Texts, Shop notes).

## Driving it with scripts/verify

Preconditions: baseline, shop open for the public rows (`steps/tour.mjs` publishes first).

- **Menu.** `#shop header.site-header [data-menu="categories"]` click, then `#shop header.site-header [data-categories] a` lists Prints, Stickers and tape, Paper goods; Esc closes. `[data-menu="collections"]` then `#shop [data-collections]` has `Forest critters` only.
- **Language.** `#shop [data-languages] a` with text `FR`: URL ends `/fr/`.
- **Cart link.** `cart-link`; `cart-count` follows the cart.
- **Footer.** `#shop footer [data-links]`, `#shop footer [data-legal]`.
- **Skip link.** role link `Skip to content` is attached.
- **Banner.** `page.getByRole('complementary', { name: 'Draft preview' })` on `/beta/...`, absent for visitors.
- **Door.** closed: `request.get('/en/', { maxRedirects: 0 })` is 302; `/api/shop/en/quote` is 404.
- **Not found.** `/en/nowhere` open shows heading `Page not found`; closed it redirects.
- **Proof.** `21-public-menu.png` (menu panel), `22-public-home-fr.png` and `01-note-closed.png` (closed door) from `steps/tour.mjs` (302 for `/en/` while closed, answered by `request.get('/en/', { maxRedirects: 0 })`); `steps/tour.mjs` takes them; no stored value, state the entry point used.

## Gotchas

- `frame-hidden-label`, `frame-menu-small`, `frame-progress` and the announcement bar were not driven.
- Visitors get no cookie on public pages; do not sign the visitor context in.
- The prerendered HTML (what crawlers and the first paint see) and the Vue page must show the same text; some `data-*` attributes exist only in the prerender and disappear when Vue mounts.
