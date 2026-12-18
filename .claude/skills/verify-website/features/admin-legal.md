# Admin legal pages

Four texts per language: Terms of sale, Legal notice, Privacy, Shipping and returns. They wait for Publish and appear as footer links and under `/en/legal/<kind>`.

## Sub-features

- `legal-tabs` tabs Terms of sale, Legal notice, Privacy, Shipping and returns.
- `legal-hidden` badge "Empty: not shown in the shop".
- `legal-changed` "Last changed {when}" / "Never written", "Preview in the shop".
- `legal-form` text area in English and French with the Markdown hint (headings, bold, lists, tables, `[label](https://...)`); Save.

## How to get to it (user POV)

- Sidebar Legal pages (`/admin/legal`); the checkout "terms of sale" link and the footer show the published result.
- A page left empty is not shown in the shop; an empty Terms of sale also blocks payment and opening.

## Driving it with scripts/verify

Preconditions: baseline (four texts present).

- **Tabs.** `legal-tab-terms`, `legal-tab-legal-notice`, `legal-tab-privacy`, `legal-tab-shipping-returns`; `legal-form`; `legal-preview` link; `legal-hidden` when empty.
- **Effect.** after Publish `[data-legal]` in the footer lists the pages that have text; `/beta/en/legal/<kind>` shows the draft.
- **Stored.** `scripts/verify sql "select kind, length(text_en) from legal_page"`.
- **Proof.** `13-legal.png` from `steps/tour.mjs`; `scripts/verify sql "select kind, length(text_en) from legal_page"` returns four rows with a length above 0 for the baseline. Entry point: sidebar Legal pages; `steps/tour.mjs` opens it.

## Gotchas

- The tour clicks a tab and checks the form and preview link; saving, the empty state and French text were not driven.
- Legal text is limited to 30 000 characters per language.
