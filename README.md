# Health Management

Health Management is an evidence-informed health education and wellness platform. It helps people understand how nutrition, sleep, movement, recovery, and everyday environments interact as parts of a connected human system.

The platform combines educational content, one-off wellness information submissions, user accounts, and an online marketplace. It is not a medical service and does not diagnose, prescribe, or replace care from a qualified health professional.

## Product principles

- **Systems thinking:** explain health through interacting systems and everyday inputs, not isolated tips.
- **Practical education:** make scientific ideas understandable and actionable without overstating evidence.
- **Privacy by design:** collect only the information needed for a clearly described purpose; explain the handling of every submission before consent.
- **Security by default:** protect accounts, checkout, administrative functions, and personal information.
- **Transparent commerce:** verify product identity, supplier, claims, availability, and fulfilment before activating a listing.

## Main website areas

- **Home:** introduces the connected-systems approach and the one-off information pathway.
- **Wellness submissions:** structured one-off information requests, with consent and privacy notices.
- **Marketplace:** physical products and digital educational content, with account-aware checkout.
- **Fitness education:** strength, movement control, and power.
- **Account and administration:** authentication, customer access, and restricted administrative tools.
- **Legal information:** privacy policy, terms of service, and health-information disclaimer.

## Architecture

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | HTML, CSS, JavaScript; GitHub Pages | Public website, account-facing pages, education, and marketplace UI |
| API | Python, FastAPI; Render | Authentication, business rules, submissions, catalogue, orders, and payment integration |
| Database | Supabase PostgreSQL | Persistent application records |
| Payments | Stripe | Checkout and payment lifecycle |
| Shared rate limiting | Render Key Value (Valkey/Redis-compatible) | Shared request counters across backend instances |

### Production endpoints

- Frontend: https://hsingfitness.github.io/health-management/
- Backend: https://health-management-llck.onrender.com
- API health check: https://health-management-llck.onrender.com/api/health

The backend is deployed from the `backend/` directory on the `main` branch.

## Local development

### Backend

1. Change into `backend/`.
2. Create and activate a Python virtual environment.
3. Install pinned dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Configure local environment variables in an untracked `.env` file. Never commit secrets.
5. Start the API:

   ```bash
   uvicorn app.main:app --reload
   ```

6. Run backend tests:

   ```bash
   pytest
   ```

The backend defaults to a local SQLite database for development. Production must use the configured PostgreSQL database and unique secrets.

### Frontend

The frontend is a static site. Serve the repository root with a local HTTP server rather than opening pages directly with `file://`, so relative paths and API requests behave as expected.

For local frontend-to-backend integration:

1. Start the backend on `http://127.0.0.1:8000`.
2. In the local, uncommitted development copy of `js/auth.js`, temporarily change `API_BASE` from the production URL to `http://127.0.0.1:8000/api`. The assessment and admin scripts reuse this shared value.
3. Set the backend's local `.env` value `FRONTEND_ORIGINS` to the exact origin used by the local frontend server (for example, `http://127.0.0.1:5500`). Do not use a wildcard in production.
4. Reload the local frontend and verify browser developer tools show successful API requests without CORS errors.
5. Before committing or deploying, restore the production `API_BASE` value and confirm that no local-only configuration or secrets are staged.

Do not point a local frontend at the production database for routine development or testing.

## Important backend configuration

Production configuration is supplied through the Render service environment. Do not place credentials in frontend JavaScript, source control, screenshots, or public issue reports.

| Variable | Purpose |
|---|---|
| `APP_ENV` | Set to `production` for production validation |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Unique, randomly generated signing secret (at least 32 characters) |
| `FRONTEND_ORIGINS` | Exact trusted frontend origin(s), not a wildcard |
| `FRONTEND_BASE_URL` | Full HTTPS frontend URL, including the GitHub Pages project path |
| `RATE_LIMIT_REDIS_URL` | Internal Render Key Value URL for shared rate limiting |
| `STRIPE_SECRET_KEY` | Server-side Stripe secret |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signature secret |
| `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD` | Server-side Gmail SMTP sender credentials for contact enquiries and encrypted submission attachments |
| `CUSTOMER_SUBMISSIONS_EMAIL` | Destination inbox for contact enquiries and browser-encrypted health-submission attachments |

Never print or expose the values of secrets when diagnosing configuration. Report only whether a setting is present and valid.

## Security and launch checklist

- [ ] Confirm production environment variables and trusted frontend origins.
- [ ] Connect and verify a production-appropriate shared Key Value instance for `RATE_LIMIT_REDIS_URL`.
- [ ] Verify rate limits return HTTP 429 with a `Retry-After` header when thresholds are exceeded.
- [ ] Verify the API returns a controlled 503 if the configured shared limiter is unavailable.
- [ ] Review authentication, account recovery, authorization, and administrative access.
- [ ] Verify checkout return URLs never contain bearer tokens.
- [ ] Test Stripe checkout and webhook signature handling in test mode before any live payment.
- [ ] Verify order ownership and digital-content access controls.
- [ ] Audit database Row Level Security and access policies.
- [ ] Verify supplier identity, product details, claims, stock, shipping, returns, and applicable Australian requirements before activating products.
- [ ] Review privacy, consent, terms, and health-information disclaimers.
- [ ] Run backend tests and frontend checks; inspect production logs after deployment.

### One-off health submission end-to-end acceptance test

The health submission endpoint depends on an online, authenticated super-admin browser receiver; API health alone does not prove that submissions can be accepted. Before enabling public submissions:

1. Sign in to the admin dashboard using the designated super-admin account over HTTPS.
2. Confirm the local health inbox reports **Connected — ready to receive**; the browser uses a secure WebSocket (WSS) to the HTTPS API.
3. Use a dedicated test submission containing synthetic data only (never a real person's symptoms, identity, or medical history).
4. Confirm the receiver encrypts the submission in the browser using AES-256-GCM and a strong, unique passphrase.
5. Where supported, save through the browser's secure file-save picker; the application sends its saved acknowledgement only after the file write is closed successfully. In browsers without the File System Access API, the operator must manually save both encrypted copies and explicitly confirm that both are saved.
6. Confirm the patient-facing request succeeds only after that acknowledgement. If the receiver is offline, disconnects, or does not confirm within 120 seconds, the request must fail rather than report success.
7. Confirm temporary plaintext is held only in browser memory, cleared after encryption, and the inbox item is removed after the 120-second handling window. The backend keeps only an in-memory acknowledgement waiter and removes it on success, timeout, or disconnect.
8. Verify that no health submission has been added to application database tables, logs, analytics, localStorage, or sessionStorage. The intended design is an ephemeral relay and operator-managed encrypted file, not a server-side health-history store.
9. Document who is responsible for the encrypted files, access to the decryption passphrase, encrypted backups, retention periods, and secure deletion when records are no longer legally or operationally required.

The acknowledgement confirms a completed browser file write where the secure file-save API is available. In fallback browsers, it records the operator's explicit confirmation; neither mechanism independently proves that a later backup exists or that the file can be decrypted. Test recovery from a backup before relying on it.

Public frontend and API traffic must use HTTPS; the admin receiver must use WSS. GitHub Pages and Render provide managed TLS termination, and the API advertises HSTS in production. No AWS backup service is configured by this change. Keep the optional AWS-based off-site backup workflow disabled unless the owner explicitly chooses to configure AWS.

A deployment being live does not mean the platform is ready to accept public health submissions or live payments. Launch readiness requires the checks above to pass.

For the operator's encrypted-file backup and retention procedure, see [Health submission handling, backup, and retention](docs/health-submission-handling-backup-retention.md).

Operational documents:
- [Health submission handling, backup, and retention](docs/health-submission-handling-backup-retention.md)
- [Health information retention policy template and restore testing](docs/health-information-retention-policy-template.md)

Synthetic backup restore test: run `node tools/create-health-backup-test-file.js`, then use the offline decryptor at `tools/local-health-decrypt.html` to verify the generated file.

## Health information boundary

Content on this website is general education and wellness information. It is not a diagnosis, personalised medical treatment, or emergency service. Users with medical concerns should consult an appropriately qualified healthcare professional. In Australia, call **000** for an emergency.

## Repository workflow

- Make changes on a focused feature or documentation branch.
- Add or update automated tests for behaviour changes.
- Open a pull request against `main`.
- Review the diff and CI results before merging.
- Confirm the relevant deployment is live and verify the changed behaviour after merge.

