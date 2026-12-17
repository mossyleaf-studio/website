# Cart

`/en/cart`: lines, quantities, delivery country, shipping and total. The cart lives in the browser (`localStorage` key `mossyleaf.cart`), no cookie; prices come from the server.

## Sub-features

- `cart-count-line` title and "{count} items".
- `cart-line` photo, title, option, "{price} each", quantity, line total.
- `cart-quantity` quantity stepper per line.
- `cart-remove` "Remove" a line.
- `cart-country` "Delivery country" select; shipping follows the zone (France 4.50, EU 9.00, world 15.00).
- `cart-shipping` Shipping amount, "Free" from the threshold, "{amount} more for free shipping."
- `cart-total` Products, Shipping, Total.
- `cart-empty` "Your cart is empty" and "Back to the shop".
- `cart-issues` red "Your cart changed" when lines were removed or lowered.
- `cart-failure` red box with "Try again" when the quote fails; grey placeholders while loading.
- `cart-checkout` "Go to checkout" when the quote is deliverable.

## How to get to it (user POV)

- Header "Cart", "See the cart" after adding a product, "Back to the cart" from checkout, or `/en/cart` (not indexed).
- `cart-checkout` hides when the chosen zone is off or the cart is not deliverable.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`; start empty (a fresh `visitor()`).

- **Lines.** `cart-line`, `cart-units`, `line-total`; `Remove` buttons `remove-line`.
- **Country.** `cart-country.selectOption('DE')` then `summary-shipping` contains 9.00; `FR` shows `missing-for-free` below the free threshold (40.00).
- **Totals.** `summary-goods`, `summary-shipping`, `summary-total`.
- **Empty.** `cart-empty`; seed an unknown SKU with `localStorage.setItem('mossyleaf.cart', ...)` to see `cart-issues`.
- **Checkout.** `checkout` button opens `/en/checkout`.
- **Proof.** `shot('02-cart', buyer)` (journey `steps/buy-a-product.mjs` reaches the cart with one line, entry point: "See the cart" after Add to cart); the cart is the browser's storage, so the stored result is the line count and `summary-total` on screen; `scripts/verify sql "select count(*) from shop_order"` stays 0 until payment.

## Gotchas

- `cart-failure` and the loading placeholders were not driven.
- The cart announcement (`cart-announcement`) is a screen-reader message on changes.
- Shipping prices and thresholds are editable in admin Shipping; a run that changed them must restore them.
