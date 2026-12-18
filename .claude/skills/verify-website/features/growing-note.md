# The growing note

While the shop is closed `/` shows an English-only page: the studio name as a wordmark, logo and introduction, a featured drawing and a paper sheet "The website is still growing".

## Sub-features

- `note-wordmark` studio name as a big wordmark, broken at each dot.
- `note-lead` logo and introduction.
- `note-art` featured drawing with two tapes (the image featured in admin Images).
- `note-sheet` paper sheet with the note title and text ("Home page note" in admin Texts, Markdown).
- `note-links` studio links (Etsy, Instagram) on the page.
- `note-preview` the draft version at `/beta/note/` with the draft banner.

## How to get to it (user POV)

- Visitors: `/` while the shop is closed (the default state, and after "Show the growing note").
- Editor: `/beta/note/`, or "Preview the growing note" on a Texts section.

## Driving it with scripts/verify

Preconditions: shop closed.

- **Public.** `visitor.goto('/')`: heading level 1 `mossyleaf.studio`, heading `The website is still growing`, link `Etsy`.
- **Preview.** signed in, `/beta/note/`: complementary region `Draft preview`.
- **Draft stays private.** edit the note in admin Texts and save; `/` keeps the old text until Publish.
- **Proof.** `shot('01-note-while-closed', visitor)` and `shot('07-note-back', visitor)` (journey `steps/open-close-shop.mjs`, entry point: `/`); `scripts/verify sql "select count(*) from published_site"` returns 1; the state is `publish-state` `data-open="false"`.

## Gotchas

- The draft preview needs the editor session; without it `/beta/...` shows the mock sign-in form.
- `note-art` needs an image featured in admin Images; the fixtures have none.
