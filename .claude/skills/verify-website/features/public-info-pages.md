# Conventions, About and legal pages (public)

Static pages the studio edits in the admin: where it will be selling, who it is, and the three legal texts.

## Sub-features

- `conv-ticket` one ticket per upcoming convention: name, place, note (Markdown), date stub; "Next" tape on the first.
- `conv-website` "Convention website" button.
- `conv-empty` "No convention is planned for now."
- `about-text` title and Markdown text, featured drawing beside it.
- `about-gallery` gallery of drawings under a title, each taped.
- `legal-page` Terms of Sale, Legal Notice, Privacy Policy (French: Conditions Générales de Vente, Mentions Légales, Politique de Confidentialité): title in capitals, "Last updated {date}", full Markdown: headings (`#` and `##` are h2), bold, italic, lists, tables in a scrolling `.md__table`, quotes, code, links (https and mailto only; raw HTML shows as text).

## How to get to it (user POV)

- Header Conventions and About; home "More about the studio" and "All the conventions".
- Footer legal links (only for pages that have text); the checkout terms link; `/en/legal/terms`, `/legal-notice`, `/privacy-policy`.
- Editor: `/beta/en/...`; a legal page with no text answers 404 to visitors.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`; fixtures have 2 upcoming conventions and 1 past one, three legal texts, no images.

- **Conventions.** `convention-ticket` count 2 (past ones hidden); `conventions-empty` when none.
- **About.** `[data-paragraphs]`; gallery needs images from admin Images.
- **Legal.** `legal-page`; footer `[data-legal]` lists the four.
- **Proof.** `27-public-en-conventions.png`, `27-public-en-about.png` and `27-public-en-legal-privacy-policy.png` from `steps/tour.mjs`; `scripts/verify sql "select count(*) from convention"` returns 3 (2 upcoming shown); `steps/tour.mjs` visits them.

## Gotchas

- `conv-empty`, `about-gallery` with images and legal "Last updated" were not driven; legal text is Markdown (CommonMark, tables, strikethrough, autolinks); `e2e/tests/markdown.spec.js` drives every syntax, the 390 px table and the no-JavaScript parity.
- Convention dates use Europe/Paris; upcoming means ending today or later.
