# Cart

`/en/cart`: lines, quantities, delivery country, shipping and total. The cart lives in the browser (`localStorage` key `mossyleaf.cart`), no cookie; prices come from the server. Its units are reserved for an hour (`localStorage` key `mossyleaf.reservation`, table `shop_reservation`).

## Sub-features

- `cart-breadcrumb` "Home / Basket" above the title, "Home" to the shop's home.
- `cart-count-line` title and "{count} items".
- `cart-line` photo, title, option, "{price} each", quantity, line total.
- `cart-quantity` quantity stepper per line.
- `cart-remove` "Remove" a line.
- `cart-country` "Delivery country" select; shipping follows the zone (France 4.50, EU 9.00, world 15.00).
- `cart-shipping` Shipping amount, "Free" from the threshold, "{amount} more for free shipping."
- `cart-total` Products, Shipping, Total.
- `cart-empty` "Your basket is empty." and the pill "See the shop". Without JavaScript: breadcrumb, title, a note and "See the shop". With lines, "Back to the shop" follows them.
- `cart-issues` red "Your basket has changed" when lines were removed or lowered, also when a raised quantity is not granted (the quantity goes back).
- `cart-stock-alert` the same red box at the top of any shop page, with "See the basket", when the hour is over and a line could not be reserved again; gone on the next page.
- `cart-failure` red box with "Try again" when the quote fails or a raised quantity cannot be reserved; grey placeholders while loading.
- `cart-checkout` "Place the order" when the quote is deliverable.

## How to get to it (user POV)

- Header "Basket", "See the basket" after adding a product, "Back to the basket" from checkout, or `/en/cart` (not indexed).
- `cart-checkout` hides when the chosen zone is off or the cart is not deliverable.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`; start empty (a fresh `visitor()`).

- **Lines.** `cart-line`, `cart-units`, `line-total`; `Remove` buttons `remove-line`.
- **Country.** `cart-country.selectOption('DE')` then `summary-shipping` contains 9.00; `FR` shows `missing-for-free` below the free threshold (40.00).
- **Totals.** `summary-goods`, `summary-shipping`, `summary-total`.
- **Empty.** `cart-empty`; seed an unknown SKU with `localStorage.setItem('mossyleaf.cart', ...)` to see `cart-issues`.
- **Stock alert.** two visitors with the two blue `washi-tape-set` (STK-003-B): `page.clock.install()` before the first adds them, `request.post('/_fake/reservations/expire')`, the second adds them, `page.clock.fastForward('01:00:01')`, then any menu link of the first shows `stock-alert` and `cart-count` 0 (`verify spec reservation.spec.js`).
- **Reserved.** `scripts/verify sql "select sku, quantity, expires_at from shop_reservation"` has one row per line, none after Remove.
- **Checkout.** `checkout` button opens `/en/checkout`.
- **Proof.** `shot('02-cart', buyer)` (journey `steps/buy-a-product.mjs` reaches the cart with one line, entry point: "See the basket" after Add to basket); the cart is the browser's storage, so the stored result is the line count and `summary-total` on screen; `scripts/verify sql "select count(*) from shop_order"` stays 0 until payment.

## Gotchas

- The loading placeholders were not driven; `cart-failure` shows with `page.route('**/reservation', (route) => route.abort())` and a raised quantity.
- Every new browser context draws a new cart id: units reserved by an earlier run stay taken for an hour. Empty them with `request.delete('/_fake/reservations')` or `scripts/verify reset`.
- The cart announcement (`cart-announcement`) is a screen-reader message on changes.
- Shipping prices and thresholds are editable in admin Shipping; a run that changed them must restore them.
