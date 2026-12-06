# Deploy Health Management API to Azure Australia East

This guide deploys the existing FastAPI backend to Sydney-region infrastructure while leaving GitHub Pages and the current Supabase project unchanged.

## Scope

- GitHub Pages continues to host the public website.
- Azure App Service Linux in Australia East receives API requests and hosts the WebSocket relay.
- Existing Supabase remains in Tokyo for the current application database and account authentication. Health-assessment payloads must not be written to that database.
- The operator's authenticated admin browser remains the live receiver and downloads encrypted health-submission files locally.
- Render remains available until the Azure deployment has passed all acceptance tests.

## Important runtime constraint

The health receiver and pending acknowledgements are held in process memory in `app/routers/reports.py`. For the current implementation:

- Use exactly one App Service instance.
- Use exactly one Uvicorn worker.
- Do not enable autoscale, deployment slots receiving traffic simultaneously, or multiple replicas.
- A restart or disconnect may interrupt an in-flight submission. The API must fail visibly rather than persist or queue health data.

Azure App Service Linux supports WebSockets. Its Python 3.12 runtime needs an explicit startup command for this FastAPI application.

## 1. Create the Azure resources

First sign in and select the correct Azure subscription:

```bash
az login
az account show
```

Create the resource group and single-instance Basic plan in Australia East:

```bash
az group create --name rg-health-management-sydney --location australiaeast

az appservice plan create \
  --name asp-health-management-sydney \
  --resource-group rg-health-management-sydney \
  --location australiaeast \
  --sku B1 \
  --is-linux
```

Choose a globally unique Web App name (for example, a unique name ending in `-sydney`):

```bash
az webapp create \
  --resource-group rg-health-management-sydney \
  --plan asp-health-management-sydney \
  --name <YOUR_GLOBALLY_UNIQUE_APP_NAME> \
  --runtime "PYTHON:3.12"
```

Check the live price for the selected subscription and region before creating the plan. Basic B1 is a paid plan and incurs recurring charges.

## 2. Configure the application

Set the Python startup command and required non-secret settings:

```bash
az webapp config set \
  --resource-group rg-health-management-sydney \
  --name <YOUR_GLOBALLY_UNIQUE_APP_NAME> \
  --startup-file "python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1"

az webapp config appsettings set \
  --resource-group rg-health-management-sydney \
  --name <YOUR_GLOBALLY_UNIQUE_APP_NAME> \
  --settings \
    APP_ENV=production \
    FRONTEND_ORIGINS=https://hsingfitness.github.io \
    FRONTEND_BASE_URL=https://hsingfitness.github.io/health-management \
    SCM_DO_BUILD_DURING_DEPLOYMENT=true
```

In Azure Portal → App Service → Settings → Environment variables, securely configure the same production values currently required by the Render backend. At minimum:

- `DATABASE_URL` — existing Supabase connection string (keep private; do not paste into GitHub).
- `JWT_SECRET` — existing production signing secret, at least 32 characters.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` — copy only if the existing payment API is being moved and tested as part of the cutover.
- `EDUCATION_STRIPE_PRICE_ID` — preserve the existing configured value if Education subscriptions are in use.
- `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` — preserve only if the existing contact form should continue forwarding to Gmail.
- `RATE_LIMIT_REDIS_URL` — optional; without it, the application uses its bounded per-process rate limiter. With one instance this is not a distributed limiter requirement.

Never commit secret values, connection strings, access tokens or app passwords to the repository or a deployment workflow.

The backend's `/api/health` endpoint checks the API and its existing database connection. The database remains in Tokyo in this limited migration; this is not an Australia-only database architecture.

## 3. Deploy the backend

From the repository root, package the contents of `backend/` at the ZIP root:

```bash
cd backend
zip -r ../health-management-backend.zip . \
  -x "*/__pycache__/*" "*.pyc" ".pytest_cache/*" "report_safety_test.sqlite"
cd ..

az webapp deploy \
  --resource-group rg-health-management-sydney \
  --name <YOUR_GLOBALLY_UNIQUE_APP_NAME> \
  --src-path health-management-backend.zip \
  --type zip
```

The deployment build must install dependencies from the root-level `requirements.txt` in the package.

## 4. Verify before switching the website

Set the test URL to `https://<YOUR_GLOBALLY_UNIQUE_APP_NAME>.azurewebsites.net`.

1. Request `/api/health`; expect HTTP 200 and a connected database.
2. Test admin login against the Azure API.
3. Open the admin dashboard against the Azure API and confirm the authenticated `/api/reports/local-receiver` WebSocket connects.
4. Submit a synthetic test assessment (no real personal or health information) and verify the admin browser receives it.
5. Verify the browser creates the encrypted download and that the file can be opened/decrypted with the chosen passphrase.
6. Verify that the health payload is absent from Supabase tables, server logs, email, analytics, server files and persistent queues.
7. Test the receiver offline, the 60-second acknowledgement timeout, browser reconnect, and service restart. A failed delivery must not be silently stored.
8. Smoke-test login, products, orders, memberships, payment webhook, supplier tools and contact form if those routes are part of the same backend deployment.

Do not change the production website's API base URL until the tests pass. Then update the frontend API configuration to the Azure URL, deploy the GitHub Pages change, and test the public site end-to-end.

Keep the Render backend and its configuration unchanged during the observation period so rollback remains possible.

## 5. Data handling and privacy boundary

This migration moves the API's processing location to Australia; it does not move every third-party service or all website data to Australia.

- Health-assessment payloads are handled in memory by the API and relayed to the operator browser.
- Supabase remains in Tokyo for existing accounts and application data. The health-assessment payload must never be inserted into it.
- The contact form currently forwards its separate message to the configured Gmail inbox. It is not part of the encrypted local health-assessment download flow.
- Stripe and email providers may process data outside Australia. Review their terms and the privacy notice before accepting real sensitive information.
- The API temporarily handles health information in plaintext. The current design is transport encryption plus browser-side encryption before local download, not end-to-end encryption.
- The current browser acknowledgement indicates that encryption and the download initiation occurred; it cannot prove the operating system finished saving the file. The operator must verify the file is present.

Obtain an appropriate Australian privacy review before public health-data intake. Australian hosting by itself does not establish compliance.

## Rollback

If the Azure service fails acceptance testing, keep the current Render backend and existing website configuration unchanged. Do not delete Render or alter the Supabase project. Switch the website's API base URL only after the Azure deployment is verified; if the new endpoint fails, revert that frontend setting to the previous Render URL and redeploy GitHub Pages.
