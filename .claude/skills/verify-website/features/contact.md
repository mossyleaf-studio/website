# Contact (public form)

A visitor writes from the Contact page; the studio mailbox receives a plain-text mail whose Reply-To is the visitor. Nothing is stored. The studio's links appear beside the form.

## Sub-features

- `contact-intro` title and "Questions, commissions or simply a hello...".
- `contact-form` "Write to the studio": Your name, Your email, Your message with a character count.
- `contact-send` "Send the message" / "Sending..."; green "Message sent".
- `contact-errors` "Fill in this field." and email format messages.
- `contact-failure` red box: too many messages, form closed, other failure; it takes the focus and the typed values stay.
- `contact-links` "Find the studio elsewhere": link cards from admin Links.
- `contact-mail` studio mail "Message from {name} on the website".

## How to get to it (user POV)

- Header Contact; `/en/contact`, `/fr/contact` (French labels: Votre nom, Votre e-mail, Votre message); editor `/beta/en/contact`.
- The form shows only when the studio mailbox is open (studio address and a real mail transport set); without JavaScript there is a note and the links.

## Driving it with scripts/verify

Preconditions: shop open or `/beta`; `await clearMails()`.

- **Fill and send.** `getByLabel('Your name')`, `Your email`, `Your message`, `contact-send`; `contact-sent` visible and focused.
- **Mail.** `mails()` has one message to `studio@mossyleaf.test` with Reply-To the visitor.
- **Links.** `contact-links` has Shop on Etsy and Follow on Instagram.
- **Proof.** `shot('02-contact-filled', visitor)` and `shot('03-contact-sent', visitor)` (journey `steps/contact.mjs`, entry point: `/en/contact`); nothing is stored (`scripts/verify sql "select count(*) from shop_order"` stays 0), so the result is the Mailpit message to `studio@mossyleaf.test` with Reply-To `alix@example.test` and the message in its text.

## Gotchas

- Limit 5 messages per hour per address, then `contact-failure`; do not loop the form.
- A hidden field `website` makes the server answer 204 without sending; never fill it.
- Proven in the tour (English form, one mail); French form and failures not driven.
