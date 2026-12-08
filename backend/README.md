# Health Management API

FastAPI backend for the Health Management site. Currently provides
signup/login (JWT-based), Stripe checkout, and rule-based assessment report generation.

## Endpoints

| Method | Path             | Auth required | Description                          |
|--------|------------------|----------------|--------------------------------------|
| GET    | `/`              | no             | Health check                         |
| POST   | `/api/auth/signup` | no           | Create an account, returns a token   |
| POST   | `/api/auth/login`  | no           | Log in, returns a token              |
| GET    | `/api/auth/me`     | yes (Bearer) | Return the current user              |
| GET    | `/api/status` | super admin | Return the effective `app_environment` string and boolean integration-configuration flags; never returns secret values |
| POST   | `/api/payments/create-checkout-session` | optional | Create a Stripe Checkout Session for the cart; returns a `checkout_url` to redirect to. Works for guests too — attaches the order to the logged-in user if a token is sent. |
| POST   | `/api/payments/webhook` | no (Stripe-signed) | Stripe calls this when a payment completes; marks the matching order as `paid`. |
| GET    | `/api/payments/orders` | yes (Bearer) | List the current user's past orders. |
| POST   | `/api/reports/generate` | optional | Generate a rule-based wellness response and relay the one-off submission to the connected super-admin browser; the report is not persisted. |
| GET    | `/api/reports` | no | Disabled; returns HTTP 410 because report history is not stored. |
| GET    | `/api/admin/suppliers` | yes + `manage_suppliers` | List and filter supplier CRM records. |
| POST   | `/api/admin/suppliers` | yes + `manage_suppliers` | Create a supplier record. |
| GET    | `/api/admin/suppliers/{id}` | yes + `manage_suppliers` | Read one active supplier record. |
| PATCH  | `/api/admin/suppliers/{id}` | yes + `manage_suppliers` | Update supplier research and contact status. |
| POST   | `/api/admin/suppliers/{id}/archive` | super admin | Soft-archive a supplier record.

`signup` and `login` both return:
```json
{
  "access_token": "...",
  "token_type": "bearer",
  "user": { "name": "...", "email": "..." }
}
```
This matches what `js/auth.js` in the frontend already expects.

## Assessment safety boundary

The assessment endpoint is a simple keyword-based wellness summary, not a
clinical triage system, diagnostic tool, or validated risk model. It must not
label unmatched symptoms as "low risk": an unmatched description is returned
as "Not assessed", with an explicit warning that no keyword match does not
rule out illness. Matched terms are only prompts for seeking professional
review; they do not determine medical severity. The paid tier does not use a
validated clinical model or AI model. Do not market this feature as medical
risk prediction, diagnosis, or personalised clinical assessment.
All assessment submissions are one-off. The backend relays the submitted information in memory to the connected super-admin browser for encrypted local download; it does not save health answers or report history in the application database. The receiver must be online, and a submission fails rather than being queued when it is unavailable.

## Health-intake transport, acknowledgement, and retention

- Public frontend and API endpoints use HTTPS. GitHub Pages and Render provide managed TLS certificates/termination; the admin browser connects to the receiver using WSS. Production API responses advertise HSTS.
- The relay is memory-only. It does not place health answers in a database queue, disk spool, localStorage, or sessionStorage.
- The server waits up to 120 seconds for an explicit `saved` acknowledgement. A generic delivery or download-start event is not accepted as confirmation.
- On browsers that support the File System Access API, the receiver acknowledges only after the encrypted file write has closed successfully. Other browsers initiate an encrypted download and require the operator to save a second copy manually and confirm both copies.
- Plaintext references are cleared from the receiver page after encryption. Unhandled inbox entries expire after 120 seconds; the server removes pending acknowledgement state on success, timeout, or disconnect.
- The saved file is encrypted in the browser with AES-256-GCM. Keep its passphrase separate from the file and do not send the passphrase by email alongside the attachment.
- The operator is responsible for access control, encrypted backups, periodic restore/decryption tests, and a documented retention/deletion schedule. Do not automatically delete a record that must be retained under the operator's applicable legal or professional obligations. Whether a submission is a regulated medical record depends on the service being provided and the operator's role; obtain appropriate Australian privacy/health-records advice before public clinical use.
- This change does not configure AWS or any other off-site backup provider. The repository's optional AWS backup workflow remains disabled unless explicitly enabled and configured by the owner. Do not enable it for this project without a separate decision.

## Local development

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # defaults to a local SQLite file, no Supabase needed yet
uvicorn app.main:app --reload
```

Visit `http://localhost:8000/docs` for interactive API docs (Swagger UI) —
useful for testing signup/login without touching the frontend at all.

## Setting up Supabase (Postgres)

1. Reuse the existing `health-management` Supabase project; it is already restored and healthy. Do not create a duplicate.
2. Go to **Project Settings → Database → Connection string → URI**. Copy it —
   this is your `DATABASE_URL`. Use the **Session pooler** connection string
   if deploying to Render (Render's free tier works better with pooled
   connections than a direct connection).
3. The existing application schema has been inspected and the `suppliers` table is now present. The applied schema/security migration is tracked in `migrations/`.
4. The app uses FastAPI's own signed Bearer tokens, not Supabase Auth. Browser roles `anon` and `authenticated` have no direct table privileges; the browser must call FastAPI, which connects through a private PostgreSQL Session Pooler URI and performs authorization checks. Never expose `DATABASE_URL` or a privileged database key.
5. Set `DATABASE_URL` as a private environment variable on the Render backend.

## Shared rate limiting

Public endpoints can use a shared Redis-compatible Redis/Valkey store. Set
`RATE_LIMIT_REDIS_URL` to the Render Key Value **internal** connection URL
(or a protected Redis URL for local development). The backend uses atomic
Redis counters with fixed windows:

| Endpoint | Limit |
|---|---:|
| `POST /api/auth/signup` | 5 requests per hour per client IP |
| `POST /api/auth/login` | 10 requests per 15 minutes per client IP, plus 5 per 15 minutes per HMAC-hashed account identifier |
| `POST /api/reports/generate` | 10 requests per hour per client IP |
| `POST /api/payments/create-checkout-session` | 5 requests per 15 minutes per client IP |
| `POST /api/contact` | 3 requests per hour per client IP |
| WebSocket receiver authentication | 10 attempts per 15 minutes per client IP |

The Redis key contains an HMAC digest of the client address or account identifier,
not the raw value. Login also has a per-account limit using an HMAC of the
normalised email address. Passwords, symptom descriptions, and request bodies
are never used in rate-limit keys. A rejected request returns HTTP 429 and a
`Retry-After` header. If Redis is configured but unavailable, protected
requests fail closed with HTTP 503. If `RATE_LIMIT_REDIS_URL` is absent,
rate limiting is disabled; the super-admin `/api/status` response reports
`rate_limit_configured: false`. Do not treat the live service as protected
until a shared store is configured and this status is true.

Use the internal Render Key Value URL, keep external access disabled, and
restrict its access to the Render private network. The app deliberately uses
the connection address supplied by the ASGI server rather than trusting an
arbitrary client-supplied `X-Forwarded-For` header. Verify the observed client
address behind the production proxy before launch; if proxy configuration is
changed, only trust forwarding headers from explicitly trusted proxy hops.

## Setting up Stripe

1. Create a Stripe account, grab your **secret key** from the Stripe Dashboard
   (Developers → API keys). Set it as `STRIPE_SECRET_KEY`.
2. Once deployed, register a webhook endpoint in the Stripe Dashboard
   pointing at `https://your-api.onrender.com/api/payments/webhook`,
   listening for the `checkout.session.completed` event. Stripe will give
   you a signing secret — set that as `STRIPE_WEBHOOK_SECRET`.
3. Set `FRONTEND_ORIGINS` to the exact website origin (not `*`) for CORS.
4. Set `FRONTEND_BASE_URL` to the full public website URL, including any
   GitHub Pages repository path. For this project use
   `https://hsingfitness.github.io/health-management`. Stripe success/cancel
   redirects use this full base URL, while CORS uses only the origin.

The frontend cart drawer now calls `POST /api/payments/create-checkout-session`
with `{ "type": "marketplace", "items": [{ "product_id": "omega-3-fish-oil", "quantity": 2 }] }`.
The backend validates active products, server-side prices, and configured
Stripe Price IDs, then creates one combined Checkout Session for the whole cart.

## Deploying to Render

The simplest path is the manual one below. (There's also a `render.yaml` in
this folder for Render's Blueprint flow, if you'd rather point Render at
that directly — Render's Blueprint UI lets you specify a custom file path,
in which case use `backend/render.yaml`.)

1. The repository is already connected to the existing Render service. Reuse that service; do not create a duplicate.
2. In the existing Render service, confirm the repository and set the **Root Directory** to `backend`.
3. Set the **Root Directory** to `backend`.
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   (Render sets `$PORT` automatically.)
6. Add environment variables (from `.env.example`):
   - `APP_ENV=production`
   - `DATABASE_URL` — your Supabase connection string
   - `JWT_SECRET` — generate one with `openssl rand -hex 32`
   - `FRONTEND_ORIGINS` — your deployed frontend origin(s), comma-separated
     (e.g. `https://yourname.github.io`). Using `*` works for testing but
     should be locked down before going live.
   - `FRONTEND_BASE_URL` — the full deployed website URL, including the
     repository path for GitHub Pages (e.g. `https://yourname.github.io/your-repository`).
7. Deploy the existing service. Its previously configured URL is `https://health-management-llck.onrender.com`; verify the actual service URL in Render before changing frontend configuration.

## Connecting the frontend

The frontend currently targets `https://health-management-llck.onrender.com/api`. Do not change this URL unless the existing Render service's verified public URL changes.

Note: Render's free tier spins down after inactivity, so the first request
after a while can take 30–60 seconds to wake up. That's expected.


## Marketplace Stripe Price IDs

Marketplace checkout requires `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_PRICE_<PRODUCT_ID_WITH_UNDERSCORES_IN_UPPERCASE>` for each product (for example `STRIPE_PRICE_OMEGA_3_FISH_OIL`). New and seeded products are hidden by default. An administrator must explicitly activate a product after supplier/product review and Stripe configuration. The frontend never sends prices or Stripe Price IDs.


### Default marketplace product → Stripe Price ID mapping

| Product ID | Environment variable |
|---|---|
| `omega-3-fish-oil` | `STRIPE_PRICE_OMEGA_3_FISH_OIL` |
| `vitamin-d3-5000iu` | `STRIPE_PRICE_VITAMIN_D3_5000IU` |
| `zinc-selenium-complex` | `STRIPE_PRICE_ZINC_SELENIUM_COMPLEX` |
| `vegan-protein-blend` | `STRIPE_PRICE_VEGAN_PROTEIN_BLEND` |
| `magnesium-glycinate-400mg` | `STRIPE_PRICE_MAGNESIUM_GLYCINATE_400MG` |
| `organic-ashwagandha` | `STRIPE_PRICE_ORGANIC_ASHWAGANDHA` |
| `ginseng-root-extract` | `STRIPE_PRICE_GINSENG_ROOT_EXTRACT` |
| `turmeric-curcumin-95` | `STRIPE_PRICE_TURMERIC_CURCUMIN_95` |
| `milk-thistle-liver-support` | `STRIPE_PRICE_MILK_THISTLE_LIVER_SUPPORT` |
| `smart-blood-pressure-monitor` | `STRIPE_PRICE_SMART_BLOOD_PRESSURE_MONITOR` |
| `continuous-glucose-tracker` | `STRIPE_PRICE_CONTINUOUS_GLUCOSE_TRACKER` |
| `sleep-quality-sensor` | `STRIPE_PRICE_SLEEP_QUALITY_SENSOR` |
| `body-composition-scale` | `STRIPE_PRICE_BODY_COMPOSITION_SCALE` |
| `high-protein-chicken-bowl` | `STRIPE_PRICE_HIGH_PROTEIN_CHICKEN_BOWL` |
| `keto-meal-plan-weekly` | `STRIPE_PRICE_KETO_MEAL_PLAN_WEEKLY` |
| `organic-vegetable-box` | `STRIPE_PRICE_ORGANIC_VEGETABLE_BOX` |
| `low-sugar-dessert-pack` | `STRIPE_PRICE_LOW_SUGAR_DESSERT_PACK` |
| `aromatherapy-diffuser-kit` | `STRIPE_PRICE_AROMATHERAPY_DIFFUSER_KIT` |
| `sleep-sound-machine` | `STRIPE_PRICE_SLEEP_SOUND_MACHINE` |
| `guided-meditation-app-1yr` | `STRIPE_PRICE_GUIDED_MEDITATION_APP_1YR` |
| `stress-relief-journal-set` | `STRIPE_PRICE_STRESS_RELIEF_JOURNAL_SET` |


## Supplier CRM

The supplier CRM is an internal business-development tool, not a public marketplace endpoint. Its table exists in the current Supabase project and RLS is enabled. Direct table access is revoked for browser roles; the FastAPI backend is the only intended application data path. It stores public business contact channels, source URLs, supplier segment, product categories, verification status, contact status, follow-up notes, and a prioritisation score.

Operators must be explicitly granted `manage_suppliers` by a super admin. Only a super admin can archive records. Archived records remain in the database and are excluded from the normal list by default.

The CRM must contain business information only. Do not enter customer health data, private personal contact details, passwords, or other sensitive information. A fit score is an internal prioritisation aid, not a regulatory or quality certification. Verify product and therapeutic-goods claims separately before listing or advertising products.

Run backend tests locally:

```bash
cd backend
pytest -q
```


### CSV supplier import

- `POST /api/admin/suppliers/import/preview` accepts JSON `{"csv_text":"..."}` and returns row-level errors, warnings, duplicate candidates, and the normalised record that would be imported.
- `POST /api/admin/suppliers/import` accepts the same CSV text. It is restricted to super admins and rechecks duplicates immediately before inserting.
- Limits: 1 MB per file and 200 data rows. The CSV must include `company_name`.
- Duplicate checks compare normalised company names and website domains against active CRM records, and detect repeated company names within the same file.
- Duplicate and invalid rows are skipped. Import never marks a supplier as verified or rejected; every imported row starts as `unverified` and `researching`.
- Unrecognised segment labels fall back to `brand_owner` with a warning. Descriptive text in the CSV's `verification_status` column is retained as a note, not treated as proof of verification.
- The importer supports the current research CSV headers, including `public_contact_route`, `fit_reason`, and `verification_status`.

The browser dashboard shows the preview first. Only a super admin sees the confirmation action. The backend independently enforces the same permission; hiding the button is not treated as security.


## Healthy Kids World: paid videos and PDF resources

Healthy Kids World uses the existing one-time Marketplace checkout and a separate private-file library. It does not use the recurring Education membership.

### Required server configuration

Set these in the Render backend service environment (never in frontend JavaScript):

- `SUPABASE_URL`: the Supabase project URL.
- `SUPABASE_SECRET_KEY`: a server-side Supabase secret key. The legacy `SUPABASE_SERVICE_ROLE_KEY` variable is also accepted as a fallback.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`: Stripe's server-side secret and webhook signing secret. Both are required before a digital product can be activated.

The private bucket `hkw-private` is created by migration `20261207132057_create_healthy_kids_private_digital_assets.sql`. It is not public and allows PDF, MP4, WebM and QuickTime video files up to 500 MB. Do not add public read policies to this bucket.

The Stripe webhook endpoint must receive `charge.refunded` as well as the existing Checkout Session events. A full refund changes the order to `refunded`, which removes its learning-library entitlement.

### Publishing a learning product

1. In **Admin Dashboard → Products**, create a product with category **Healthy Kids World** and content type `digital_video`, `digital_pdf` or `digital_bundle`. Leave it inactive.
2. Set the intended price in AUD and use the super-admin Stripe price sync after confirming the catalogue prices are correct.
3. Open **Learning Asset Manager** from the signed-in account menu. Upload the PDF or video. Large files use resumable TUS uploads.
4. Return to the product editor and activate the product. The API refuses publication until the required private asset types are registered (a bundle needs both a video and a PDF).
5. The active product appears on `healthy-kids-world-store.html`. Customers sign in, pay once through Stripe, and find their resources in **My Learning Library**.

### Access model

The backend grants a short-lived signed Storage URL only after checking that the signed-in customer owns a paid order containing that product. PDF links expire after 5 minutes; video links expire after 30 minutes. The browser never receives the Supabase server secret. The library lists purchased assets, not raw storage paths.

A signed URL already issued can remain usable until it expires (and may be subject to CDN/browser caching). Refunds block new access links; they cannot retract a file already downloaded or a video already captured by a customer.
