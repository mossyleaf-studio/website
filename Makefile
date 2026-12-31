# Dev stack: site on http://localhost:8094, admin on /admin, Vite on :5175, mock mossyleaf accounts on :8093, Mailpit on :8095.
# Shared targets live in common.mk (synced from ~/Sites/mossyleaf-studio/toolchain).
# DEPLOY_HOST, DEPLOY_DIR and REMOTE_DOCKER come from .deploy.env (git-ignored).

IMAGE ?= docker.io/injust/mossyleaf-studio
SMOKE_URL ?= https://mossyleaf.studio
UP_SERVICES = php database node oidc mailpit
CHECKS = cs phpstan deptrac audit crap lint-js test-js
MUTATION = mutation-changed
MUTATION_BASE ?= $(or $(BASE),origin/main)
RULES_TESTS = tests/test_gate.py tests/test_changed_lines.py tests/test_smoke_prod.py tests/test_rules_local.py
MUTATION_BEFORE = db-test-copies
BRANCH_CHECKS = gate check
PHPUNIT_PROCESSES ?= 4
DEPLOY_FILES = deploy/compose.yaml deploy/compose.override.yaml deploy/.env.dist deploy/README.md
E2E_RESET = $(EXEC) php-e2e rm -rf var/share/e2e

include common.mk

.PHONY: lint-js db-test-copies smoke-prod shots

crap: PHPUNIT = php -d pcov.enabled=1 vendor/bin/paratest --functional --processes=$(PHPUNIT_PROCESSES) --passthru-php='-d pcov.enabled=1'
test: db-test-copies

lint-js: ## ESLint on the front end and the browser tests
	$(RUN) --no-deps node npm run lint

db-test-copies: db-test ## One copy of the test database per parallel PHPUnit process
	process=1; while [ $$process -le $(PHPUNIT_PROCESSES) ]; do \
		$(EXEC) database psql -U $(POSTGRES_USER) -d postgres -q -c "DROP DATABASE IF EXISTS app_test$$process WITH (FORCE)" -c "CREATE DATABASE app_test$$process TEMPLATE app_test" || exit 1; \
		process=$$((process + 1)); \
	done

smoke-prod: ## Read-only anonymous checks of SMOKE_URL; make deploy runs them after each deploy
	sh bin/smoke-prod $(SMOKE_URL)

shots: ## Screenshot the public pages and the admin at phone and desktop widths into e2e/shots/
	SHOTS=1 $(MAKE) e2e-run PLAYWRIGHT_ARGS="shots.spec.js --project=desktop"
