# Backup and recovery readiness audit

**Audit date:** 2026-12-19  
**Scope:** Review of the Supabase off-site backup workflow and its recovery readiness. No customer data, website content, or production database records have been modified.

## Executive result

**Status: NOT YET RECOVERABLE.** The repository contains an encrypted backup workflow, but the scheduled job is disabled by a repository-variable gate and no successful backup or isolated restore test has been verified. Treat the system as having no proven recoverable off-site backup until the checks below are completed.

During this follow-up, a restore/resume request was submitted for the existing Supabase project because it was INACTIVE. Supabase accepted the request, but the latest status remained **COMING_UP**. Database inspection and backup execution must wait until the project reports ACTIVE_HEALTHY.

## What the current workflow does

File reviewed: `.github/workflows/supabase-offsite-backup.yml`.

1. Runs on a six-hour UTC schedule or manual dispatch.
2. Runs the job only when `vars.BACKUP_ENABLED == 'true'`.
3. Requires Supabase database URL, Supabase access token, project ref, age public recipient, and Backblaze B2 S3 credentials/endpoint/region/bucket.
4. Uses PostgreSQL 17 `pg_dump --format=custom --no-owner` to create a database archive and validates that the archive can be listed by `pg_restore`.
5. Enumerates Supabase Storage buckets and copies objects into the backup working directory; records a file SHA-256 manifest and a JSON manifest.
6. Creates a tar.gz archive, encrypts it with `age`, calculates a SHA-256 checksum for the encrypted archive, and uploads the encrypted archive and checksum to the configured B2 bucket.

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
- **Remote upload verification is limited:** the workflow uploads the archive and checksum but does not subsequently download the remote object and verify its checksum.
- **Database and Storage are not captured atomically:** database dump and Storage object copying happen sequentially. Concurrent changes during the run could produce a point-in-time mismatch between metadata and object files.
- **Restore prerequisites are not documented as an executable runbook:** target PostgreSQL/Supabase compatibility, extensions, roles/privileges, Storage bucket recreation, object reconciliation, and post-restore application checks need a tested procedure.
- **Project is still starting:** the Supabase restore request was accepted, but the latest status was COMING_UP. No database operations have been attempted while it is not ready.

## Safe completion checklist

### A. Before enabling scheduled backups

- [ ] Supabase project reports ACTIVE_HEALTHY and database connectivity is verified.
- [ ] Required GitHub secrets/variables are present (check names/presence only; never expose values).
- [ ] The age public recipient is confirmed to match a separately secured offline private identity.
- [ ] B2 bucket is private; credentials are least-privilege and restricted to the intended bucket/prefix.
- [ ] B2 lifecycle/retention and deletion protection are configured and documented.
- [ ] Storage CLI copy behaviour is tested against a non-production test bucket/project.
- [ ] A backup run completes successfully and the remote encrypted object is independently verified.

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

The existing project has been requested to resume, but no production data was changed. Do not enable scheduled backups until the project is healthy and the existing secrets, destination bucket, encryption key ownership, and retention settings are verified. Never restore over production. The next step is a non-production end-to-end backup-and-restore drill using test data and a separately controlled recovery target.
