# Security and Privacy Review — 7 December 2026

**Review type:** Read-only source-code review  
**Scope:** Authentication and authorization, API security configuration, rate limiting, and the one-off health-submission relay  
**Change policy:** This review makes no application, authentication, health-data, payment, database, or infrastructure changes.

## Executive summary

The codebase has useful baseline controls: bcrypt password hashing; JWT verification with a fixed configured algorithm; database-backed role and permission checks on protected HTTP routes; production validation requiring a non-empty CORS origin setting and rejecting the exact value `*`; `Cache-Control: no-store` on API responses; and an in-memory health-submission relay rather than a report-history table or persistent queue.

Three design risks should be addressed or explicitly accepted before expanding the service. They are not evidence of a confirmed breach:

1. **Medium — WebSocket receiver authorization is not revalidated during a long-lived connection.**
2. **Medium — bearer tokens are stored in browser localStorage and have a seven-day default lifetime.**
3. **Conditional Medium — rate limiting is per-process when Redis is not configured, so quotas are not shared across multiple API instances.**

No live penetration test, production configuration inspection, provider contract review, browser testing, or legal compliance assessment was performed. This is not a certification or legal advice.

## Findings

### F-01 — WebSocket receiver authorization is checked only at initial authentication

**Severity:** Medium  
**Evidence:**
- `backend/app/routers/reports.py`: `local_receiver` accepts the WebSocket transport before reading the authentication message. It then decodes the JWT, loads the user, and checks for the `super_admin` role before registering the socket as the active receiver.
- After registration, the receive loop continues until the WebSocket disconnects; it does not periodically revalidate the token or current account role.
- `backend/app/security.py`, lines 18–26: access tokens carry an expiry, but the WebSocket loop does not re-check it after the initial handshake.

**Impact:** A receiver that has completed the initial authentication and remains connected may continue to be treated as authorized after the JWT expiry time or a subsequent account-role change. Its authority can therefore outlive the token's nominal lifetime. This matters because the connection relays sensitive health-submission content to the operator's browser.

**Recommended remediation:** In a separately reviewed change, bind the WebSocket lifetime to the token expiry and close it at or before that time. Also consider re-checking the account's current role before each sensitive delivery or using server-side revocation. Test expiry, account disablement, disconnect, and reconnect behaviour.

**Boundary:** Do not change the health-data relay, encryption, acknowledgement, or retention model as part of a routine UI improvement. Review the operational impact before implementation.

### F-02 — Browser bearer tokens are stored in localStorage

**Severity:** Medium  
**Evidence:**
- `js/auth.js`, lines 9–36: the access token and cached user object are stored and read using localStorage.
- `backend/app/config.py`, line 24: the default JWT lifetime is 10,080 minutes (seven days).
- `backend/app/security.py`, lines 18–27: the token is signed and expiry-checked, but this module has no token identifier or revocation lookup.

**Impact:** Any successful same-origin script injection that executes in the site context can read the bearer token. If copied, it may be usable until expiry. Clearing localStorage on logout removes the token from that browser but does not invalidate a previously copied token at the API.

**Existing mitigations:** User-controlled account names are rendered with text nodes in `js/auth.js`, and `tests/auth-xss.test.js` checks this specific rendering path. Post-login redirects are constrained to the site path by `safePostLoginRedirect` and covered by `tests/auth-redirect.test.js`.

**Recommended remediation:** Evaluate a short-lived access token with refresh-token rotation and server-side revocation, or a Secure, HttpOnly, SameSite cookie design with appropriate CSRF protection. Either approach changes authentication behaviour and requires a dedicated migration plan, regression tests, and explicit approval. Do not make a quick storage-only change.

### F-03 — Rate-limit sharing depends on Redis configuration

**Severity:** Conditional Medium  
**Evidence:**
- `backend/app/rate_limit.py`, lines 23–28 and 109–122: Redis provides shared counters when configured; otherwise the bounded in-process fallback is used.
- `backend/app/config.py`, lines 32–33: `RATE_LIMIT_REDIS_URL` is optional and defaults to an empty string; production startup validation does not require it.

**Impact:** With multiple API instances and no shared Redis/Valkey counter, each process enforces its own quota. Requests distributed across instances can therefore receive a larger combined allowance. The in-memory fallback also resets when a process restarts.

**Recommended remediation:** If the service scales beyond one API instance, require a shared rate-limit store in production and add a deployment check that verifies it is configured. Keep the current fail-closed behaviour when Redis is configured but unavailable. Do not introduce a paid resource or infrastructure change without approval.

## Controls observed in source

- Passwords are stored as bcrypt hashes (`backend/app/security.py`).
- JWT decoding specifies the configured algorithm (`backend/app/security.py`).
- Protected HTTP requests load the user record from the database; role and permission checks are server-side (`backend/app/deps.py`).
- Production startup validation requires a non-default JWT secret and a non-empty `FRONTEND_ORIGINS` value, and rejects the value only when the entire trimmed setting is `*` (`backend/app/config.py`, lines 55–58). It does **not** reject a `*` entry inside a comma-separated list. The CORS middleware passes configured entries to `allow_origins` with `allow_credentials=False` (`backend/app/main.py`, lines 30–44); a wildcard list member therefore permits non-credentialed cross-origin browser access from any origin. Production configuration must be inspected rather than assuming wildcard entries are rejected.
- API responses receive `Cache-Control: no-store`; baseline headers include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. HSTS is enabled when `APP_ENV=production` (`backend/app/main.py`).
- The health receiver checks the browser Origin, accepts the WebSocket transport, and then authenticates a super-admin before registering the socket as the active receiver (`backend/app/routers/reports.py`).
- Health submissions are relayed through process memory and are not written to a report-history table or persistent queue. The backend temporarily receives plaintext before browser-side encryption of the exported file; this is **not end-to-end encryption**.
- The encrypted-email endpoint accepts only the defined encrypted-file envelope, validates its fields and encoding, and applies a post-encoding attachment-size limit (`backend/app/routers/reports.py`).
- Existing tests cover baseline API security headers, login rate limiting, admin permission boundaries, one-off health-report handling, account-navigation XSS rendering, and post-login redirect validation.

## Items not verified in this review

These require production or operational evidence and must not be inferred from source code alone:

- Actual Render values for `APP_ENV`, `FRONTEND_ORIGINS`, `JWT_SECRET`, and `RATE_LIMIT_REDIS_URL`. Secret values must never be copied into this report.
- Whether Render, the reverse proxy, and any future replicas preserve expected client-address handling for rate limits.
- Whether platform, proxy, application, SMTP, and monitoring logs capture request bodies or sensitive fields.
- Provider regions, subprocessors, backup locations, contractual privacy terms, and breach-notification arrangements for hosting, database, payment, and email services.
- Browser-level security headers and Content Security Policy for the GitHub Pages frontend.
- Backup restoration, account recovery, incident response, retention enforcement, and operator-device security.
- Legal entity details, service classification, and the applicability of Australian privacy and health-record obligations.

## Recommended order of work

1. Review and design a bounded lifetime/revalidation policy for the health receiver WebSocket (F-01).
2. Plan authentication token lifecycle improvements as a separate, carefully tested project (F-02).
3. Confirm deployment topology and Redis configuration; require shared rate limiting before horizontal scaling (F-03).
4. Complete the operational and legal launch gates in `docs/privacy-controls-and-launch-gates.md` before inviting real users to submit health information.

## Review conclusion

The source contains useful security controls, but these three findings should remain visible in the engineering backlog. No sensitive workflow was changed in producing this report. A production security assessment still requires configuration evidence, operational log review, provider due diligence, and appropriately authorised testing.
