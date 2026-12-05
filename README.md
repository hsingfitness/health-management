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
| `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD` | Optional contact-form email integration |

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

A deployment being live does not mean the platform is ready to accept public health submissions or live payments. Launch readiness requires the checks above to pass.

## Health information boundary

Content on this website is general education and wellness information. It is not a diagnosis, personalised medical treatment, or emergency service. Users with medical concerns should consult an appropriately qualified healthcare professional. In Australia, call **000** for an emergency.

## Repository workflow

- Make changes on a focused feature or documentation branch.
- Add or update automated tests for behaviour changes.
- Open a pull request against `main`.
- Review the diff and CI results before merging.
- Confirm the relevant deployment is live and verify the changed behaviour after merge.

