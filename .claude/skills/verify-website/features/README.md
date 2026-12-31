# mossyleaf.studio verification map

Every user-facing feature of the public shop and the admin, one file per screen or area. Search this index with the word you have for a part of the UI, then open the file; each file has `Sub-features`, `How to get to it (user POV)`, `Driving it with scripts/verify` and `Gotchas`, as the feature entry contract below says.

## Baseline preconditions

- `scripts/verify up` finished and `scripts/verify doctor` says `doctor: ok`. `up` and `scripts/verify reset` reseed the test database with the e2e fixtures: shop closed, 3 categories (Prints, Stickers and tape, Paper goods), 2 collections (Forest critters shown, Autumn market hidden), 9 products (`moss-print`, `fern-print`, `meadow-sticker-sheet`, `leaf-sticker-pack` SKU STK-002 at 4.00 EUR, `washi-tape-set`, `clover-sticky-notes` with two formats and two variants, `postcard-set`, hidden `dew-greeting-card` CRD-002, retired `wall-calendar-2026`), 3 conventions (1 past, 2 upcoming), 2 links, 3 legal texts, no images, no orders, all three shipping zones on.
- Admin sign-in: `await signIn()`. Public side: `const visitor = await visitor()` is a cookieless context.
- The shop is closed at the start. While closed `/en/...` answers 302 to `/`. The editor sees the same pages under `/beta/en/...` at any time.
- Handles in backticks written like `publish-bar` are `data-test` ids (`page.getByTestId('publish-bar')`); `[data-menu]` forms are CSS selectors; quoted names are button, link or label text on screen.
- Mail: `mails()` / `clearMails()`, or http://localhost:21033 from the Mac.
- Restore what a run changed: close the shop again or run `scripts/verify reset`.

## Driving conventions

- Start every recipe from the baseline unless its `Preconditions:` say otherwise; a recipe that saves something ends with the shop closed again or `scripts/verify reset` before the next one.
- Prefer `getByTestId` (the `data-test` attribute), role and label over CSS selectors; the English UI is the one driven.
- Every command in a recipe is literal: the Playwright call goes into a steps file as written, and `scripts/verify sql "..."` runs as written.
- Journeys with a save or a visible flow have `steps/<feature>.mjs`, run with `scripts/verify run .claude/skills/verify-website/steps/<feature>.mjs`: `buy-a-product` (cart, checkout, order, cart.md and emails.md), `fulfil-orders`, `open-close-shop` (growing-note.md too), `contact`, `edit-product`, plus the `tour`.
- Read data that moves (order references `ML-XXXX-XXXX`, dates, slugs) from the page or the database, never hard-code it.
- Wrap nothing in fixed sleeps: wait for elements with `expect`.

## Proof and skip reporting

- Capture the action and its result, not only the last screen: a `shot()` before and after each save.
- A save is proven by a second, read-only view of the stored value: the row from `scripts/verify sql`, the reloaded page, or the Mailpit message.
- Name the feature file and the entry point used with each proof.
- Report an unreachable path with the command tried and the missing precondition. Never report a skipped entry point as verified through another one.

## Feature entry contract

Each feature file starts with an H1 and one paragraph on what the user sees. Then exactly four H2s, in this order:

1. `Sub-features`: short IDs, one line each.
2. `How to get to it (user POV)`: every entry point.
3. `Driving it with scripts/verify`: starts with `Preconditions:`, then labeled bullets `**Action.** what the user does. exact selector or command. What they then see.`, ending with a `**Proof.**` bullet (screenshots and the `scripts/verify sql` row with its expected value).
4. `Gotchas`: traps that waste or invalidate a run, and each path left undriven with its missing precondition.

## Tour

`scripts/verify reset` then `scripts/verify run .claude/skills/verify-website/steps/tour.mjs` visits every screen below through its real entry point, opens the dialogs and menus it can reach, asserts the named handles, publishes, buys a product through the fake payment page, sends a contact message, ships the order, and closes the shop. It prints `ok` or `FAIL` per step and fails at the end if any step failed. Screenshots go to `.claude/verify-evidence/<run>/`. It must start from a reseeded database (it expects no orders and one shop closed).

## Files

- [public-frame.md](./public-frame.md): skip link, announcement bar, EN/FR language switch, logo, cart link, header menu with Categories and Collections panels, small-screen Menu button, footer (links, legal links, copyright), progress bar, draft preview banner, closed-shop door, "Page not found".
- [growing-note.md](./growing-note.md): the note at `/` while the shop is closed, wordmark, featured drawing, note sheet, `/beta/note/` preview.
- [shop-home.md](./shop-home.md): home page, "See the shop", Studio picks, New in the shop, carousel arrows, about note, Collections tiles, Browse by category pills, Next convention ticket.
- [catalogue-and-product.md](./catalogue-and-product.md): whole shop, category and collection pages, category pills and collection picker, product cards, Sold out and Hidden tapes, product page, breadcrumb, gallery, options, stock line, quantity, Add to basket, related products.
- [cart.md](./cart.md): cart page, lines, quantity, Remove, delivery country, shipping and free-shipping hint, total, empty cart, "Your basket has changed", stock reserved for an hour, Place the order.
- [buy-a-product.md](./buy-a-product.md): checkout form, terms checkbox, Pay, hosted payment page (Pay, Decline), order status page, tracking number, "Test order" tape, order mails, stock.
- [public-info-pages.md](./public-info-pages.md): Conventions tickets, About text and gallery, legal pages (Terms of sale, Legal notice, Privacy policy).
- [contact.md](./contact.md): Contact page, Write to the studio form, spam trap, Message sent, rate limit, link cards, studio mail.
- [admin-frame.md](./admin-frame.md): sign-in through mossyleaf accounts, sign-in error page, sidebar (Shop and Site groups), Public site, account menu (language, What's new and its /admin/changelog page, Sign out), toasts, selection bar and Esc, delete confirmation, EN/FR fields, admin "This page wandered off".
- [open-close-shop.md](./open-close-shop.md): Publish bar, state line, Preview the draft, Publish and confirm, Show the growing note, "Before the shop can open" checklist.
- [fulfil-orders.md](./fulfil-orders.md): admin Orders list (tabs To ship, Shipped, Other, search, bulk ship and delete), one order (Mark as shipped with tracking, Check the payment, Cancel the order, Delete this test order, address, customer, history).
- [edit-product.md](./edit-product.md): admin Products list (filters, chips, show switch, bulk Show, Hide, Pick, Unpick), Category names and order dialog, Collections dialog, one product (texts EN/FR, photos and cover, visibility, Studio pick, From mossytrunk).
- [admin-conventions-shipping.md](./admin-conventions-shipping.md): admin Conventions (Add a convention, editor, Upcoming and Past) and Shipping (France, European Union, Rest of the world, price, Free from).
- [admin-texts.md](./admin-texts.md): admin Texts (Logo, Fonts, Name and introduction, Home page note, About, Gallery heading, Shop notes: announcement bar and line under the prices).
- [admin-links-images.md](./admin-links-images.md): admin Links (editor, tape, order) and Images (Add images, Featured, description).
- [admin-legal.md](./admin-legal.md): admin Legal pages, three tabs, English and French texts.
- [emails.md](./emails.md): order confirmation, new order notice, order shipped, contact message, `[TEST]` subjects.
- [outside-the-window.md](./outside-the-window.md): robots.txt, sitemap.xml, favicon, uploaded media, SEO head, SumUp webhook, mossytrunk feeds, rate limits, shop door.

## Not covered

The French admin, Google Fonts search, real SumUp, mail transport setup, drag-and-drop reordering and the small-screen layouts.
