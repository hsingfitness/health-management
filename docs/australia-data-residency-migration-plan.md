# Sydney customer-input receiving plan

**Scope:** receive customer submissions from the existing GitHub Pages website and deliver them to the owner's computer in Sydney. This plan does not move or redesign the whole website, commerce database, memberships, or payment system.

**Status:** implementation preparation only. No paid cloud resource has been created, no production settings changed, and no customer data moved.

## 1. Simple architecture

- Website: keep the current GitHub Pages site unchanged.
- Receiver: move the existing FastAPI backend to an Australian hosting region, initially Azure App Service Linux in Australia East (NSW).
- Operator: keep the existing admin dashboard open on the owner's computer. It maintains an authenticated WebSocket connection to the API.
- Delivery: customer submissions are relayed in memory to the connected admin browser. The browser encrypts health submissions with AES-256-GCM and initiates a local download.
- Storage: no health-history table, persistent queue, server-side file spool, or email containing health details.

GitHub Pages is static hosting; it cannot itself receive private form submissions securely. The backend is the receiving endpoint.

## 2. What stays as it is

- GitHub Pages and the public website stay where they are.
- Existing Render backend remains active until the Australian backend is deployed and tested.
- Existing Supabase project remains in Tokyo for existing account, membership, product, order and supplier application data. **We are not migrating Supabase as part of this limited customer-intake task.**
- Stripe and existing payment configuration remain untouched.

The backend uses Supabase for account authentication and other website functions. The assessment payload itself is relayed in memory and is not inserted into Supabase. Therefore, this design aims to keep the health-submission processing in Australia, but it does not mean every website record or every provider is Australia-only.

## 3. Current submission behaviour verified in code

The current health assessment endpoint is `POST /api/reports/generate`. It requires the current explicit consent version and relays the payload to the authenticated super-admin WebSocket at `/api/reports/local-receiver`.

- If the operator dashboard is offline, the API returns an error; it does not save the submission for later.
- The API holds the pending acknowledgement in memory, with a 120-second timeout (`PENDING_ACK_TIMEOUT_SECONDS = 120`).
- The admin browser encrypts the health submission and starts a local file download.
- The browser acknowledgement confirms the encryption/download initiation flow, not that the operating system has definitely saved the file. The owner must verify the file exists.
- The report-history endpoint returns HTTP 410; the website does not provide stored health-report history.

The contact form is currently different: it sends its message to the configured Gmail inbox. It is not part of the local encrypted health-submission relay. Keep this distinction clear; do not send health assessment details by email.

## 4. Australian API host

Initial target: Azure App Service for Linux in **Australia East**.

The existing FastAPI service uses an in-memory WebSocket receiver and pending-submission dictionary. Therefore:

1. Start with exactly one App Service instance.
2. Run one Uvicorn worker/process.
3. Do not enable autoscale or multiple replicas.
4. Keep WebSockets enabled/supported.
5. If the operator disconnects or the service restarts, fail the submission visibly; never add a database queue or disk fallback for health data.
6. Configure HTTPS, exact CORS origin, rate limiting, secret settings and health checks.
7. Ensure logs never include request bodies, health answers, tokens or passwords.

Azure's Linux App Service supports Python applications and WebSockets. For Python 3.12, configure an explicit Uvicorn startup command. Confirm the live price and availability in the owner's Azure subscription before creating the B1 plan.

## 5. Deployment sequence

1. Create an Azure resource group in Australia East.
2. Create one Linux App Service Plan (initial sizing candidate: Basic B1) and one Python 3.12 Web App in Australia East.
3. Configure the app settings privately. Copy the existing production settings from Render where required; do not place secrets in GitHub.
4. Deploy the backend code from the repository's `backend/` directory.
5. Configure startup as `python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1`.
6. Set the health check to `/api/health`.
7. Test API health, login, authenticated admin WebSocket, free and member assessment submissions, offline receiver, timeout, reconnect, restart and encrypted file download.
8. Confirm no health payload appears in Supabase, logs, email, analytics, server files or persistent queues.
9. Only after all tests pass, change the website's API base URL to the new Australian endpoint and verify the live website.
10. Keep Render available for rollback until the new service has passed the agreed observation period.

The existing backend also serves accounts, products, payments, education, suppliers and contact forms. Those functions must be smoke-tested after moving the API; their existing database and payment settings must be preserved. Do not modify Stripe products, prices, payment links, customer records or payment data as part of this work.

## 6. Owner computer requirements

- The owner must be logged into the admin dashboard and keep it open to receive submissions.
- Use a strong unique passphrase for each encrypted health file, at least 16 characters.
- Verify the downloaded encrypted file exists before considering the submission received.
- Keep local files in an encrypted device/storage location with backups controlled by the owner.
- If the computer is offline, submissions should fail clearly and customers should be asked to retry later. Do not silently queue sensitive health information on the server.

## 7. Australian privacy and launch checks

Australian hosting is a data-location control, not a guarantee of legal compliance. Before accepting real health information, review which obligations apply to this business and service model, including the Privacy Act 1988 (Cth), Australian Privacy Principles and, where applicable, NSW Health Records and Information Privacy Act 2002 / Health Privacy Principles.

The privacy notice must accurately identify the Australian API host, the fact that the API temporarily handles submitted content in memory, the overseas providers still used for other website functions, the local encrypted download, operator access, and retention/deletion arrangements. Review provider contracts, logs, monitoring, email and backups. Obtain Australian privacy/legal advice where required.

## 8. Cost and safety boundary

This repository change is documentation/deployment preparation only. Azure resources can incur ongoing charges. No resource should be created until the owner has reviewed and approved the Azure subscription, region, plan and estimated price.

Do not shut down Render, change Supabase region, migrate application data, change Stripe configuration, or delete existing resources as part of this limited task.
