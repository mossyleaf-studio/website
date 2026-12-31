# Checkout, payment and order page

From "Place the order" to the paid order: contact and address form, terms, the hosted payment page (a fake SumUp page in this stack), the order status page, and the mails.

## Sub-features

- `co-back` "Back to the basket".
- `co-summary` summary sheet; "Show the summary" / "Hide the summary" toggle on small screens.
- `co-form` groups "Contact details" and "Delivery address": Email, Full name, Phone (optional), Address, Apartment, building, floor (optional), Postal code, City, Country; "State, province or region" for the rest of the world.
- `co-errors` "Fill in this field." under empty fields; "Accept the terms of sale to order."
- `co-format` a wrong email, phone or postal code (France, Monaco) is told when the field is left.
- `co-address` France only: a list of addresses under Address while typing (mouse, arrows and Enter, Escape) fills the street, the postal code and the city; an address typed by hand gets "Did you mean this address?" with "Use this address", or "We could not find this address". The order is never blocked.
- `co-terms` checkbox "I have read and accept the terms of sale." with a link to the terms page; `checkout-no-terms` note while the terms have no text.
- `co-pay` "Pay {amount}" and the lock note; disabled "Pay" when the first quote failed (no total yet).
- `co-placed` green "An order is waiting for its payment" with "Follow this order".
- `co-test-card` preview only: green note that no money is taken, with the SumUp sandbox test card. Without the sandbox variables the preview cart has no "Place the order" and says why (`cart-sandbox-missing`), and `/beta/en/checkout` is a 404.
- `co-failure` red boxes: total changed (`checkout-outdated`), payment page failed, too many tries, an order of the same cart already waiting for its payment and holding the last pieces (with a link to it).
- A cart changed or emptied in another tab: the checkout prices it again by itself (new total, `checkout-outdated` when the quote corrects it) or goes back to the cart. `checkout-outdated` also shows when "Try again" or a return from the back/forward cache corrects the cart, and stays until Pay or until the cart or the country changes.
- `pay-page` hosted page `/_fake/sumup/<id>`: Pay, Decline, Back to the shop.
- `order-page` `/en/order/<token>`: "Order {reference}", "Test order" tape (preview orders), status title and text (Thank you for your order, Payment not confirmed yet, The payment did not go through, Your order is on its way, cancelled), "Tracking number:", "Products ordered" with Products, Shipping, Total.
- `order-actions` "Back to the payment page" (also after a declined card, for 30 minutes), "Back to the basket", "Reload the page" depending on the state.
- `order-mails` customer confirmation and studio notice (see emails).
- `order-stock` stock is taken only when the order becomes paid; until then the cart's reservation, then the unpaid order, holds the units.

## How to get to it (user POV)

- Cart "Place the order", or `/en/checkout`; payment page by "Pay"; the order page by the return from the payment page, "Follow this order", or the link in the confirmation mail (works while the shop is closed).
- Editor: the same under `/beta/en/...`; those orders are test orders, paid on the SumUp sandbox account.

## Driving it with scripts/verify

Preconditions: shop open (or `/beta`), a cart with one product; `await clearMails()`.

- **Form.** labels `Email`, `Full name`, `Address`, `Postal code`, `City`; role checkbox; `checkout-form`, `checkout-pay`. Clicking pay with an empty form shows `field-error`s.
- **Address.** type `8 boul` in `Address`: `address-suggestion` options (the stack knows 8 Boulevard du Port in Cergy and Amiens, 12 Rue des Mousses in Lyon and Bordeaux); `address-advice`, `address-use`.
- **Pay.** `checkout-pay` goes to `/_fake/sumup/...`; `fake-sumup-pay` or `fake-sumup-decline`.
- **Order.** `order-status` has `data-state` `paid` or `failed`; `order-reference` reads `ML-XXXX-XXXX`; `order-state`, `order-cart`, `order-pay`, `order-reload`; `order-total`.
- **Preview note.** under `/beta`, `checkout-test-card` shows `4200 0000 0000 0091`; the fake payment page takes no card.
- **Mails.** `mails()` returns 2 after payment, none after a decline.
- **Stored.** `scripts/verify sql "select reference, status, goods, shipping, test from shop_order"`; stock: `select sku, stock from product_variant where sku='STK-002'`.
- **Proof.** `shot('05-fake-payment-page', buyer)` and `shot('06-order-paid', buyer)` (journey `steps/buy-a-product.mjs`, entry point: the product page then cart then checkout); `scripts/verify sql "select reference, status, goods, shipping, test from shop_order"` returns one row `paid | 400 | 450 | f` for the reference the run printed, `select sku, stock from product_variant where sku='STK-002'` returns 29 (30 before), and Mailpit holds the two mails.

## Gotchas

- Proven by `steps/buy-a-product.mjs` and `steps/tour.mjs` (paid path); `co-placed`, `co-failure`, region field and no-JS notes were not driven.
- Only the fake payment page exists here; real SumUp is never called.
- The decline is driven by `verify spec checkout.spec.js`.
- A second buyer of the last unit cannot add it to the cart; the checkout says "outdated" only when the reservation was lost; rate limit: checkout 10 per 10 minutes per address.
