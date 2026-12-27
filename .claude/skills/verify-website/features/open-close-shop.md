# Publish bar: open and close the shop

A strip across the whole window on every admin page, above the sidebar and the page. The studio edits a draft, previews it, and presses Publish; until then visitors see the growing note.

## Sub-features

- `pub-state` one line: "The shop is closed. N items block opening.", "The shop is closed. Your changes wait in the draft.", "The shop is closed.", "The shop is open. Your changes wait in the draft." or "The shop is open. Nothing is waiting.". Below 64rem it shows "Shop closed", "Changes waiting" or "Shop open".
- `pub-details` "What waits?" opens a dialog: last publication, what waits and what is live at once, what the buttons do, and below 90rem the opening list.
- `pub-preview` "Preview the draft" (opens `/beta/...`).
- `pub-publish` "Publish"; unavailable while an item blocks opening or nothing waits, and pressing it then leads to the list.
- `pub-confirm` confirm dialog (`ConfirmDialog`, `publish-confirm` on its button): "Open the shop?", "Publish the waiting changes?", "Close the shop and show the growing note?", "Update the growing note?".
- `pub-note` "Show the growing note" (closes the shop, with confirm).
- `pub-checklist` "Before the shop can open": "{ready} of {total} ready"; items Studio name, Payment, Order emails, Shipping, Products on sale, Terms of sale, Legal notice, Privacy policy, Product photos, Stock follows mossytrunk, Test orders; blockers with a link or, for server settings (SUMUP, mail, mossytrunk), the setting names.
- `pub-draft` edits after publishing stay private; `/beta/en/` shows them.

## How to get to it (user POV)

- Always visible at the top of every admin page after sign-in; below 64rem, "What waits?", the preview and "Show the growing note" are in the menu "More publication actions" (`publish-menu`). Texts, links, images and legal pages wait for Publish; products, conventions and shipping are live at once.
- The checklist is a side column from 90rem, and in the "What waits?" dialog below.

## Driving it with scripts/verify

Preconditions: baseline, shop closed.

- **State.** `publish-bar` > `publish-state` with `data-open` `false` / `true`; `publish-effect`; `publish-details-open` then `publish-scope` in the dialog.
- **List.** `publish-readiness` (outside the bar): `publish-ready-count`; each item `readiness-<key>` with `data-state` `blocker` or `warning`; `publish-blocked`; `publish-blocking` is on the line of the bar.
- **Publish.** button `Publish` in the bar, then `Publish` in `getByRole('alertdialog')`; `publish-state` turns `data-open="true"`. Cancel closes the dialog (`02-publish-dialog.png`).
- **Close.** `show-note`/button `Show the growing note`, confirm; `/` shows the note again.
- **Door.** visitor `/` ends on `/en/` when open.
- **Stored.** `scripts/verify sql "select count(*) from published_site"`.
- **Proof.** `shot('04-published')` and `shot('07-note-back', visitor)` (journey `steps/open-close-shop.mjs`, entry point: the Publish bar); `scripts/verify sql "select count(*) from published_site"` returns 1 (the single snapshot row stays after closing; the state is read from `publish-state` `data-open`, `true` after Publish, `false` after "Show the growing note").

## Gotchas

- Always close the shop at the end of a run; later runs assume it closed. `scripts/verify reset` reseeds.
- A zone switched off in Shipping makes `readiness-shipping` a blocker.
- The mail item passes here because the mailer points at Mailpit; it is not proof of a real setup.
- The fixtures leave one warning: "Product photos: 1 product on sale has no photo".
