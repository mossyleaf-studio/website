# mossyleaf.studio — project guide for Claude

Showcase site and shop of the mossyleaf.studio illustration studio (sketchbook look: watercolor leaves, washi tape, paper cards) with an admin to edit every section. The shop is **closed** until the studio clicks « Publish » in the admin: then `/` leads to the shop (English and French, `/{en,fr}/…`) and « Show the growing note » closes it again. While closed, `/` serves the English-only growing note. Admin UI in **English and French**. URLs, code, commits: **English**.

Architecture and conventions mirror `~/Sites/mossyleaf-studio/mossydew` (read its `CLAUDE.md` when in doubt).

## Code style

- **Never write comments** — no docblocks, no inline `//`/`#`, no `<!-- -->`, no `{# #}`. Only type-only PHPDoc the type system needs is allowed.
- **SOLID in every layer**: one use case per handler, one route per controller, one exception per file.
- **Size limits** (`make rules`): in `assets/` 250 lines a `.vue` file and 150 a `.js` or `.ts` file, tests included; in `src/` 300 lines a file, 120 an Application handler, 7 parameters a method (7 injected services a constructor), 5 public methods an Application service. What was already over is frozen in `rules.json` (`fileLimits`, `paramLimits`, `publicMethodLimits`): an entry only goes down.

## Stack

- Symfony 8.1, PHP 8.5 (FrankenPHP, with GD for images), Doctrine ORM 3, PostgreSQL 18, ULIDs.
- Vue 3 + Vite through `pentatrion/vite-bundle`, four entries: `site` (the note at `/`), `shop` (the shop pages), `admin` (SPA with vue-router under `/admin`), `auth` (sign-in error page).
- Tests: PHPUnit 13 (unit + functional, DAMA rollback), Vitest, Playwright.

## Running things (always in Docker)

```bash
make up              # php + database + node (Vite :5175) + mock mossyleaf accounts (:8093) + Mailpit (:8095) → http://localhost:8094 (admin on /admin)
make db              # create + migrate dev DB
make fixtures        # reset the content to the starting texts and links
make test / test-js / phpstan / deptrac / cs / cs-fix   # keep all at 0
make e2e             # Playwright against php-e2e (APP_ENV=test), without shots.spec.js
make check           # while you code: style, types and tests of what the branch changed (BASE=<commit> after a fix)
make gate            # before the pull request: what its CI runs for what the branch changed, mutants included; a step that passed on the same files is not run again
make lint-js         # ESLint on assets/ and e2e/, then vue-tsc on the TypeScript
make qa              # every check and e2e, whatever changed: the checks and e2e at the same time (php-e2e has its own cache dir, var/cache/e2e)
make shots           # screenshots of the site and the admin in e2e/shots/ (shots.spec.js, outside qa and CI)
make ci             # full suite from a fresh checkout, as GitHub Actions runs it
make deploy         # run the image CI published to Docker Hub for the release tag on HEAD on DEPLOY_HOST (.deploy.env; TAG=<tag> overrides)
```

Shared make targets (`common.mk`), CI and the deptrac/PHPUnit configs are synced from `~/Sites/mossyleaf-studio/toolchain`: change them there and run its `./sync`, never edit the copies here.

## Tests

- Every `src` method keeps a CRAP score ≤ 10, checked by `make crap` (PHPUnit in parallel with pcov coverage, then `bin/crap` on the Crap4J report; part of `make qa` and the CI checks job): a method above complexity 10 is split, a lower one gets tests. A changed line of `src` must also be covered by a test that fails when the line is wrong (`make mutation-changed`). Wall-clock budgets carry `#[Group('timing')]` and run outside coverage.
One rule, one test, at the lowest layer that can see it (unit, then functional, then browser), and only for a bug that would matter: money, stock, payment, privacy, security, the shop door, SEO, data, or a behaviour only a browser shows.

- A new `/api/admin`, `/beta` or `/admin` route needs no sign-in test: `AuthenticationTest` walks the router. A new public shop page joins `ShopDoorTest::PAGES` instead of testing the closed door itself.
- Field-by-field validation goes in a unit test of the payload class, with one HTTP 422 per endpoint. Text limits are pinned once, in the entity's unit test.
- Assert business values (prices, stock, states, URLs, error `code`s), never exact sentences, CSS classes or key order. The JSON mossytrunk reads is a contract and stays exact.
- Playwright is for journeys and what needs a browser: Turbo, focus, keyboard, the payment round trip, real mail, prerender against Vue. `e2e/tests/editor.setup.js` signs in once and `signIn()` reuses that session; only `auth.spec.js` signs in through the accounts server. A spec leaves the shared fixtures as it found them, so no spec needs another one to run first.
- The look is checked on screenshots (`make shots`, then a human look), not with pixel or computed-style assertions, except the layouts the studio asked for (the five-wide grid, the home carousels, the note), at one width.
- Specs import `test` and `expect` from `e2e/tests/support/test.js`, never from `@playwright/test`: its `context` fixture fails a test that leaves the keyboard focus on nothing. `layout.spec.js` looks for cut, spilling or overlapping text at every width, also with the longest names (`support/worstCase.js`): a new page or dialog is added to its lists.
- PHPStan also fails on a `src` method nothing calls (shipmonk/dead-code-detector); a call from a test does not count, a test reads a private stamp through `Tests\Support\Stamp`.

## Backend (Onion) — `src/<Context>/<Layer>/`

Contexts: `Identity` (accounts), `Catalogue` (pushed by mossytrunk through `PUT /integrations/catalogue`), `Content` (the draft of the studio texts, links, artworks, legal pages), `Convention` (conventions), `Contact` (the contact form), `Sales` (shipping zones, cart pricing, orders), `Storefront` (the frame of the public site, the published site, the shop door and the readiness check), plus `Shared` (kernel and technical code no context owns). Same layers and rules as MossyDew: Domain depends on `Shared` only, Application holds use cases `<UseCase>/{Command, Handler}`, views and ports, Infrastructure the adapters, Presentation the controllers. `deptrac.yaml` lists the links between contexts: the final ones are Sales to Catalogue, and Storefront to Identity, Catalogue, Content, Contact and Sales; no other link is allowed, and no `skip_violations`. A Domain depends on `Shared` only. A context with domain exceptions has one abstract base (`InvalidUser`, `CatalogueRefusal`, …) extending the shared `DomainException`, and each of its exceptions extends that base. A refusal is a 422 unless it is `NotFound` (404) or carries a kind of `Shared/Domain/Exception`: `Conflict` (409), `Unavailable` (503), `DetailedRefusal` (extra keys in the answer); `DomainExceptionListener` names no context.

- An endpoint for mossytrunk is an adapter in the Presentation of the context it serves (`src/<Context>/Presentation/Mossytrunk/`). `IntegrationGuard` (`src/Shared/Presentation/Mossytrunk/`) guards every `/integrations/` address; the token is `MossytrunkToken` (`Shared/Application`), read from the environment in `Shared/Infrastructure`.
- Catalogue never reads Sales: it asks for the units held by carts and orders, and for the sold units a push takes off, through `HeldStock` and `UncountedSales` (`Catalogue/Application`), implemented in `Sales/Application` by `HeldUnits` and `ServeUncountedSales`.
- Every admin edit of the site changes the draft; only « Publish » (`PublishSite`) changes what the public sees. Products, photos, conventions, shipping zones and stock are live at once.
- The shop is open only through `StorefrontQueries::shopIsOpen()`: no other flag or setting.
- Never delete media files directly: `MediaSweeper` (`src/Shared/Application/Media/`) does it, and a file is stored and recorded inside `MediaSweeper::whileStoring()`, or a sweep at the same moment deletes it. A context that stores files declares them with a `FilesInUse` implementation, or the next sweep deletes them.
- `ShopUrls` is the only place that builds shop and preview URLs; the front never writes one by hand.
- `CartPricer` is the only code that prices a cart, `ShopVariantView::of` the only place that computes available stock, `ConfirmPayment` the only way to paid.
- The catalogue push never overwrites what the studio wrote on the website.
- `App\Shared\Application\Markdown` is the only Markdown parser; no `v-html`.
- Visitors never contact Google: fonts are self-hosted.

## Guides

Read the guide before touching its area (plain links, not imports: open one only when the task needs it), and update it in the same commit when what it describes changes.

| You touch | Read first |
|---|---|
| the catalogue, draft and publication, Markdown, legal pages, conventions, media, fonts, favicon, admin API | [`docs/guides/backend.md`](docs/guides/backend.md) |
| a shop page, the shop door, previews, SEO, readiness, cart, public API, rate limits, contact | [`docs/guides/shop.md`](docs/guides/shop.md) |
| orders, stock, SumUp, order mails, `GET /integrations/orders` | [`docs/guides/orders.md`](docs/guides/orders.md) |
| `assets/` or `templates/`: look, navigation, admin layout, bulk actions, rich text editor | [`docs/guides/frontend.md`](docs/guides/frontend.md) |
| a check, the gate, mutation, ESLint, the profiler, the smoke test | [`docs/guides/testing.md`](docs/guides/testing.md) |
| exception tracking | [`docs/guides/operations.md`](docs/guides/operations.md) |

## Accounts & security

- Sign-in = mossyleaf accounts (Authentik at `accounts.mossyleaf.studio`, project `~/Sites/mossyleaf-studio/accounts`), OIDC code flow + PKCE. The code shared with the other mossyleaf apps is the Composer package `mossyleaf-studio/sign-in-bundle` (namespace `Mossyleaf\SignIn`, repository https://github.com/mossyleaf-studio/sign-in-bundle, whose README says what an app must provide): change it there, release a version, then run `docker compose exec php composer update mossyleaf-studio/sign-in-bundle` here; `AccountsAuthenticator`, `UserProvider`, `SignInHandler`, `LoginController` and `AuthenticationEntryPoint` stay in `src`. Signing out sends the sign-in's id token, which mossyleaf accounts requires before it comes back to the site; a session restored by the remember-me cookie has none, so it ends on the page of mossyleaf accounts. Only accounts whose `groups` claim contains `OIDC_REQUIRED_GROUP` (`mossyleaf-studio`) get in; dev leaves it empty.
- Dev and e2e use the mock OIDC server (`oidc` service): type any username plus claims such as `{"email": "editor@mossyleaf.test", "groups": ["mossyleaf-studio"]}`. PHPUnit uses `Tests\Support\FakeAccounts`.
- `/` (note, or 302 to the shop), `/media`, `/robots.txt`, `/sitemap.xml` and, once the shop is open, its pages and `/api/shop/` are public and start no session; `/admin`, `/beta` and `/api/` need `ROLE_USER`.
- The admin shell (`AppShellController`, `/admin/…`) preloads API answers into its HTML, customers' names and addresses included, and answers `Cache-Control: private, no-store`.

## Frontend — `assets/`

- Layers in `assets/vue/`: `domain/` (pure rules), `infrastructure/` (requests, storage, session), `application/` (state and use cases), `presentation/` (`site/` the public site, `admin/` the admin, `auth/` the sign-in page, `ui/` the shared UI with Reka UI and Lucide, `composables/`) and `i18n/` (texts and formatting). ESLint enforces the import directions, without exception. Details: [`docs/guides/frontend.md`](docs/guides/frontend.md).
- The shop's cart, reservation, placed order, pricing and order placing are composables of `application/`; their requests are in `infrastructure/api/checkout.ts`.
- The sketchbook design is deliberate: keep it, no drawn animals or illustrations (images come from the studio's own artworks).
- On the public site: no `background-blend-mode`, `mix-blend-mode` or `:has()`; never white text on the sage band.
- The Twig prerender and Vue must show the same content.
- The shop never imports `infrastructure/useApi.ts`.
- Never hardcode a user-visible admin string: `vue/i18n/<locale>/admin.json`.

## Exploring in one call

A question that takes several searches, SQL reads, console commands, PHPStan or PHPUnit runs goes through the `code-mode` skill ([SKILL.md](.claude/skills/code-mode/SKILL.md)): one Node script runs them in parallel and prints only the answer.

## Git

One commit per feature, conventional messages. No co-author lines.

## Verification

The `verify-website` skill ([SKILL.md](.claude/skills/verify-website/SKILL.md)) drives the app the way a user does and captures proof.

- **Use**: before saying a change works, drive the feature it touches with the matching file in `.claude/skills/verify-website/features/`.
- **Update**: `features/` lists every feature and every way to reach it. A change that adds, removes, renames or moves anything the user sees or clicks updates it in the same commit.
