# Admin products: list, dialogs, one product

Products come from mossytrunk (reference, name, category, price, stock, variants). The studio adds shop texts in English and French, photos, visibility and the home pick, names and orders categories and collections.

## Sub-features

- "How does it work?" in the Products header shows the full details text (`adm-header` in `admin-frame.md`).
- `prods-list` table, one row per product: checkbox, move handle ("Move “{title}”", drag or Arrow up/down), thumbnail, Product (name link; reference · category · collection under it), badges, Price, Stock (number or "Sold out"), Shown switch, « … » menu ("Actions: {title}": Edit, Move up, Move down). Matching count ("{count} products") at the right of the filters.
- `prods-filter` search "Name, reference or SKU", filters "All categories", "All collections"; "Reordering is off while a search or filter is active."
- `prods-chips` soft badges "Studio pick" (one star), "Retired" (neutral circle), "No photo" (crossed-out picture), "French missing" (languages sign); several on one product show their icons only, the text in the tooltip.
- `prods-show` switch "Show "{title}" in the shop".
- `prods-bulk` selection bar: Show, Hide, "Pick {count} products for the home", Unpick.
- `prods-page` pagination ("Per page", "First page"...).
- `prods-states` "No product yet", "No product matches", "The products could not be loaded".
- `dialogs-unsaved` both dialogs below are large (bottom sheet on a phone) and ask « Discard what you typed? » when a typed name is not saved; unsaved product texts ask before leaving the page.
- `cats-dialog` "Category names and order": French and English name per category, move arrows, "Save the names".
- `colls-dialog` "Collections": names, switch "Shown on the site" / "Hidden from the site", "{count} products on sale", move arrows, "Save the names".
- `prod-back` "All products", title, reference, "Retired" badge (soft, with a circle).
- `prod-preview` "Preview in the shop" (`/beta/en/shop/<slug>`).
- `prod-texts` "Shop texts": Title and Description (rich text editor saved as Markdown) in EN and FR, Facts (plain textarea per language, one `Label: value` per line), Address (slug), Save.
- `prod-facts` a line without a label or a value refuses the save; the message under that language gives the line number and text, and what was typed stays. English-only facts give "French missing".
- `prod-photos` main column, under the texts: "Photos" with their number, "Add photos" on the title line, grid with "Cover" badge (bottom of the photo), move arrows, delete.
- `prod-visible` first card of the side column, "Visibility" row: its state and the switch "Show in the shop".
- `prod-pick` same card, "Studio pick" row: its state and the switch "Pick for the shop home".
- `prod-source` side column, "From mossytrunk" read-only: reference, name, category, collection, price, then under "Variants" one line per variant (name, SKU, "12 in stock").
- `prod-notfound` "Product not found", "The product could not be loaded"; leaving with unsaved texts asks first.

## How to get to it (user POV)

- Sidebar Products; the name link or « … » > Edit opens `/admin/products/<id>`; "Category names and order" and "Collections" buttons at the top; "Preview in the shop" and the Publish bar preview.
- Fixtures: 9 products (moss-print, fern-print, meadow-sticker-sheet, leaf-sticker-pack, washi-tape-set, clover-sticky-notes, postcard-set, hidden dew-greeting-card, retired wall-calendar-2026), 3 categories, 2 collections.

## Driving it with scripts/verify

Preconditions: baseline; `CRD-002` hidden with no photo.

- **List.** `[data-test="product-row"][data-reference="CRD-002"]`; `product-search`, `product-category-filter`, `product-collection-filter`, `product-picked`, `product-retired`, `product-chip`, `product-visibility`, `products-no-match`, `products-pagination`; `select-row` then `selection-bar`.
- **Dialogs.** `category-names-open` > `category-names`, `category-move-up` / `-down`, `category-names-save`; `collections-open` > `collection-settings`, `collection-shown`, `collections-save`.
- **Edit.** the row's `Actions: {title}` button, then `product-edit`; `product-form` fields `input[name="title"]`, `titleFr`, the description editors `[data-name="description"]` and `[data-name="descriptionFr"]` (`role=textbox`, see `admin-legal.md`), `textarea[name="facts"]` and `factsFr`; `product-slug`, `product-save`; `photo-upload` with `/app/e2e/tests/fixtures/fern.png` then `photo-card`, `photo-cover`; `product-visibility`, `product-pick`; `product-mossytrunk`, `product-variant`; `product-preview` href `/beta/en/shop/...`.
- **Stored.** `scripts/verify sql "select reference, visible, picked from product where reference='CRD-002'"`.
- **Public.** visitor `/en/shop/<slug>` is 200 once shown, 404 before.
- **Proof.** `shot('02-title-saved')` and `shot('04-after-reload')` (journey `steps/edit-product.mjs`, entry point: Products list, « … » > Edit); `scripts/verify sql "select reference, visible, picked from product where reference='CRD-002'"` returns `CRD-002 | t | t` (it was `f | f`), and a visitor on `/en/shop/dew-greeting-card` is answered 302 while the shop is closed.

## Gotchas

- The tour drives the list, filters, selection, both dialogs and a photo upload; drag-and-drop reorder, bulk actions, save of texts and the pick switch were not driven (`e2e/tests/admin-products.spec.js` covers texts, visibility, and the order and deletion of photos).
- A catalogue push leaves title, description and facts alone.
- Price, stock and variants are read only here: mossytrunk pushes the catalogue to `PUT /integrations/catalogue`.
- Photo upload changes the draft database; `scripts/verify reset` restores it.
