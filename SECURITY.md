# CampusLearn security baseline

CampusLearn currently runs as a local prototype. It must not be used for real student records, official grades, fee balances or identity documents until the controls in this document have been implemented, tested and reviewed.

## Data handling

- Use fictional data in development and automated tests.
- Never commit SQLite databases, PostgreSQL dumps, credentials, session secrets, uploaded student files or backups.
- Keep secrets in environment variables or the deployment platform's secret store.
- Restrict production database access to the application service and authorised operators.
- Backups must be encrypted, access-controlled and periodically restore-tested.

## Required controls before university deployment

### Identity and access
- Disable public self-registration. Accounts must be provisioned by an authorised university administrator or a verified institutional identity provider.
- Enforce role and resource-level authorisation on every protected API operation.
- Use secure, persistent server-side sessions with rotation on login, expiry, logout invalidation and secure cookie attributes.
- Add login throttling and auditable account recovery.
- Require strong administrator authentication and review privileged actions.

### Web and API security
- Enforce HTTPS in deployed environments.
- Use an explicit, environment-configured origin allowlist and CSRF protection for cookie-authenticated state-changing requests.
- Apply security headers, request size limits, input validation and safe error responses.
- Treat uploaded filenames and content types as untrusted; store uploads outside the public web root.
- Avoid exposing private student information in logs, API responses or downloadable files.

### Database and operations
- Migrate from local SQLite to PostgreSQL using versioned, reviewed schema migrations.
- Use parameterised queries and least-privilege database credentials.
- Define retention, backup, restore and incident-response procedures.
- Separate development, test and production environments.
- Run automated tests and dependency/security checks before merging changes.

## Current known gaps

The current server implementation uses an in-memory session map, permits student self-registration after initial setup, and binds its listener to 127.0.0.1. These choices are unsuitable for a multi-user hosted deployment. JSON writes require an exact local origin or the current Codespace's own HTTPS forwarding origin. Keep the forwarded port private in GitHub. The origin check cannot enforce port visibility or replace deployment-level access controls.

These findings are an initial code review, not a complete penetration test. Each control must be verified against the complete application and covered by tests before deployment.

## Development rule

Work on feature branches and submit pull requests to `main`. Do not deploy directly from an unreviewed development branch. Do not use real student information in issue reports or test fixtures.

## Codespaces browser forwarding

The web client sends its page origin in a custom header on same-origin JSON writes. If a proxy replaces Origin with loopback or drops it, the server requires the exact configured Codespace page plus same-origin Fetch Metadata or, when that metadata is absent, the matching HTTPS referrer. An explicit cross-site signal is rejected. Forwarded sessions use Secure cookies even when the proxy reports HTTP loopback.

These are browser request checks. They do not authenticate clients. Keep CORS disabled, keep the port private and preserve the independent session and role checks.
