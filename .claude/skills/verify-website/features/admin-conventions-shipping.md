# Admin conventions and shipping

Conventions are the dates the studio sells at (live at once, no Publish). Shipping sets price and free threshold per zone (live at once).

## Sub-features

- `conv-add` "Add a convention" opens the editor.
- `conv-lists` cards "Upcoming" and "Past" with a select-all checkbox; a row: name, place and days, pencil, trash.
- `conv-editor` dialog "New convention" / "Edit the convention": Name, Place, First day, Last day, Website, Note (EN and FR, rich text editor saved as Markdown: `[data-name="note"]`, `[data-name="noteFr"]`; Escape in its link form closes only the form, a second Escape closes the dialog).
- `conv-bulk` selection bar "Delete {count} conventions".
- `conv-empty` "No convention yet".
- `ship-hint` "A zone left off cannot be checked out..."
- `ship-zones` one form per zone: France, European Union, Rest of the world, with the countries it covers.
- `ship-switch` "Ships here" / "Does not ship here".
- `ship-prices` "Price (EUR)" and "Free from (EUR)".
- `ship-save` "Save {zone}".

## How to get to it (user POV)

- Sidebar Conventions (`/admin/conventions`) and Shipping (`/admin/settings`).
- A zone is seeded off in a real install; here all three are on so the shop can open.

## Driving it with scripts/verify

Preconditions: baseline (3 conventions: 1 past, 2 upcoming).

- **Conventions.** `convention-row` count 3, `convention-add`, `convention-editor` (role dialog), rows have pencil and trash buttons; Esc closes the editor.
- **Public effect.** `/en/conventions` lists upcoming ones only.
- **Shipping.** `shipping-hint`, `zone-france`, `zone-france-enabled`, `zone-france-price`, `zone-france-free-from`, `zone-france-save` (same for `eu`, `world`); `shipping-note` where present.
- **Effect.** change France price, save, then the cart shows the new shipping (the e2e `cart.spec.js` does this).
- **Proof.** `08-convention-editor.png` and `09-shipping.png` from `steps/tour.mjs`; `scripts/verify sql "select count(*) from convention"` returns 3 before any add, and after a shipping save the cart (cart.md) shows the new price. Entry point: sidebar Conventions or Shipping; `steps/tour.mjs` opens both.

## Gotchas

- The tour opens the editor and reads the zone forms; saving a convention, deleting, bulk delete and saving a zone were not driven.
- Restore zone prices after a change (France 4.50 free from 40.00, EU 9.00, world 15.00) or run `scripts/verify reset`.
- All three zones off blocks Publish (`readiness-shipping`).
