# Conventions, About and legal pages (public)

Static pages the studio edits in the admin: where it will be selling, who it is, and the four legal texts.

## Sub-features

- `conv-ticket` one ticket per upcoming convention: name, place, note, date stub; "Next" tape on the first.
- `conv-website` "Convention website" button.
- `conv-empty` "No convention is planned for now."
- `about-text` title and paragraphs, featured drawing beside it.
- `about-gallery` gallery of drawings under a title, each taped.
- `legal-page` Terms of sale, Legal notice, Privacy, Shipping and returns: title, "Last updated {date}", headings, paragraphs and lists.

## How to get to it (user POV)

- Header Conventions and About; home "More about the studio" and "All the conventions".
- Footer legal links (only for pages that have text); the checkout terms link; `/en/legal/terms`, `/legal-notice`, `/privacy`, `/shipping-returns`.
- Editor: `/beta/en/...`; a legal page with no text answers 404 to visitors.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`; fixtures have 2 upcoming conventions and 1 past one, four legal texts, no images.

- **Conventions.** `convention-ticket` count 2 (past ones hidden); `conventions-empty` when none.
- **About.** `[data-paragraphs]`; gallery needs images from admin Images.
- **Legal.** `legal-page`; footer `[data-legal]` lists the four.
- **Proof.** `27-public-en-conventions.png`, `27-public-en-about.png` and `27-public-en-legal-privacy.png` from `steps/tour.mjs`; `scripts/verify sql "select count(*) from convention"` returns 3 (2 upcoming shown); `steps/tour.mjs` visits them.

## Gotchas

- `conv-empty`, `about-gallery` with images and legal "Last updated" were not driven; legal text blocks use `## ` headings, `- ` lists and `[label](https://...)` links.
- Convention dates use Europe/Paris; upcoming means ending today or later.
