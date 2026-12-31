---
name: verify-website
description: Drive the mossyleaf.studio website (public shop plus admin, Symfony + Vue) in a headless browser inside an isolated Docker stack, and prove a user path with screenshots, database rows and Mailpit mails. Use to check that a change to the shop, checkout, orders, products or admin works as the studio and its customers see it.
---

# Verify mossyleaf.studio

The app is a Symfony + Vue site: a public shop (`/en/...`, `/fr/...`, closed behind a growing note at `/` until the studio publishes) and an admin SPA under `/admin`. This skill runs a private copy of it and drives it like a user. Everything goes through one helper, `scripts/verify`, run from the repo root (any folder of the worktree works).

## Isolation

The helper pins `COMPOSE_PROJECT_NAME=verify-website` and its own ports (`VERIFY_PORT_BASE`, default 21030): HTTP 21030, Vite 21031 (unused), mock accounts 21032, Mailpit 21033, Postgres 21034. It builds nothing under the names of the developer's own stack: the image is tagged `verify-website-dev`, volumes and network belong to project `verify-website`. Never run bare `make up`, `make e2e` or `docker compose` here: the compose file is named `mossyleaf-studio` and would hit the developer's stack and database. If you need another docker command, use `docker compose -p verify-website`.

## Launch

```bash
.claude/skills/verify-website/scripts/verify up
```

First run: builds the image tag, installs vendor, node_modules and e2e/node_modules in the worktree (gitignored), builds assets into `public/build-e2e`, starts database, mock accounts, Mailpit and `php-e2e` (APP_ENV=test), then migrates and loads the e2e fixtures. About 2 minutes. Later runs skip the installs. It ends with the URLs. Ready means `doctor` passes and the fixtures are loaded (shop closed, products, shipping zones on).

The browser runs in the Playwright container on the stack's network and reaches the app at `http://php-e2e`. Assets are the built ones, so after changing `assets/` run `up` again to rebuild. The Vite dev server is not used; PHP and Twig changes are live (bind mount), but clear the cache with `up` if a route does not appear.

## Doctor

```bash
.claude/skills/verify-website/scripts/verify doctor
```

Read only. Checks the four services run under project `verify-website`, port 21030 is published by that project's `php-e2e`, the built assets exist, `/en/` answers (302 closed, 200 open), Mailpit and the mock accounts answer. Run it first and whenever a run behaves oddly. `scripts/verify reset` reseeds the database to the fixtures (also empties `var/share/e2e`).

## Drive

Write a steps file anywhere in the worktree (the scratch spot is `.claude/verify-evidence/`) and run it:

```bash
.claude/skills/verify-website/scripts/verify run path/to/steps.mjs
```

The file default-exports an async function; it needs no imports. It receives:

- `page`: the editor's page (baseURL `http://php-e2e`, locale en-GB, 1440x900). `await signIn()` signs it in through the OIDC mock, ending on `/admin/orders`.
- `visitor()`: a new page in a fresh cookieless context, for the customer side.
- `expect`: Playwright's `expect`. Test ids are the `data-test` attribute: `page.getByTestId('publish-bar')`. About 180 exist; list them with `grep -rhoE 'data-test="[^"]+"' assets templates`.
- `shot(name, from = page)`: full-page screenshot into the run folder.
- `mails()`, `clearMails()`: Mailpit messages (`To`, `Subject`, `ReplyTo`, ids for `http://mailpit:8025/api/v1/message/<id>`).
- `context`, `browser`, `dir` for anything else.

Runnable journeys live in `steps/`, one per feature with a save or a visible flow, each run after `scripts/verify reset`: `buy-a-product`, `fulfil-orders`, `open-close-shop`, `contact`, `edit-product`, and `tour` (every screen and dialog of the map). `steps/support/shop.mjs` holds the shared open, close and buy helpers. A journey that saves something is proven with `scripts/verify sql` right after, as its feature file's **Proof.** bullet says. The existing Playwright specs run with `scripts/verify spec admin-orders.spec.js` (any spec file name or Playwright arguments, project `desktop`).

Prefer `getByTestId`, role and label over CSS. The admin signs in with the mock: do not drive a real sign-in or open the stack from a browser on the Mac, because the login redirect points to `http://oidc:8080`, which only resolves inside the Docker network.

## Replay journeys

```bash
.claude/skills/verify-website/scripts/verify journeys .claude/skills/verify-website/steps/contact.mjs
```

Replays each steps file from fresh fixtures and names the ones that fail; a file of `steps/support/` stands for the journeys that import it. It uses its own stack (project `verify-website-journeys`, ports 21040 to 21044, assets `public/build-journeys`, its own share and cache folders), removed at the end even after a failure, so a `verify-website` stack in use is left alone; a second replay waits for the first one. `make gate` runs it for the steps files a branch changed: it exits 3 when `GATE_STOP` appears and journeys were not replayed.

## Evidence

Each `run` prints `shot <path> at <url>` lines and writes to `.claude/verify-evidence/<yyyymmdd-hhmmss>/` (gitignored, never deleted by `down`). On an exception it writes `failure.png` and exits 1; a page error or a 5xx response, on the editor's page or a visitor's, also fails the run and is listed at the end. A proof contains:

1. the user path through the UI, one screenshot after each action, with the URL;
2. the stored result: `scripts/verify sql "select ..."` (database `app_e2e_test`; tables `shop_order`, `shop_order_line`, `product`, `product_variant`, `published_site`, `site_text`);
3. side effects: the mails from Mailpit (also http://localhost:21033).

Do not call the API or set state through test endpoints in place of the click. The only mock is the payment page `/_fake/sumup/...`, which the test environment provides instead of SumUp. No real mail, payment or sign-in is ever reached.

## Cleanup

```bash
.claude/skills/verify-website/scripts/verify down
```

Runs `docker compose -p verify-website down -v` (containers, network, database volume of this project only). Built assets, vendor, node_modules and the evidence folder stay. Check with `docker ps -a --filter name=verify-website` and `lsof -nP -iTCP:21030-21034 -sTCP:LISTEN`. Run it also after a failed attempt.

## Features

`features/README.md` indexes every feature with the words on screen, one file per screen or area: read it, then the file you need. When a journey fails for a missing precondition, report it; do not weaken the journey.

## Not covered

Dev mode with Vite hot reload, the French admin, image processing limits and anything that needs the real accounts server or SumUp.
