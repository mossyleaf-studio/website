# Operations guide

Read it before touching exception tracking. The house rules are in [`CLAUDE.md`](../../CLAUDE.md).

- **Exception tracking**: `sentry/sentry-symfony` (bundle in prod and test only) reports unhandled exceptions and Monolog `error`+ records (`Sentry\Monolog\Handler`, prod) to the self-hosted GlitchTip when `SENTRY_DSN` is set (optional: empty = nothing sent, so it stays out of the entrypoint's required variables); release = `SENTRY_RELEASE` (the image `TAG`, set by `deploy/compose.yaml`), environment = `prod`; `send_default_pii: false`, no request body, and `Shared\Infrastructure\Monitoring\ErrorEventFilter` (`before_send`) drops what the app answers itself (`DomainException`, 4xx `HttpExceptionInterface`, `AccessDeniedException`, `AuthenticationException`) and strips headers, cookies, query string and user from the rest; tests use `FakeErrorTransport` (records only while `SENTRY_DSN` is non-empty).
