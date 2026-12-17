# Emails

Plain-text mails; nothing leaves unless the sender and studio addresses are set (here Mailpit receives everything).

## Sub-features

- `mail-confirmation` "Your order {reference} on mossyleaf.studio": payment confirmed, to the customer in the order language, Reply-To the studio, with the address and product lines.
- `mail-notice` "New order {reference}: {total}": payment confirmed, to the studio, in French, Reply-To the customer.
- `mail-shipped` "Your order {reference} is on its way": the studio marks an order shipped (single or bulk), with the tracking number when given.
- `mail-contact` "Message from {name} on the website": a visitor sends the contact form, to the studio, Reply-To the visitor.
- `mail-test` orders placed under `/beta` carry `[TEST]` in the subjects.

## How to get to it (user POV)

- Customer: pay an order (confirmation), wait for shipping (shipped).
- Studio: receive paid orders and contact messages.

## Driving it with scripts/verify

Preconditions: baseline, `await clearMails()` before the action that sends.

- **Read.** `await mails()` returns messages with `To`, `Subject`, `ReplyTo`, `ID`; body at `http://mailpit:8025/api/v1/message/<ID>` (`Text`); from the Mac http://localhost:21033.
- **Confirmation and notice.** after `fake-sumup-pay`: 2 mails, subjects contain the order reference (proven).
- **Shipped.** after `order-ship-submit` with `LA123456789FR`: one mail to the customer whose `Text` contains the number (proven in the tour: one mail).
- **Contact.** one mail to `studio@mossyleaf.test`.
- **Proof.** the Mailpit list from `await mails()` after the action (two mails after `fake-sumup-pay`, one after `order-ship-submit`, one after `contact-send`), with the `Text` body read from `http://mailpit:8025/api/v1/message/<ID>`; journeys `steps/buy-a-product.mjs`, `steps/fulfil-orders.mjs`, `steps/contact.mjs` print them. Cross-check with `scripts/verify sql "select reference, status from shop_order"`.

## Gotchas

- A mail that fails to send is logged without personal data and never undoes the payment.
- The shipped mail from the bulk "Ship {count} orders" has no tracking number; not driven.
- Mail bodies in French were not read.
