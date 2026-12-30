# Testing and tools guide

Read it before touching a check, the gate, the mutation run, the profiler or the smoke test. What deserves a test, and at which layer, is in [`CLAUDE.md`](../../CLAUDE.md).

## While you code: `make check`

`bin/check.py` (tested by `tests/test_check.py`) looks only at what the branch changed since `origin/main`, uncommitted and new files included. PHP-CS-Fixer and ESLint fix the changed files in place, then the house rules and Deptrac run; when one is red, the slower steps wait. Then PHPStan reads the changed PHP files, PHPUnit runs the changed tests and those named after or importing a changed class, and Vitest the tests related to the changed modules. `BASE=<commit>` compares with another commit, `TESTS="tests/Functional/Sales"` adds PHPUnit files or folders.

## Before the pull request: `make gate`

`bin/gate.py` (tested by `tests/test_gate.py`) runs what the CI of the pull request will run for the changed files, picked with the same map (`READS` in `bin/ci_plan.py`, plus `ci` in `rules.json`); a file no tool is known to read runs everything. It installs the dependencies and starts the stack itself. `var/check/passed.json` keeps, for each step that passed, a hash of the files it reads, the Docker image and the day: the next gate runs only the steps whose hash changed. Nothing is kept from a failed step, or from a gate during which a file changed; delete that file to run everything. Each step has its whole output in `var/check/<step>.log`. `make qa` still runs every check and e2e, whatever changed.

## Size limits

`make rules` holds `src/` to 300 lines a file, 120 an Application `*Handler.php`, 7 parameters a method (for a constructor, 7 injected services) and 5 public methods an Application class that is not a handler (`__construct` and `__invoke` aside). In `assets/` a `.vue` file holds 250 lines and a `.js` file 150, tests included. `tests/` has no size limit here: `bin/rules_local.py` replaces the shared `file-size` rule to leave it out. What is over is frozen at its value in `rules.json`: `fileLimits` (path), `paramLimits` (`path::method`), `publicMethodLimits` (path, `{"max": n}`). Never raise or add an entry, split instead. When the value drops, or the file or method is gone, the rule fails until the entry is lowered or removed (removed once within the limit).

## PHPUnit in parallel

`make crap` spreads the tests over `PHPUNIT_PROCESSES` processes (paratest, 4 by default). Process N has its own database (`app_testN`, copied from `app_test`), its own files (`var/share/test-N`) and its own compiled container (`var/cache/test-N`, since the share folder is written in it): `tests/bootstrap.php` sets them from `TEST_TOKEN`. A test that stores files clears them with `Tests\Support\SharedFiles::clear()`, never with a path of its own.

## Mutation

Every pull request mutates the lines of `src` it adds or changes (`Exception` folders excluded) with Infection, against all PHPUnit tests but `timing`. `make gate` does it on the coverage of its own PHPUnit run; `make mutation-changed` does it alone, `FILES="src/Sales/Domain"` keeps only these files or folders. A new file must be known to git first (`git add`). `bin/mutation` then fails on a changed line no test runs, on a mutant its tests let through, and on one that timed out twice, each named with its diff. Add the missing assertion or write the line more simply. A mutant no test could see is accepted with its reason in `mutationEscapes` of `rules.json` (file, then the key the log prints), an endless loop in `mutationTimeouts` (file, then mutator).

## ESLint

`make lint-js` (`eslint.config.js`) reads `assets/`, `e2e/` and `vite.config.js`. Beyond the recommended rules: only `infrastructure/` sends requests and touches browser storage, imports follow the [layers](frontend.md#layers), the shop never imports the admin client, an awaited `get()` is never written to a ref, and a row with inputs never has its index as `:key`.

## Profiler

The dev image, never `prod`, holds [Turbofire](https://github.com/InjustFr/turbofire), which profiles a request sent with its token. Start the stack with `TURBOFIRE_TOKEN=<token> make up` and send the request with the header `X-Turbofire: <token>`; its profile goes to `var/turbofire/`. The `performance-scan` skill says how to use it.

## After a deploy

`make deploy` ends with `bin/smoke-prod` (tested by `tests/test_smoke_prod.py`, alone with `make smoke-prod`): read-only, anonymous checks that `/` shows the note or the shop, `/login` leads to mossyleaf accounts and the entry assets load. When it fails it prints the command that rolls back.
