# Shop home

`/en/` and `/fr/`: the big introduction, picks and latest products, the about note, collection tiles, category pills and the next convention.

## Sub-features

- `home-intro` big introduction (the page title).
- `home-visit` "See the shop" button, leading to `/{en,fr}/shop`.
- `home-art` full-width banner under the header (the featured image); the header then has a straight edge. Without a featured image there is no banner and the header edge is torn.
- `home-picks` "Studio picks" carousel (products picked in admin).
- `home-latest` "New in the shop" carousel.
- `home-arrows` carousel arrows "Previous products" / "Next products".
- `home-about` taped paper note with the first paragraph of the about text (Markdown) and "More about the studio".
- `home-collections` "Collections" tiles: photo, name, "N creations", "Hidden" in the preview.
- `home-categories` "Browse by category" pills.
- `home-convention` "Next convention" ticket and "All the conventions" button.

## How to get to it (user POV)

- Visitors: `/` once the shop is open, or `/en/`, `/fr/`, header Home.
- Editor: `/beta/en/`, `/beta/fr/`.
- `home-convention` only when an upcoming convention exists; `home-visit` only when the shop has a page to go to.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`.

- **Intro and button.** heading level 1; `[data-shop]` link `See the shop`.
- **Carousels.** `[data-picks]`, `[data-latest]`; cards `product-card`; the arrows are buttons named `Previous products`, `Next products`.
- **About.** link `More about the studio` opens `/en/about`.
- **Collections.** `collection-tile` each links to its collection page; its count equals the products listed there.
- **Categories.** `category-pill` each links to its category page.
- **Convention.** `convention-ticket`, link `All the conventions`.
- **Proof.** `16-preview-home.png` and `21-public-menu.png` from `steps/tour.mjs` (`/en/` with the carousels, collection tiles and category pills); nothing is stored; `steps/tour.mjs` takes it after publishing, state the entry point (`/en/` or `/beta/en/`).

## Gotchas

- The about sheet has `[data-about]` only in the no-JS prerender; with Vue mounted use the link role.
- A sold-out product shows a "Sold out" tape on its card.
- Arrows behaviour (scrolling) was not driven.
