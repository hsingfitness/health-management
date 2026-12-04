# Deployment Guide

This guide separates completed code from account configuration and live
verification. The frontend is published; the production backend and database
must still be checked independently.

## Where things stand right now

| Piece                          | Status                                                          |
|---------------------------------|------------------------------------------------------------------|
| Frontend (this repo, root)      | ✅ **Already live** via GitHub Pages: `https://hsingfitness.github.io/health-management/` |
| Backend API (`backend/`)        | ✅ Code and deployment instructions ready. Live service status must be confirmed in Render. |
| Database                        | ✅ Existing Supabase project restored; six application tables inspected, RLS enabled, and direct browser-role table access revoked. Render connection still unverified. |
| Stripe (combined checkout)      | ⬜ Credentials and live checkout not verified. (The site's per-product Payment Links are separate from the backend's combined-cart checkout.) |
| Assessment reports               | ✅ Rule-based report generation is built in; no Gemini key needed. |

The Supabase database project has been restored and inspected. The remaining production work is to connect and verify the existing Render backend. Reuse existing resources; do not create duplicates.

## Step 1 — Supabase (database)

1. Reuse the existing `health-management` project (`fcmjcwiqsgffkuuobamd`, region `ap-northeast-1`); it has been restored and reports `ACTIVE_HEALTHY`. Do not create another project.
2. The six application tables (`users`, `products`, `categories`, `orders`, `reports`, `suppliers`) exist and match the backend models. The supplier table and security migration have been applied.
3. Direct table privileges for browser roles `anon` and `authenticated` have been revoked. The application uses FastAPI Bearer-token authentication and a private PostgreSQL connection; it does not currently use Supabase Auth. Do not create permissive browser policies or expose a privileged key.
4. When configuring Render, obtain the exact **Session pooler** URI from **Project Settings → Database → Connection string → URI**. Use the provider's current connection details.
5. Keep the URI private. Add it directly to Render's environment variables; never paste it into GitHub, source code, or this chat.

The six tables have RLS enabled. There are no direct browser-role policies because direct browser table access is intentionally disabled; FastAPI performs application authentication and authorization. Do not run `backend/schema.sql` manually.
## Step 2 — Render (backend API)

**First inspect the existing Render account/service. Do not create a second
backend service unless the existing one is confirmed absent.** The frontend
currently points to `https://health-management-llck.onrender.com/api`.

1. Open [Render](https://render.com) and find the service whose URL is
   `https://health-management-llck.onrender.com`.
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
   - `FRONTEND_ORIGINS` — `https://hsingfitness.github.io` (the API uses Bearer-token authentication, not cross-site cookies)
   - `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — see Step 3 (optional; skip for now if you just want login/reports working first)
5. Deploy or redeploy the intended service. Keep its existing URL if it is
   already the one used by the frontend.
6. Visit `https://health-management-llck.onrender.com/api/health` — it should return `{"status":"ok","database":"connected"}`. This verifies the API can query PostgreSQL, not just that the process is running.

Render's free tier spins down after inactivity — the first request after a
while can take 30–60 seconds. Normal, not a bug.

## Step 3 — Stripe (optional, for the combined-cart checkout endpoint)

1. [dashboard.stripe.com](https://dashboard.stripe.com) → Developers → API
   keys → copy the **secret key** → set as `STRIPE_SECRET_KEY` on Render.
2. Developers → Webhooks → **Add endpoint**:
   `https://health-management-llck.onrender.com/api/payments/webhook` (use the actual URL of the existing Render service if it differs),
   listening for `checkout.session.completed`. Copy the signing secret it
   gives you → set as `STRIPE_WEBHOOK_SECRET` on Render.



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

## Deployment completion status

Do not mark the whole platform as live merely because the frontend is
published. Confirm each component independently:

1. ✅ Frontend pages — GitHub Pages deployment succeeds.
2. ✅ Source code — saved in GitHub.
3. ⬜ Backend API — code and Render configuration exist; confirm the
   intended Render service is healthy.
4. ✅ Supabase project restored and database schema secured; ⬜ production database — set `DATABASE_URL` on the intended Render service and verify connectivity.
5. ⬜ Login and supplier CRM — test against the production database after
   the backend and database are connected.
6. ⬜ Combined-cart Stripe payments — optional until Stripe secrets and
   webhook are configured; existing per-product Payment Links are separate.
7. ✅ Rule-based health report generation — implemented in the application.
8. ⬜ End-to-end production deployment — mark complete only after the
   production checks in Step 5 pass.


## Marketplace Stripe Price IDs

Marketplace checkout requires `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_PRICE_<PRODUCT_ID_WITH_UNDERSCORES_IN_UPPERCASE>` for each product (for example `STRIPE_PRICE_OMEGA_3_FISH_OIL`). The frontend never sends prices or Stripe Price IDs.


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


## Step 6 — Activate the Supplier CRM

The Supplier CRM is part of the existing backend and admin dashboard. It uses the same Supabase database and the existing login system.

1. Push the latest repository changes and let GitHub Pages deploy the updated `admin.html` and `js/admin.js`.
2. Redeploy the Render backend from the same `main` branch. The `suppliers` table is already created in Supabase and matches the backend model. Production startup refuses to run with SQLite, a default/short JWT secret, or wildcard CORS. The Render blueprint now specifies `/api/health` as its database-aware health check.
3. Confirm the Render service is healthy by opening `https://YOUR-BACKEND.onrender.com/api/health` and checking for `{"status":"ok","database":"connected"}`.
4. Create your own account through the website signup page. Then, in Supabase SQL Editor, promote that account to the initial super admin. Replace the email with the exact email used to sign up:

```sql
UPDATE public.users
SET role = 'super_admin', permissions = '{}'::json
WHERE email = 'YOUR-LOGIN-EMAIL';
```

5. Sign out and sign back in so the new role is loaded. Open `https://hsingfitness.github.io/health-management/admin.html`.
6. Open **Suppliers**. The super admin can preview and confirm CSV imports, add or edit supplier records, and archive records. Operator accounts need the `manage_suppliers` permission.
7. Download the CSV template from the Suppliers panel or use the research file at `phase1/supplier-prospects-australia-v1.csv`. Preview the file first. The importer skips duplicate and invalid rows and does not mark suppliers as verified.

**Before importing real leads:** take a database backup, review each source URL, and confirm that public contact channels are current. A CRM record is a research lead, not proof of manufacturing capability, licence status, product quality, or regulatory compliance.

### Supplier CRM verification

- Backend endpoints are under `/api/admin/suppliers` and require the `manage_suppliers` permission, except CSV import confirmation and archive actions, which require a super admin.
- The preview endpoint is read-only. Import confirmation rechecks duplicate records on the server.
- Imported records default to `unverified` and `researching`.
- Do not enter customer health information or private personal contact details in this CRM.


### Health checks

Render is configured to use `/api/health` as its health-check path. This endpoint executes `SELECT 1` against PostgreSQL and returns `{"status":"ok","database":"connected"}` only when the database connection is working. The root `/` endpoint remains a lightweight process check.
