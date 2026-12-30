# Admin orders: list and one order

The studio sees paid orders under "To ship", opens one, ships it with a tracking number (the customer is mailed), cancels it (units go back to stock), or deletes a test order.

## Sub-features

- `ord-tabs` one segmented control "To ship", "Shipped", "Other", each with a count; the chosen one has a grey background that slides to it.
- `ord-search` search "Reference, name or email".
- `ord-row` one table row per order (`presentation/ui/DataTable.vue`), columns checkbox, Reference (link; neutral "Test" badge with a flask under it), Date, Customer, Country, Items (bare number), Total, State; only the reference opens the order; no « … » menu.
- `ord-toolbar` tabs and search on one line with the matching count ("{count} orders") at the right; above 20 rows, paged like products (`orders-pagination`).
- `ord-select` select-all checkbox in the heading row and bulk bar: "Ship {count} orders" (confirm; mails without tracking) and "Delete {count} test orders".
- `ord-states` empty and error states: "No order yet", "Nothing to ship", "No order matches", "No match in this tab", loading, load error with "Try again".
- `ord-page` one order: "All orders" back link, reference title, state and Test badges, then the actions in the header (delete first and apart, cancel or check, ship last; they drop under the reference when they do not fit; the payment check is explained under them).
- `ord-ship` "Mark as shipped" dialog with "Tracking number (optional)"; with a number typed, closing it asks « Discard what you typed? ».
- `ord-check` "Check the payment" (pending orders).
- `ord-cancel` "Cancel the order" (confirm, "Keep the order").
- `ord-delete` "Delete this test order".
- `ord-cards` main column: Items with the number of units (table: name, variant and SKU, Qty, Unit price, Total; paged above 20 lines), then History (Placed, Paid, Shipped, SumUp transaction, Tracking number, "Page the customer sees"). Side column (under the main one below 1024 px): totals (Items, Shipping, Total), "Deliver to" with "Copy the address" under the address, Customer (email, phone, Ordered in).
- `ord-notfound` "Order not found" and load error.

## How to get to it (user POV)

- `/admin/` and the sign-in land on `/admin/orders`; sidebar Orders; a row link opens `/admin/orders/<id>`.
- Test orders (placed under `/beta`) show a Test badge; delete is offered only for them ("Delete this test order", red text with a trash icon, no border).

## Driving it with scripts/verify

Preconditions: a paid order. Create one with `steps/buy-a-product.mjs` or the tour; or `scripts/verify spec admin-orders.spec.js`.

- **List.** `orders-empty` when none; `order-tab-toShip`, `order-tab-shipped`, `order-tab-other`, `order-count-<name>`; `order-search`; row `[data-test="order-row"][data-reference="ML-..."]`; `order-test`.
- **Open.** `order-status` text `Paid`; `order-actions`, `order-address`, `order-contact`, `order-lines`, `order-history`, `order-status-link`, `order-copy-address`.
- **Ship.** `order-ship`, `order-ship-form`, fill `order-ship-tracking`, `order-ship-submit`: `order-status` says `Shipped`, `order-tracking`; one mail to the customer with the number.
- **Cancel.** `order-cancel` button, then `Cancel the order`: status `Cancelled`, stock restored.
- **Bulk.** `select-all` then `selection-bar`; Esc clears.
- **Proof.** `shot('06-order-shipped')` and `shot('07-order-cancelled')` (journey `steps/fulfil-orders.mjs`, entry point: the Orders list row link); `scripts/verify sql "select reference, status, tracking_number from shop_order order by reference"` returns the shipped order with `shipped | LA123456789FR` and the cancelled one with `cancelled` and no tracking; `select sku, stock from product_variant where sku='STK-002'` returns 29 (two bought, one given back).

## Gotchas

- The tour opens the order, the ship dialog and ships; cancel, check-payment, delete, bulk ship/delete and "Other" tab were not driven.
- `order-check-payment` shows only while an order is pending.
- Shipping mails go to Mailpit only. Reseed with `scripts/verify reset` rather than deleting orders.
