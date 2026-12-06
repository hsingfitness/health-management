# Deployment Guide

This guide describes the current architecture and separates deployed code
from configuration and end-to-end verification. Reuse the existing services;
do not create duplicates.

## Current status (checked 5 December 2026)

| Component | Current status |
|---|---|
| Frontend | GitHub Pages site verified at `https://hsingfitness.github.io/health-management/`; the latest Pages build and deployment completed successfully. |
| Backend | Existing Render service is **live** on the latest backend commit. One instance, free plan, root directory `backend`. |
| Database | Existing Supabase project is used by the backend. Browser-role direct table access is disabled. Detailed health submissions are not stored as patient-history records. Production DB connectivity still needs a successful `/api/health` check. |
| Health intake | One-off submission through an authenticated, in-memory relay to the connected super-admin browser; no database queue or persistent medical-history table. |
| Stripe | Server-side Checkout Sessions and webhook verification are implemented. End-to-end payment settlement has not been verified. |
| Product catalogue | 23 catalogue entries are currently inactive and have no Stripe Price IDs. Do not activate or sell them yet. |
| Assessment plans | Current backend prices are USD $200 for Member and USD $100 for VIP. The currency and tier-price relationship require business confirmation before sale. |

The current Render service is `https://health-management-llck.onrender.com`.
Its latest confirmed live deploy uses commit
`ba93f7da1294e64b66d01ffb317d5d6211b218ec`.

## Step 1 — Supabase (database)

1. Reuse the existing `health-management` project (`fcmjcwiqsgffkuuobamd`, region `ap-northeast-1`); it has been restored and reports `ACTIVE_HEALTHY`. Do not create another project.
2. The application uses commerce and supplier tables such as `users`, `products`, `categories`, `orders`, `suppliers`, `supplier_products`, `supplier_offers`, and supplier purchase orders. The legacy `public.reports` patient-history table was removed after confirming it contained no rows. Do not recreate it. Health submissions are transiently relayed to the connected operator browser instead.
3. Direct table privileges for browser roles `anon` and `authenticated` have been revoked. The application uses FastAPI Bearer-token authentication and a private PostgreSQL connection; it does not currently use Supabase Auth. Do not create permissive browser policies or expose a privileged key.
4. When configuring Render, obtain the exact **Session pooler** URI from **Project Settings → Database → Connection string → URI**. Use the provider's current connection details.
5. Keep the URI private. Add it directly to Render's environment variables; never paste it into GitHub, source code, or this chat.

Application tables have RLS enabled. There are no direct browser-role policies because direct browser table access is intentionally disabled; FastAPI performs application authentication and authorization. Do not run `backend/schema.sql` manually.
## Step 2 — Render (backend API)

**First inspect the existing Render account/service. Do not create a second
backend service unless the existing one is confirmed absent.** The frontend
currently points to `https://health-management-llck.onrender.com/api`.

1. Open [Render](https://render.com) and inspect the existing service whose
   URL is `https://health-management-llck.onrender.com`. It is already
   deployed; do not create a second service.
2. If it exists, open that service and check its **Root Directory** is
   `backend`, its build command is `pip install -r requirements.txt`, and
   its start command is `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. If that service does not exist, create the web service from this repo
   using the settings above. The included `backend/render.yaml` is a
   reference for the service configuration; do not deploy it as a second
   service if the existing API is already the intended one.
4. Add or confirm these environment variables on the intended service:
   - `APP_ENV` — `production` (enables startup checks that block SQLite, weak JWT secrets, and wildcard CORS)
   - `DATABASE_URL` — the Supabase PostgreSQL Session pooler connection string from Step 1
   - `JWT_SECRET` — a long random value generated locally (for example, `openssl rand -hex 32`)
   - `FRONTEND_ORIGINS` — `https://hsingfitness.github.io` (origin only; used for CORS)
   - `FRONTEND_BASE_URL` — `https://hsingfitness.github.io/health-management` (full site URL including the GitHub Pages repository path; used for Stripe return redirects)
   - `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — see Step 3 (optional; skip for now if you just want login/reports working first)
5. The current service auto-deploys from `main` when backend files change.
   Do not trigger a duplicate deployment after a commit has already started one.
6. Visit `https://health-management-llck.onrender.com/api/health`. It should
   return `{"status":"ok","database":"connected"}`. The endpoint exists in
   the API, but Render's current `healthCheckPath` setting is blank, so this
   manual request is required to verify database connectivity.

Render's free tier spins down after inactivity — the first request after a
while can take 30–60 seconds. Normal, not a bug.

## Step 3 — Stripe (optional, for the combined-cart checkout endpoint)

1. Keep Stripe in **test mode** until a complete test purchase and webhook
   settlement have been verified. Set `STRIPE_SECRET_KEY` directly in the
   existing Render service's environment settings; never place it in source
   code or this repository.
2. Configure the webhook endpoint:
   `https://health-management-llck.onrender.com/api/payments/webhook`
   with events `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`. Store its signing secret as
   `STRIPE_WEBHOOK_SECRET` in Render.
3. The backend uses server-side Checkout Sessions. Stripe success and cancel
   redirects are built from `FRONTEND_BASE_URL`, not `FRONTEND_ORIGINS`, so
   the `/health-management` GitHub Pages path is preserved. Marketplace Stripe Price
   IDs are stored in each product's database field `stripe_price_id`;
   separate Stripe Payment Links are not required by this checkout flow.
4. Do not create catalogue prices until GST treatment is confirmed and the
   individual product has passed supplier, identity, fulfilment and
   Australian regulatory checks.



## Step 4 — Confirm the frontend API address

The current `js/auth.js` already points to:

```js
const API_BASE = "https://health-management-llck.onrender.com/api";
```

Do not replace this with the example URL above. First confirm that this is
the Render service you intend to use and that `/api/health` returns `{"status":"ok","database":"connected"}`. If Render gives you a different service URL,
update `API_BASE` to that service's `/api` address, then commit and push.
GitHub Pages will publish the frontend change automatically.

## Step 5 — Test it end to end

On the live site:
1. Sign up for an account → should succeed and show the account menu in
   the nav.
2. Visit a Fitness page while logged out (in an incognito window) → should
   redirect to login, then land back on that page after signing in.
3. Go to Assessment, describe a symptom, click **Get Free Basic Analysis**
   → should return a rule-based wellness summary within a few seconds.
4. If Stripe is configured: add items to the cart and test checkout.

If anything fails, check the Render service's **Logs** tab first — most
issues at this stage are a missing/mistyped environment variable.

## Database access security audit (4 December 2026)

A read-only audit of the existing Supabase project confirmed:

- All eight application tables in the `public` schema have Row Level
  Security enabled.
- No direct table grants were found for `anon`, `authenticated`, or
  `PUBLIC`; no RLS policies are currently defined.
- The backend is the intended application access path. Do not add browser
  role grants or broad RLS policies without redesigning and testing the
  access model.
- The only public-schema `SECURITY DEFINER` function found was the
  `rls_auto_enable` event trigger. Its execute ACL is restricted to
  `postgres` and `service_role`, and its function search path is fixed to
  `pg_catalog`.

This confirms the current database is not directly exposed to browser roles
through table grants. It does not replace an application-level authorization
review, credential review, backup review or production connectivity test.

## Marketplace product payment readiness

The current checkout reads the Stripe Price ID from
`products.stripe_price_id`; it does **not** read per-product
`STRIPE_PRICE_...` environment variables. The server verifies that each
Stripe Price is active, one-time, AUD-denominated, and exactly matches the
catalogue amount before creating Checkout.

Current catalogue audit:
- 23 products exist.
- All 23 are inactive.
- All 23 have no Stripe Price ID.
- All 23 are therefore unavailable for purchase.
- Stripe Payment Links are not required by the current server-side checkout.

Before creating a Stripe Price for any product:
1. Confirm GST registration and whether displayed prices include GST.
2. Verify the exact product, supplier, brand/model/formulation and pack size.
3. Complete the applicable Australian therapeutic-goods, medical-device,
   food or consumer-law checks.
4. Confirm stock, fulfilment, shipping, returns and the final AUD retail price.
5. Create a **one-time AUD** Stripe Price in test mode, save its ID to
   `products.stripe_price_id`, test checkout and webhook settlement, and
   only then consider activating that individual product.

## Step 6 — Supplier CRM

The Supplier CRM is part of the existing backend and admin dashboard. It
uses the same Supabase database and existing login system.

1. Open `https://hsingfitness.github.io/health-management/admin.html`.
2. The super-admin can preview and confirm CSV imports, add or edit supplier
   records, and archive records. Operator accounts need the
   `manage_suppliers` permission.
3. Download the CSV template from the Suppliers panel or use
   `phase1/supplier-prospects-australia-v1.csv`. Preview the file first.
   Imported records default to unverified; import is not proof of supplier
   legitimacy, manufacturing capability, licence status, product quality
   or regulatory compliance.
4. Before importing real leads, take a database backup, review each source
   URL, and confirm public business contact channels are current.
5. Do not enter customer health information or private personal contact
   details in this CRM.

### Supplier CRM verification

- Supplier endpoints are under `/api/admin/suppliers` and require the
  `manage_suppliers` permission, except CSV import confirmation and archive
  actions, which require a super admin.
- The preview endpoint is read-only. Import confirmation rechecks duplicate
  records on the server.
- Imported records default to `unverified` and `researching`.

## Deployment completion status

Do not describe the entire platform as fully operational until each layer
has been independently verified:

1. ✅ Backend code deployed to the existing Render service.
2. ⬜ Production database connectivity — verify `/api/health` returns
   `{"status":"ok","database":"connected"}`.
3. ⬜ Authentication, account flows and supplier CRM — complete production
   tests against the connected database.
4. ⬜ Health intake — test with the super-admin receiver connected, explicit
   consent, successful local encrypted-file download and local decryption.
   The operator must keep the admin receiver open; offline submissions fail
   rather than being queued.
5. ⬜ Stripe — confirm Render secrets are configured without exposing them,
   complete a test checkout, and verify webhook settlement and order status.
6. ⬜ Marketplace — all 23 products remain inactive until each product
   passes the readiness gates above.
7. ⬜ Assessment plans — confirm the intended currency and Member/VIP price
   relationship before accepting payment.
8. ⬜ Frontend live verification — confirm the public GitHub Pages site
   displays the latest source changes.



### Health checks

The API endpoint `/api/health` executes `SELECT 1` against PostgreSQL and
returns `{"status":"ok","database":"connected"}` only when the database
connection works. The root `/` endpoint is only a lightweight process
check. As of the latest Render service inspection, the service's
`healthCheckPath` setting is blank; do not assume Render is monitoring
database connectivity until that setting is configured and verified.


## Education paid membership (December 2026)

Education is a separate recurring membership. It does not reuse the one-off
assessment `users.plan` field and does not change Marketplace checkout.

- Public GitHub Pages files contain only access shells. Full Education and
  Fitness page HTML is stored in Supabase's private `private.education_content`
  schema and returned by the API only after an active-membership check.
- `public.education_memberships` stores Stripe customer/subscription IDs,
  status, paid-through date, cancellation-at-period-end and a payment-risk flag.
  Browser roles have no table grants; RLS is enabled.
- Add `EDUCATION_STRIPE_PRICE_ID` to the existing Render service. It must be an
  active recurring AUD Stripe Price, not a Payment Link or one-time Price.
  Checkout remains disabled until both `STRIPE_SECRET_KEY` and this Price ID
  are configured.
- Configure the existing webhook endpoint
  `https://health-management-llck.onrender.com/api/payments/webhook` for
  `checkout.session.completed`, `customer.subscription.created`,
  `customer.subscription.updated`, `customer.subscription.deleted`,
  `invoice.paid`, `invoice.payment_failed`, `charge.dispute.created`,
  `charge.refunded`, and `radar.early_fraud_warning.created`.
  Keep its signing secret in `STRIPE_WEBHOOK_SECRET`.
- Configure Stripe Customer Portal in the Dashboard before members use
  self-service subscription management.
- Confirm Australian GST registration and tax treatment before selling.
  Automatic tax is deliberately not enabled because the applicable
  registration and product tax classification must be verified first.
- Supabase migrations `20261206082319` and `20261206082410` are applied to
  the existing project. The five current page bodies and their zh/ja/ko
  translations are stored in the private content table.

Important limitation: these pages were previously published in a public
GitHub repository. Replacing the current files prevents future direct access
through the live site and API without membership, but cannot retract copies,
browser/search-engine caches, or content in earlier public Git history.
