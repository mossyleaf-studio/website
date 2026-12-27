# Admin texts: logo, fonts and the written sections

`/admin/texts`: everything the studio writes or sets for the whole site. Changes wait for Publish; "Preview in the shop" and "Preview the growing note" links show the draft.

## Sub-features

- `txt-logo` "Logo": current logo, "Add a logo" / "Replace the logo", "Remove the logo".
- `txt-fonts` "Fonts": "Titles" and "Text" (any Google Fonts name), "Browse Google Fonts", live sample; empty means the bundled fonts.
- `txt-identity` "Name and introduction": Studio name, Introduction, Title in search results, Description for search engines and link previews.
- `txt-note` "Home page note": Title, Text (the growing note, rich text editor saved as Markdown, English only).
- `txt-about` "About": Title, Text (rich text editor saved as Markdown, English and French).
- `txt-gallery` "Gallery": Title above the drawings.
- `txt-shop-notes` "Shop notes": Announcement bar, Line under the prices.
- `txt-preview` "Preview in the shop" / "Preview the growing note" links on a section.
- `txt-save` Save and cancel under each section; English and French side by side.
- Each section is a card with its title and help on the left when there is room, above the fields otherwise.

## How to get to it (user POV)

- Unsaved texts or fonts ask before leaving the page.
- Sidebar Texts; the readiness links of the opening list (side column from 90rem, "What waits?" dialog below).
- Fonts need the Google Fonts service for names and faces: not reachable in this stack.

## Driving it with scripts/verify

Preconditions: baseline.

- **Sections.** `section-logo`, `section-fonts`, `section-identity`, `section-home-note`, `section-about`, `section-gallery`, `section-shop-notes` all visible.
- **Logo.** `section-logo` file input with `/app/e2e/tests/fixtures/logo.png` then button `Remove the logo` appears; remove it again.
- **Edit.** in `section-identity` fill `Introduction (English)`, click `Save` (`/api/admin/texts/identity` answers 200); the bar says changes are in the draft; `/beta/en/` shows it, `/en/` does not until Publish.
- **Rich text.** the note and about texts use the editor of `admin-legal.md` (`[data-name="text"]`, `role=textbox`, toolbar buttons by name); `fill()` the textbox, select words with Shift+Arrow, click `Link`.
- **Stored.** `scripts/verify sql "select * from site_text"`.
- **Proof.** `10-texts.png` from `steps/tour.mjs`; `scripts/verify sql "select * from site_text"` shows the saved text in the draft, and `/beta/en/` shows it while `/en/` does not until Publish. Entry point: sidebar Texts.

## Gotchas

- The tour checks all seven cards and the logo upload and removal; font search, saving each section and the preview links were not driven.
- Limits (text lengths) are shown as counts and checked on save; a 422 shows a `field-error`.
- The logo changes the draft until reset.
