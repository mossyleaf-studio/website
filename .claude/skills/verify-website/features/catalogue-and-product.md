# Whole shop, category and collection pages, product page

Browse all products, narrowed by category and collection together (pills and picker), then open a product: gallery, formats, options, stock, quantity, add to basket, related products.

## Sub-features

- `cat-title` "The whole shop", a category, a collection or "Category, Collection", with the "N creations" count and the breadcrumb Home / Shop / title.
- `cat-empty` "Nothing here for now." when the two choices share no product.
- `cat-hidden` "Hidden" tape on a collection visitors cannot see (preview only).
- `cat-chips` category pills, "All" first, the chosen one checked.
- `cat-picker` collection picker ("All collections" or the chosen name), a list of links; Escape or a click elsewhere closes it.
- `cat-grid` product grid; cards with photo, title, price ("From €x" when the variants differ), "Sold out" (top right, photo faded) and "Hidden" tapes; a card lifts and tilts under the mouse.
- `prod-breadcrumb` Home > category > product.
- `prod-gallery` square cover and thumbnails under it (none for a single photo; without JavaScript a thumbnail is a link to the photo), "Sold out" tape on the photo when the whole product is sold out; a product without a photo (`/beta/en/shop/leaf-sticker-pack`) shows one meadow square instead, unannounced, also without JavaScript.
- `prod-hidden-note` note on a product not shown yet (preview only).
- `prod-title` collection name on a tape (plain text), title, and at the bottom of the panel the facts table: "Collection" with its link, then "Format" and "Variant" when only one variant is on sale (never its SKU), then the studio's facts (moss-print has four), one row each; no table without any.
- `prod-formats` "Format" pills to the same drawing (same name and collection) in other categories: "Print | €5.00", "from" when prices vary, "Keychain | sold out" dashed; the current category is meadow. No fixture has one: rename two fixture products alike in the database, or push a catalogue.
- `prod-price` price of the chosen option (`moss-print`: A4 €18.00, A3 €28.00) and the line under it ("Line under the prices" in admin Texts).
- `prod-options` "Options" radio buttons when there is more than one variant on sale, none for a single one (its format is a row of the facts table); when every variant has a format and an option, two groups, "Size" and "Variant", each value marked "Sold out" or "Not offered" against the other chosen part (both stay selectable).
- `prod-stock` under the button, with a dot: "In stock", "Last pieces" or "Out of stock for now." (the button then reads "Sold out", disabled, without quantity).
- `prod-quantity` quantity with "One less" and "One more".
- `prod-add` "Add to basket"; the stock line becomes "Added to your basket. See the basket" once the stock is reserved; the same line, with a rust ring, when the basket is full, when only part or nothing was left, or when the shop cannot be reached.
- `prod-in-cart` "In your basket: {count}" on the stock line when the basket holds the chosen option.
- `prod-description` description (Markdown, `[data-description]`).
- `prod-related` "You may also like".

## How to get to it (user POV)

- Header Categories or Collections menu, home tiles, product breadcrumb, format pills or "Collection" link, or the addresses `/en/category/<key>` (prints, stickers, cards), `/en/collection/<key>` (forest-critters), `/en/shop/<slug>` (leaf-sticker-pack, moss-print...). `/en/shop` lists everything; both filters: `/en/category/<key>?collection=<key>`.
- A hidden collection (`autumn-market`) and hidden product (`dew-greeting-card`) answer 404 to visitors and show under `/beta`.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`.

- **Browse.** `product-card` count; `[data-filters]` pills, `[data-picker] summary` then its links, `[data-count]`; `/en/collection/autumn-market` is 404 for visitors, `[data-hidden]` in preview.
- **Product.** `[data-breadcrumb]`, `buy-box`, `stock-state`, role spinbutton `Quantity`, buttons `One less`, `One more`, `Add to basket`; after adding, `cart-added`, `see-cart`, `in-cart`, `cart-count` text `1`. Last pieces taken by someone else and an unreachable shop: `verify spec reservation.spec.js`.
- **Two pickers.** `/beta/en/shop/clover-sticky-notes` opens on 15x15 and Green; Red is "Sold out" and disables `add-to-cart`; then 8x8 reads "Not offered", choosing it goes to 8x8 Green, and `add-to-cart` adds STK-004-8-G (`verify spec shop-browse.spec.js`).
- **Hidden note.** `/beta/en/shop/dew-greeting-card` shows `Visitors don’t see this product…`.
- **Price.** `[data-price]`, `[data-price-note]`; on `/beta/en/shop/moss-print` check the radio `A3` and `[data-price]` goes from `€18.00` to `€28.00` (its card reads `From €18.00`; `verify spec shop-browse.spec.js`); description `[data-description]`; collection link `[data-product-collection]`; fact rows `[data-fact]`.
- **Proof.** `27-public-en-category-stickers.png` and `18-preview-product.png` from `steps/tour.mjs`, and `02-cart` of `steps/buy-a-product.mjs` after Add to basket (`cart-count` reads 1); `scripts/verify sql "select sku, quantity from shop_reservation"` has the added line; name the entry point (category tile, header menu or `/en/shop/<slug>`) next to each screenshot.

## Gotchas

- `prod-options`, `prod-gallery` thumbnails, `prod-related` and the "cart is full" message were not driven.
- Category and collection keys are stored when the row is created (lower-case slug of the name, the same in both languages; the ULID is the fallback) and survive a rename in MossyTrunk.
- Shop door rules and sitemap: see outside-the-window.
