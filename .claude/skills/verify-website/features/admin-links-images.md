# Admin links and images

Links become cards on the Contact page and footer links; images are the drawings used as featured art and in the About gallery.

## Sub-features

- "How does it work?" in the Images header shows the full details text (`adm-header` in `admin-frame.md`).
- `link-add` "Add a link" opens the editor.
- `link-row` table row: checkbox, grip (arrow keys move), tape swatch, title, description, address, « Edit » and the « Actions: {title} » menu (Move up, Move down, Delete); drag order saved; paged above 20.
- `link-editor` dialog (with typed text, Escape, cross or click outside ask « Discard what you typed? »): Title, Description (EN and FR), Address, Tape ("Green stripes", "Green dots").
- `link-bulk` "Delete {count} links"; `link-empty` "No link yet".
- `img-upload` "Add images" (several files); "JPEG, PNG, WebP or AVIF, up to 20 MB and 50 megapixels...".
- `img-card` picture, "Featured" badge, description field, "Save the description", drag grip (arrow keys move), and the « Actions: {name} » menu ("Feature" / "Stop featuring", Move up, Move down, Delete).
- `img-bulk` "Delete {count} images"; `img-empty` "No image yet".

## How to get to it (user POV)

- Sidebar Links (`/admin/links`) and Images (`/admin/images`). Both wait for Publish.
- Featuring an image shows it on the growing note, the home and the About page.

## Driving it with scripts/verify

Preconditions: baseline (2 links, no image).

- **Links.** `link-row` count 2; role button `Add a link` then `link-editor`; Esc closes.
- **Images.** file input with `/app/e2e/tests/fixtures/fern.png`: `artwork-card` appears with an `Actions:` menu holding `Feature`; the description field saves with `Save the description`.
- **Effect.** after Publish, `[data-links]` in the footer and `contact-links` list the links.
- **Stored.** `select count(*) from artwork`, `select title from link`.
- **Proof.** `11-link-editor.png` and `12-images.png` (an uploaded image card) from `steps/tour.mjs`; `scripts/verify sql "select count(*) from link"` returns 2 and `select count(*) from artwork` returns 0, then 1 after an upload (restore with `scripts/verify reset`). Entry point: sidebar Links or Images.

## Gotchas

- The tour opens the link editor and uploads one image; saving a link, reorder, delete, bulk delete, feature and describe were not driven.
- Uploads change the draft database; `scripts/verify reset` restores it.
- Link address `rel` attributes depend on the address (external links get `noopener`).
