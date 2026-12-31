# Admin frame: sign-in, sidebar, selection bar, toasts, error pages

The shell around every admin page.

## Sub-features

- `adm-signin` sign-in through mossyleaf accounts (the mock here); an account outside the `mossyleaf-studio` group is turned away.
- `adm-signin-error` sign-in error page: message, "Sign in with mossyleaf", "Back to the site".
- `adm-sidebar` brand "mossyleaf.studio" (links to Orders), groups Shop (Orders, Products, Conventions, Shipping) and Site (Texts, Links, Images, Legal pages), names in capitals by CSS; the current entry is rounded on soft green with a green icon; at 53.75rem or less a top bar with a sideways strip that shows the current section.
- `adm-header` page header: back link, title with its badges, actions on the same line, one muted line of details; on Products, Conventions, Images and Legal pages the line is short and "How does it work?" shows the full text under it.
- `adm-user` "Public site" (opens `/` in a new tab) and one account button (initials MS, mossyleaf.studio, signed-in email; initials only on narrow screens), named "Account mossyleaf.studio", opening a menu: identity, Language (English, Français), "What's new", "Sign out".
- `adm-changelog` "What's new" / « Nouveautés » (`/admin/changelog`, no sidebar entry): the releases of GitHub (a fake in the test stack), newest open, pull request links, "Try again" when unavailable.
- `adm-language` in the account menu: choosing the other language reloads the page in it and remembers it a year in the `locale` cookie of this browser; choosing the current one only closes the menu. Without the cookie the browser language decides.
- `adm-toast` toasts at the bottom ("Saved.", deleted, errors), each with the icon of its kind, stacked, closed by the cross, Escape or a swipe to the right.
- `adm-saved` a save button shows a tick and "Saved" / "Enregistré" for 1.5 s (product texts, Texts sections, fonts, legal page, shipping zone).
- `adm-selection` dark bar fixed at the bottom of the screen when rows are selected: "{count} selected", page actions, a cross named "Deselect"; the cross and Esc clear the selection; the list does not move and messages show above the bar.
- `adm-unsaved` leaving an admin page with unsaved text asks « Leave without saving? » (browser confirm; browser prompt on reload, close, language, sign-out).
- `adm-discard` a dialog with unsaved text asks « Discard what you typed? » (`alertdialog`: "Keep editing", "Discard the input") on Escape, cross or click outside; Cancel closes at once; Escape over a message closes the message first.
- `adm-confirm` delete buttons that ask twice ("Delete", "This cannot be undone.") and alert dialogs.
- `adm-menus` the account menu, select lists and the rich text link form open and close with a short scale and fade; a closing one takes no click or key, and the focus is back on what opened it. None of it under reduced motion.
- `adm-localized` English and French fields side by side; "Empty: French pages show the English text."
- `adm-unreachable` a request with no answer (connection lost) shows "The server could not be reached. Check your connection and try again." / « Impossible de joindre le serveur. Vérifiez votre connexion et réessayez. » where the error of that action shows.
- `adm-retry` « Try again » of a failed load (orders, one order, products, one product, conventions, links, images, texts, legal pages, shipping, publication strip) spins while it loads; on success the keyboard focus goes to the page content, on a new failure it stays on the button.
- `adm-not-found` "This page wandered off", "The link may be out of date.", "Back to the orders".

## How to get to it (user POV)

- `/admin/` redirects to the sign-in (mock form in this stack) then to Orders. `/login` starts it; `/logout` is the Sign out menu item.
- Direct addresses: `/admin/orders`, `/admin/products`, `/admin/conventions`, `/admin/settings` (Shipping), `/admin/texts`, `/admin/links`, `/admin/images`, `/admin/legal`, `/admin/changelog` (account menu, "What's new").
- Any other `/admin/...` shows the not-found page. Admin UI is English and French.

## Driving it with scripts/verify

Preconditions: baseline. `await signIn()` fills the mock form with the editor account and ends on `/admin/orders`.

- **Sidebar.** role links named Orders, Products, Conventions, Shipping, Texts, Links, Images, Legal pages; link `Public site`; button `Account mossyleaf.studio`, which shows `editor@mossyleaf.test`.
- **Language.** account button, menuitemradio `Français`: `html[lang]` is `fr` and the link `Commandes` shows, also after a reload; button `Compte mossyleaf.studio` then `English` goes back.
- **What's new.** account button, menuitem `What's new`: `release` cards, the first one open.
- **Sign out.** account button, menuitem `Sign out`, URL matches `endsession` or `/`.
- **Turned away.** sign in with groups `['mossydew']` (see the e2e `auth.spec.js`): role alert contains `does not have access`, link `Back to the site`.
- **Selection.** tick `select-row` or `select-all`: `selection-bar` visible; `Escape` removes it.
- **Not found.** `/admin/nowhere`: text `This page wandered off`.
- **Toast.** `toast` after a save.
- **Proof.** `03-orders-empty.png`, `04-products-selected.png` (selection bar) and `14-admin-404.png` from `steps/tour.mjs`; no stored value changes, so name the entry point (`await signIn()` or the sidebar link) next to each screenshot. `steps/tour.mjs` covers it.

## Gotchas

- Only the editor account is driven in the tour; `adm-signin-error`, the small-screen strip and French admin were not driven.
- The group check is off in dev but on in this stack's test setup (`mossyleaf-studio`).
- Sign out ends the session: do it last in a steps file.
