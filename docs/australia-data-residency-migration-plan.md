# Australia data-residency migration plan

**Status:** planning only — no cloud resources created, no production configuration changed, and no customer or health data moved.

**Review date:** 6 December 2026

## 1. Target outcome

Make Australia the primary operating and data-processing location for Health Management, with Sydney as the default region where the provider offers it.

The target design is:

- Public static website: GitHub Pages, containing public pages only.
- Application API: Azure App Service on Linux in **Australia East**.
- Application database: a new Supabase project in **Sydney, Australia (`ap-southeast-2`)**.
- Health Assessment: transient API-memory processing and authenticated WebSocket relay to the authorised operator browser; no health-history table, database queue, or server-side file spool.
- Final health-review file: encrypted in the operator browser and saved to the operator's controlled local computer.
- Payment processing: Stripe remains a separate processor; its data-location and contractual terms must be reviewed rather than assumed to be Australia-only.

This is a data-location objective, not a statement that the service is automatically compliant with Australian privacy law.

## 2. Verified current state

The following facts were checked against the connected services and current repository on 6 December 2026:

| Component | Current location / behaviour | Required action |
|---|---|---|
| Static website | GitHub Pages; public website files | Keep health answers and private records out of the static site and repository |
| FastAPI backend | Render, Oregon, United States | Replace with an Australian deployment |
| Supabase project `health-management` | Tokyo, Japan (`ap-northeast-1`) | Create a Sydney project and migrate the application database |
| Health Assessment relay | In-memory FastAPI state; authenticated WebSocket to the connected super-admin browser | Preserve transient relay; test on the new host |
| Health report history | API history endpoint is disabled; health submissions are not saved as report-history rows | Keep this boundary and test it after migration |
| Stripe | External payment processor | Review its privacy terms, data processing terms, international processing and retention |
| Contact-form provider | External service is configured in the website | Verify the provider's current processing locations and retention |

### Backend details that affect hosting

The current backend is Python FastAPI. The assessment receiver is implemented as a WebSocket endpoint at `/api/reports/local-receiver`. The active receiver and pending acknowledgements are held in process memory.

Consequences:

1. The initial Azure deployment must use **one App Service instance** and one application process.
2. Do not enable scale-out or deploy multiple API replicas while the relay state remains process-local.
3. If the operator browser disconnects, the service restarts, or the acknowledgement times out, the submission must fail visibly. It must not silently fall back to a database queue or disk spool.
4. A later high-availability design would need a separately reviewed relay architecture that does not persist health content.

The current `/api/health` endpoint checks both the API and its database connection.

## 3. Target API host: Azure App Service

Use Azure App Service for Linux in **Australia East** as the first migration candidate.

Reasons:

- It supports Python web applications, including FastAPI with Uvicorn.
- Linux App Service supports WebSockets.
- Australia East is an available Azure region.
- A managed App Service is operationally simpler than maintaining a VM or a custom container cluster for this small API.

### Initial production configuration

- Operating system: Linux
- Runtime: Python 3.12 initially, matching the current backend CI runtime
- Region: Australia East
- Plan: Basic B1 as the initial production sizing candidate; confirm the live regional price in the Azure subscription before creation
- Instance count: one
- Application process: one Uvicorn worker initially
- HTTPS only
- Minimum TLS: 1.2 or higher where supported
- Health endpoint: `/api/health`
- Secrets: App Service application settings or Azure Key Vault references; never commit secrets to Git
- Logs: application events only; never log request bodies, symptom descriptions, assessment payloads, access tokens, passwords, or health submissions

The Free App Service tier has a five-WebSocket-connection limit for Linux apps. It is suitable only for a limited technical test, not the intended production configuration. The initial design needs one authenticated operator WebSocket, but production should use a paid tier with a reviewed capacity and support profile.

Do not assume the service is regionally contained merely because the App Service is created in Australia East. Configure and verify the region of any linked Application Insights, Log Analytics, Key Vault, storage, backup, and other resources. Review Microsoft's current data-residency exceptions and contractual terms.

## 4. Target database: Supabase Sydney

The current Supabase project is confirmed as:

- Project: `health-management`
- Project ref: `fcmjcwiqsgffkuuobamd`
- Current region: `ap-northeast-1` (Tokyo)
- Target region: `ap-southeast-2` (Sydney)

Supabase project region is selected when a project is created; a project transfer between organisations does not change its region. Treat this as a new-project migration, not an in-place region switch.

### Migration requirements

Before creating the replacement project:

1. Confirm the Supabase organisation and obtain the current cost estimate for a new Sydney project.
2. Obtain explicit approval for any recurring or one-off charge.
3. Inventory schemas, tables, indexes, constraints, roles, grants, RLS, functions, triggers, extensions, database settings, and any storage or Edge Function resources.
4. Confirm the backup and restore method supported by the current Supabase plan.
5. Prepare a rollback plan that keeps the existing Tokyo project intact.

Migrate and verify the application data and schema, including user accounts and password hashes, products, categories, orders, education memberships, private education content, supplier CRM records, and supplier purchase-order records. Preserve identifiers and relationships.

Do not assume that a database-only restore copies Storage objects, Edge Functions, Auth configuration, API keys, Realtime settings, extensions, or other project settings. Verify and recreate each required component explicitly.

### Cutover sequence

1. Create the Sydney project only after the cost and organisation are confirmed.
2. Apply and verify the schema and security configuration.
3. Copy data using the supported Supabase migration/backup process over a protected connection.
4. Compare table counts, key relationships, indexes, RLS, grants, functions and required settings.
5. Test login, account access, product catalogue, order history, membership entitlement, supplier CRM and payment webhook behaviour against the new database.
6. Schedule a short write freeze for final synchronisation.
7. Update the backend's private `DATABASE_URL` to the Sydney project connection string.
8. Verify `/api/health` and application workflows.
9. Keep the Tokyo project unchanged and available for rollback until the new service has passed its observation period and retention obligations have been assessed.

Never place database connection strings or service-role credentials in frontend code, GitHub, public issues, or this document.

## 5. Health Assessment privacy boundary

The intended flow remains:

1. The user submits the form over HTTPS.
2. The Australian API validates consent and handles the payload in memory.
3. The API relays it over an authenticated WSS connection to the connected super-admin browser.
4. The browser encrypts the local download using AES-256-GCM.
5. The operator saves the encrypted file to a controlled local computer.
6. The API removes the pending in-memory acknowledgement state after completion or failure.

Controls to verify:

- No health payload in Postgres, Supabase Storage, Redis, analytics, error traces, access logs, email, or server files.
- No request-body logging or payload capture in monitoring.
- No health answers in URL parameters, browser analytics, or third-party scripts.
- Explicit consent version and timestamp are included in the encrypted local submission.
- Operator authentication and WebSocket origin checks remain enforced.
- The current browser code sends its acknowledgement after encryption and after initiating the browser download; it cannot prove that the operating system has finished saving the file. The operator must verify that the encrypted file is present before treating the intake as safely archived. Consider a stronger, explicitly verified save workflow before launch.
- Failure, timeout and reconnect paths do not create a hidden queue.
- The user-facing notice accurately explains that the API temporarily sees plaintext; this is not end-to-end encryption.

The existing implementation should be tested for all of these conditions before accepting real submissions.

## 6. Australian privacy and regulatory review

Before public launch, obtain advice on which laws apply to the actual business and service model.

At minimum, review:

- Privacy Act 1988 (Cth) and the Australian Privacy Principles, including APP 8 for overseas disclosure.
- Whether the small-business exemption applies. The exemption has important exceptions, including certain organisations that provide a health service and hold health information.
- NSW Health Records and Information Privacy Act 2002 and its 15 Health Privacy Principles, if the organisation is a NSW health service provider or otherwise within scope.
- NSW HPP 14 requirements for transfers of health information outside NSW, where applicable.
- Australian Consumer Law, recordkeeping and tax obligations.
- Whether any future software function could be regulated as a medical device under the Therapeutic Goods Act and TGA software guidance. A disclaimer alone does not determine regulatory status.

Do not describe the business as legally compliant solely because it hosts data in Australia. Data residency is one control within a broader privacy, security and governance program.

## 7. Go-live gates

Do not accept real health submissions until all of the following are true:

- [ ] Australian API deployment is live in Australia East.
- [ ] The database migration to Sydney is complete, or a documented legal assessment approves the remaining overseas database processing.
- [ ] The API and database health check succeeds.
- [ ] Single-instance WebSocket relay tests pass, including operator offline, timeout, reconnect and restart cases.
- [ ] Tests confirm health answers are not persisted or logged.
- [ ] Secrets, admin access, TLS, CORS, rate limits and monitoring have been reviewed.
- [ ] Stripe and contact-form provider locations and contracts have been reviewed.
- [ ] Privacy Policy and collection notice name the actual providers, purposes, locations, disclosures and retention periods.
- [ ] Australian legal review has confirmed the relevant obligations and any required changes.
- [ ] Rollback and incident-response procedures are documented.

## 8. Cost and approval boundary

This plan does not create resources or incur charges.

Before deployment, the owner must review and approve:

- Azure App Service plan and any monitoring, Key Vault, Redis or networking charges.
- A new Supabase Sydney project and any backup/restore or plan charges.
- Any additional third-party service costs.

No existing Render or Supabase resource should be deleted until the Australian replacement has passed verification and the owner has approved retirement.
