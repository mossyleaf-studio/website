# Admin legal pages

Three texts per language: Terms of sale, Legal notice, Privacy policy. They wait for Publish and appear as footer links and under `/en/legal/<kind>`.

## Sub-features

- "How does it work?" in the Legal pages header shows the full details text (`adm-header` in `admin-frame.md`).
- `legal-tabs` tabs Terms of sale, Legal notice, Privacy policy.
- The form is a `FormSection`: the page name, badge, last change and preview link on the left when there is room.
- `legal-hidden` badge "Empty: not shown in the shop" with a crossed-out eye.
- `legal-changed` "Last changed {when}" / "Never written", "Preview in the shop".
- `legal-form` rich text editor in English and French (toolbar: heading, subheading, bold, italic, strikethrough, lists, quote, link, table, rule, undo, redo; the text is saved as Markdown) with its counter; Save.

## How to get to it (user POV)

- Sidebar Legal pages (`/admin/legal`); the checkout "terms of sale" link and the footer show the published result.
- A page left empty is not shown in the shop; an empty Terms of sale also blocks payment and opening.

## Driving it with scripts/verify

Preconditions: baseline (four texts present).

- **Tabs.** `legal-tab-terms`, `legal-tab-legal-notice`, `legal-tab-privacy-policy`; `legal-form`; `legal-preview` link; `legal-hidden` when empty.
- **Effect.** after Publish `[data-legal]` in the footer lists the pages that have text; `/beta/en/legal/<kind>` shows the draft.
- **Unsaved.** an unsaved legal text (any tab) asks before leaving the page.
- **Editor.** each side is `[data-name="text"]` (`textFr` for French) holding a `role=textbox` and toolbar buttons named `Heading`, `Subheading`, `Bold`, `Italic`, `Strikethrough`, `Bulleted list`, `Numbered list`, `Quote`, `Link`, `Insert a table`, `Horizontal rule`, `Undo`, `Redo`; `fill()` the textbox, click a button, then Save. `Link` opens a popover (`Link address`, `Apply`) that refuses anything but `https://` and `mailto:`; Escape closes only that popover. The editor loads lazily: wait for the textbox.
- **Stored.** `scripts/verify sql "select kind, length(text_en) from legal_page"`.
- **Proof.** `13-legal.png` from `steps/tour.mjs`; `scripts/verify sql "select kind, length(text_en) from legal_page"` returns four rows with a length above 0 for the baseline. Entry point: sidebar Legal pages; `steps/tour.mjs` opens it.

## Gotchas

- The tour clicks a tab and checks the form and preview link; saving, the empty state and French text were not driven.
- Opening a text and saving without an edit sends the stored Markdown unchanged; the counter counts the Markdown saved and says "Too long" over the limit, the server's error shows on the field and the text is never cut.
- Legal text is limited to 30 000 characters per language.
