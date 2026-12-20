# Backup and recovery readiness audit

**Audit date:** 2026-12-20  
**Scope:** Review of the Supabase off-site backup workflow and its recovery readiness. No customer data, website content, or production database records have been modified.

## Executive result

**Status: NOT YET RECOVERABLE.** The repository contains an encrypted backup workflow, but the scheduled job is disabled by a repository-variable gate and no successful backup or isolated restore test has been verified. Treat the system as having no proven recoverable off-site backup until the checks below are completed.

During this follow-up, a restore/resume request was submitted for the existing Supabase project because it was INACTIVE. Supabase subsequently reported **ACTIVE_HEALTHY** (PostgreSQL 17.6, Tokyo region). Read-only schema, extension, Storage metadata, migration, and advisor checks were then completed. No customer row contents were queried or modified.

## What the current workflow does

File reviewed: `.github/workflows/supabase-offsite-backup.yml`.

1. Runs on a six-hour UTC schedule or manual dispatch.
2. Runs the job only when `vars.BACKUP_ENABLED == 'true'`.
3. Requires Supabase database URL, Supabase access token, project ref, age public recipient, and Backblaze B2 S3 credentials/endpoint/region/bucket.
4. Uses PostgreSQL 17 `pg_dump --format=custom --no-owner` to create a database archive and validates that the archive can be listed by `pg_restore`.
5. Enumerates Supabase Storage buckets and copies objects into the backup working directory; records a file SHA-256 manifest and a JSON manifest.
6. Creates a tar.gz archive, encrypts it with `age`, calculates a SHA-256 checksum for the encrypted archive, and uploads the encrypted archive and checksum to the configured B2 bucket.
7. The updated workflow now checks that the number of locally copied Storage files matches the Storage object count queried from the database.
8. The updated workflow writes a portable checksum sidecar using a relative filename, downloads both uploaded objects from B2, and verifies the downloaded archive against the sidecar before reporting success. These safeguards are committed in the PR branch; they have not yet been exercised by a successful backup run.

The workflow is designed to include database content and Storage object files. The database dump also contains the database-side Storage metadata. The archive is encrypted before upload.

## Recovery procedure

A step-by-step isolated recovery procedure is documented in [`docs/backup-restore-runbook.md`](./backup-restore-runbook.md). It covers encrypted archive download and checksum verification, age decryption, archive inspection, disposable PostgreSQL restore, isolated Storage recovery, application checks, and drill evidence. It is a runbook, not proof that a restore has been executed successfully.

## Confirmed gaps and risks

- **Scheduling is disabled:** the job-level condition requires `BACKUP_ENABLED=true`. Recent scheduled runs were skipped at this gate.
- **No verified backup:** a workflow definition and skipped runs are not evidence of an uploaded backup.
- **No recovery workflow:** this file creates and uploads backups; it does not download, decrypt, restore, or validate a restored database.
- **No isolated restore evidence:** no completed restore test has been demonstrated.
- **Encryption-key dependency:** recovery requires the matching age private identity. Losing it makes the encrypted backup unusable. It must be stored securely offline and never committed to the repository.
- **Retention is not defined here:** no B2 lifecycle/retention policy is configured by this workflow. Confirm bucket-level versioning, lifecycle expiry, access restrictions, and deletion protection separately.
- **Remote upload verification is implemented but unproven:** the PR branch downloads the remote archive and checksum sidecar from B2 and verifies the downloaded archive. This code-level safeguard has not yet been exercised by a successful backup run against the configured B2 bucket.
- **Storage copy completeness:** the PR branch now compares the number of copied files with the Storage object count captured from the database and fails closed on a mismatch. This does not make database and Storage capture atomic.
- **Database and Storage are not captured atomically:** `pg_dump` finishes first; the workflow then opens a separate database session to count Storage objects and subsequently copies the object files. The count check therefore validates the copy against that later inventory, not against the exact MVCC snapshot inside `database.dump`. Concurrent uploads, updates, or deletions can leave the database metadata and archived object files out of sync. A consistent cross-service snapshot is not guaranteed; a restore drill must explicitly check metadata/object reconciliation.
- **Restore procedure is documented but untested:** the runbook now covers target PostgreSQL/Supabase compatibility, extensions, roles/privileges, Storage bucket recreation, object reconciliation, and post-restore application checks. It still needs a successful disposable restore drill.
- **RLS policy review required:** Supabase's security advisor reports 13 tables with RLS enabled but no policies. A direct read-only inventory of `pg_policies` returned no policies. This may intentionally block direct client access if the application uses a trusted backend/service role, but that access model must be checked before any policy is added or removed.
- **Storage metadata:** the project currently has one private bucket, `hkw-private`; the read-only object count is zero. This is only a current metadata snapshot, not a historical backup guarantee.
- **Schema inventory:** eight migrations are recorded. The project is healthy and PostgreSQL 17.6 is available, but no database dump or restore drill has yet been performed.
- **Supabase platform inventory:** the current Edge Functions listing is empty (no deployed Edge Functions were returned). The current Supabase issue scan is complete; it reports 13 informational RLS-enabled/no-policy findings and no warning-or-critical findings. These RLS findings remain an access-model verification item; no policies were changed.

## Safe completion checklist

### A. Before enabling scheduled backups

- [x] Supabase project reports ACTIVE_HEALTHY; read-only schema and metadata checks completed.
- [ ] Required GitHub secrets/variables are present (check names/presence only; never expose values).
- [ ] The age public recipient is confirmed to match a separately secured offline private identity.
- [ ] B2 bucket is private; credentials are least-privilege and restricted to the intended bucket/prefix.
- [ ] B2 lifecycle/retention and deletion protection are configured and documented.
- [ ] Storage CLI copy behaviour is tested against a non-production test bucket/project.
- [ ] A backup run completes successfully and the remote encrypted object is independently verified by the updated workflow.

### B. Before claiming recoverability

- [ ] Download an encrypted backup into an isolated recovery environment.
- [ ] Verify the sidecar SHA-256 checksum.
- [ ] Decrypt using the offline age identity.
- [ ] Validate archive integrity and inspect the PostgreSQL archive listing.
- [ ] Restore into a disposable PostgreSQL/Supabase-compatible target, never over production.
- [ ] Recreate/verify Storage buckets and compare object counts and checksums.
- [ ] Run application smoke tests for login, account data, products/orders, and Storage-backed assets.
- [ ] Record restore duration, data coverage, errors, and the achieved recovery point.
- [ ] Repeat the restore test periodically and after material backup-workflow changes.

## Recommended operational targets

- Backup frequency: every 6 hours (the workflow's current schedule).
- Initial retention proposal: daily copies for 30 days and monthly copies for 12 months, subject to cost and privacy review.
- Recovery point objective (RPO): at most 6 hours only after successful scheduled runs are proven.
- Recovery time objective (RTO): set only after a timed restore drill.

These are proposals, not current guarantees.

## Safety boundary

The existing project is now ACTIVE_HEALTHY. Read-only schema, extension, Storage metadata, migration, and advisor checks were performed; no customer row contents were read and no production data was changed. Do not enable scheduled backups until the existing secrets, destination bucket, encryption key ownership, and retention settings are verified. Never restore over production. The next step is a non-production end-to-end backup-and-restore drill using test data and a separately controlled recovery target.
