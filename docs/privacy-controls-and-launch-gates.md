# Health Management — Privacy Controls and Launch Gates

**Status:** implementation checklist; not legal advice or a certification of compliance.  
**Current service model:** health education plus a one-off personalised wellness information review.  
**Future model:** professional clinical services must be separately governed and authorised.

## Current technical data flow

1. The user chooses which health information to enter and gives explicit, versioned consent.
2. The browser sends the submission over HTTPS to the API.
3. The API process temporarily handles the submission in memory and relays it over an authenticated WSS connection to the connected super-admin browser.
4. The admin browser encrypts the local download with AES-256-GCM using an operator-chosen passphrase.
5. The API does not create a health-history database record or persistent queue. If the receiver is offline or does not acknowledge within the request window, the submission fails.
6. The encrypted local file and any decrypted working copies are under the operator's control and must be protected and retained or destroyed according to the laws and documented schedule that apply.

**Important limitation:** this is TLS/WSS transport plus browser-side encryption of the downloaded file. It is **not end-to-end encryption** because the API process temporarily receives plaintext in memory.

## Controls implemented in this iteration

- Assessment page explains the purpose, operator recipient, temporary API processing, local encryption and service limitations.
- Health information consent is explicit and tied to a version identifier.
- The versioned consent evidence and server receipt timestamp are included in the operator's local submission file.
- The website does not create a health-history table or persistent submission queue.
- The admin receiver is restricted to a super-admin account.
- Admin guidance requires a unique passphrase of at least 16 characters and a private, disk-encrypted device.
- Privacy Policy distinguishes temporary relay processing from persistent database storage and does not promise immediate deletion where legal retention duties apply.
- API responses are configured with no-store cache headers by the application middleware.

## Mandatory legal and operational checks before public launch

Do not describe the service as legally compliant until these checks are completed and documented.

### 1. Confirm the legal entity and service classification

- Record the legal name of the entity operating Health Management, its business address and privacy contact details.
- Obtain Australian privacy-law advice on whether the actual activities constitute a health service and whether the operator is a health service provider.
- Confirm whether the Privacy Act 1988 (Cth), Australian Privacy Principles, NSW Health Records and Information Privacy Act 2002 and Health Privacy Principles apply.
- Obtain advice on whether NSW section 25 health-record retention periods apply to this particular service and records.
- Confirm whether the service is operating as education, a health service, or both; disclaimers alone do not determine classification.

### 2. Complete the collection notice and Privacy Policy

Confirm the notice identifies:
- the legal entity collecting the information and how to contact it;
- the kinds of information collected and why each category is reasonably necessary;
- whether providing information is optional or required and the practical consequences of not providing it;
- the usual recipients and service providers;
- relevant overseas recipients or countries, where required;
- how users can request access or correction and how privacy complaints are handled;
- the applicable retention and destruction schedule, including any statutory exceptions.

### 3. Verify providers and cross-border processing

For GitHub Pages, Render, Supabase, Stripe and Web3Forms:
- verify service regions, subprocessors, support access and backup locations;
- review contractual privacy/security terms and breach-notification commitments;
- determine whether any overseas disclosure occurs and document the APP 8 assessment where relevant;
- confirm that health questionnaire content is not captured by analytics, advertising pixels, session replay or error-reporting tools.

### 4. Verify logging, retention and backups

- Inspect Render application, proxy and platform logs to confirm request bodies and health fields are not recorded.
- Inspect error reporting and monitoring integrations for accidental payload capture.
- Confirm no health submissions are written to database tables, queues, object storage, disk spools or backups.
- Document the in-memory timeout and behaviour on restart, deployment, disconnect and multiple API instances.
- Set and document retention periods for encrypted local files, decrypted working files, consent evidence, access records and deletion records.
- If a statutory recordkeeping obligation applies, preserve the required record and a deletion/transfer audit trail.

### 5. Secure the operator endpoint

- Use a dedicated, patched computer with full-disk encryption and automatic screen locking.
- Protect the admin account with a unique password and MFA where available.
- Use a unique passphrase of at least 16 characters for encrypted exports; never reuse account passwords.
- Restrict access to downloaded and decrypted files; avoid unreviewed consumer cloud-sync folders.
- Keep encrypted backups only where the backup provider, location, access controls and retention are assessed.
- Clear working copies and browser previews when no longer needed, subject to legal retention duties.

### 6. Incident response and individual rights

- Maintain a written data-breach response plan and assess whether the Notifiable Data Breaches scheme applies.
- Provide a documented process for access, correction, privacy complaints and deletion requests.
- Keep a record of privacy incidents, investigations, notifications and remediation.
- Train anyone authorised to receive or review submissions.

### 7. Future clinical services (C)

Before enabling diagnosis, treatment, clinical decision support or clinician access:
- obtain separate regulatory advice, including TGA software-based medical device classification where relevant;
- verify practitioner registration and scope through the appropriate regulator;
- establish clinical governance, professional indemnity, informed clinical consent, clinical records, escalation and complaints processes;
- implement separate clinical roles, access logs and recordkeeping controls;
- do not reuse the current wellness-review disclaimer as the legal basis for clinical services.

## Official starting points for legal review

- OAIC, Guide to Health Privacy: https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/health-service-providers/guide-to-health-privacy
- OAIC, APP 3 — Collection of solicited personal information: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-3-app-3-collection-of-solicited-personal-information
- OAIC, APP 11 — Security of personal information: https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information
- NSW Health Records and Information Privacy Act 2002: https://legislation.nsw.gov.au/view/html/inforce/current/act-2002-071

**Launch gate:** do not invite real users to submit health information until the legal entity details, service classification, provider locations, retention schedule, logging review and privacy notice have been verified.
