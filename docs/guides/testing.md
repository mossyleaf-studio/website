# Testing and tools guide

Read it before touching a check, the gate, the mutation run, the profiler or the smoke test. What deserves a test, and at which layer, is in [`CLAUDE.md`](../../CLAUDE.md).

## While you code: `make check`

`bin/check.py` (shared by the toolchain and tested there) looks only at what the branch changed since `origin/main`, uncommitted and new files included. PHP-CS-Fixer and ESLint fix the changed files in place, then the house rules and Deptrac run; when one is red, the slower steps wait. Then PHPStan reads the changed PHP files, PHPUnit runs the changed tests and those named after or importing a changed class (the databases of the parallel processes are migrated first), and Vitest the tests related to the changed modules. `BASE=<commit>` compares with another commit, `TESTS="tests/Functional/Sales"` adds PHPUnit files or folders.

## Before the pull request: `make gate`

`bin/gate.py` (shared by the toolchain and tested there; this app's settings are the `gate` key of `rules.json`, checked by `tests/test_gate.py`) checks what the branch changed, on a copy of the checkout (files known to git or not ignored, in the `app_source` volume, `bin/qa-source`), in a Compose stack of its own (project `<folder>-<checksum>-gate`, random ports, `fsync` off, a new database, stopped at the end): the dev stack and its database are not touched. First it fixes the style of the changed files in the checkout: commit what it rewrote. Then:

- always: `make rules`.
- a PHP file or its tool settings changed: Deptrac and PHPStan on the whole project.
- a file of `assets/` changed: the Vitest tests related to it.
- PHPUnit (`APP_DEBUG=0`, `timing` excepted) on the changed tests, those that import a changed class of `src` or are named after it, the folders of `tests/Unit` and `tests/Functional` named after its context, and the paths `gate.testedBy` adds for that context. `templates/` or `translations/` run `tests/Functional`; a changed PHP file of `tests/` that is not a test runs all of `tests/`.
- a class of `src` changed or deleted: CRAP ≤ 10 and `classCrap` on those classes, and the mutants of the changed lines.
- a lock file changed: the audit.
- browser: the specs the branch added or changed, `layout.spec.js` when `assets/` or `templates/` changed, and the specs that use a changed `e2e/tests/support/` file.
- a steps file of `verify-website` added or changed: it is replayed from fresh fixtures (`verify journeys`), on a stack of its own, on the checkout; a changed helper of `steps/support/` replays the journeys that import it.

Left to CI: every other browser spec (also when `src/`, `config/`, `fixtures/`, `.env.test` or a shared file of `e2e/` changed); PHPUnit when only `config/`, `migrations/`, `fixtures/`, `docker/`, `composer.lock`, `.env*`, `phpunit.dist.xml`, `assets/vue/i18n/` or `tests/Fixtures/` changed, and `MutationCheckTest` when only `bin/mutation` changed; PHP-CS-Fixer, ESLint and Vitest on the whole project, ESLint on `vite.config.js`; everything on a file no tool is known to read.

`var/check/passed.json` keeps, for each step that passed, a hash of the files it reads, the Docker image and the day: the next gate runs only the steps whose hash changed. Nothing is kept from a failed step, or from a gate during which a file changed; delete that file to run everything. When the browser step ends with 1 to 5 failed tests, the gate runs those again alone, once. Each step has its whole output in `var/check/<step>.log`. `make qa` still runs every check and e2e, whatever changed.

## Size limits

`make rules` holds `src/` to 300 lines a file, 120 an Application `*Handler.php`, 7 parameters a method (for a constructor, 7 injected services) and 5 public methods an Application class that is not a handler (`__construct` and `__invoke` aside). In `assets/` a `.vue` file holds 250 lines and a `.js` or `.ts` file 150, tests included. `tests/` has no size limit here: `bin/rules_local.py` replaces the shared `file-size` rule to leave it out. What is over is frozen at its value in `rules.json`: `fileLimits` (path), `paramLimits` (`path::method`), `publicMethodLimits` (path, `{"max": n}`). Never raise or add an entry, split instead. When the value drops, or the file or method is gone, the rule fails until the entry is lowered or removed (removed once within the limit).

## PHPUnit in parallel

`make crap` spreads the tests over `PHPUNIT_PROCESSES` processes (paratest, 4 by default). Process N has its own database (`app_testN`, copied from `app_test`), its own files (`var/share/test-N`) and its own compiled container (`var/cache/test-N`, since the share folder is written in it): `tests/bootstrap.php` sets them from `TEST_TOKEN`. A test that stores files clears them with `Tests\Support\SharedFiles::clear()`, never with a path of its own.

## Mutation

Every pull request mutates the lines of `src` it adds or changes (`Exception` folders excluded) with Infection, against all PHPUnit tests but `timing`. `make gate` does it on the coverage of its own PHPUnit run; `make mutation-changed` does it alone, `FILES="src/Sales/Domain"` keeps only these files or folders. A new file must be known to git first (`git add`). `bin/mutation` then fails on a changed line no test runs, on a mutant its tests let through, and on one that timed out twice, each named with its diff. Add the missing assertion or write the line more simply. A mutant no test could see is accepted with its reason in `mutationEscapes` of `rules.json` (file, then the key the log prints), an endless loop in `mutationTimeouts` (file, then mutator).

## ESLint

`make lint-js` runs ESLint, then `vue-tsc --noEmit` with the flags of `tsconfig.json`; on `.ts` files and the components of `presentation/ui/` and `presentation/admin/` ESLint also applies the strict typed rules (no `any`, `!`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`), and those components declare their props as types.

`make lint-js` (`eslint.config.js`) reads `assets/`, `e2e/` and `vite.config.js`. Beyond the recommended rules: only `infrastructure/` sends requests and touches browser storage, imports follow the [layers](frontend.md#layers), the shop never imports the admin client, an awaited `get()` is never written to a ref, and a row with inputs never has its index as `:key`.

## Profiler

The dev image, never `prod`, holds [Turbofire](https://github.com/InjustFr/turbofire), which profiles a request sent with its token. Start the stack with `TURBOFIRE_TOKEN=<token> make up` and send the request with the header `X-Turbofire: <token>`; its profile goes to `var/turbofire/`. The `performance-scan` skill says how to use it.

## After a deploy

`make deploy` ends with `bin/smoke-prod` (tested by `tests/test_smoke_prod.py`, alone with `make smoke-prod`): read-only, anonymous checks that `/` shows the note or the shop, `/login` leads to mossyleaf accounts and the entry assets load. When it fails it prints the command that rolls back.
