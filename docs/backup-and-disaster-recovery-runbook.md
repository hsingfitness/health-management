# Health Kids World — Backup and Disaster Recovery Runbook

**Status:** implementation prepared; backups are NOT active until Backblaze B2 and GitHub configuration is completed and a successful workflow run is verified.

## Scope and current architecture

The production application uses Supabase PostgreSQL and Supabase Storage. The current Storage bucket discovered during the review is private and named `hkw-private`. The workflow reads the bucket list from PostgreSQL on every run so future buckets are included automatically.

This backup contains:
- A PostgreSQL custom-format dump, including database schemas, rows, Storage metadata, and object-level grants/ACLs.
- The actual files in every Supabase Storage bucket.
- A manifest with the project reference, bucket names, file count and backup timestamp.
- A SHA-256 checksum list for every downloaded Storage file, in addition to the encrypted archive checksum.

It does not back up:
- GitHub repository contents (those are version-controlled separately).
- Render configuration, environment variables, secrets or deployment settings.
- Operator computers, browser localStorage, or encrypted health-intake files saved locally by an operator. Those require a separately governed endpoint backup process.
- Health-intake submissions that are only relayed in process memory and never persisted to Supabase. A database backup cannot recover data that was never written to the database.

## Backup design

- Frequency: every six hours (GitHub Actions schedule, UTC), plus manual workflow dispatch.
- Destination: a private Backblaze B2 bucket, separate from Supabase and Render.
- API: Backblaze B2 S3-Compatible API, using a bucket-scoped application key.
- Encryption: the backup bundle is encrypted client-side with age before upload. The B2 application key cannot read the archive contents.
- Authentication: GitHub Actions uses a dedicated B2 application key stored as GitHub Actions secrets. No AWS account or AWS OIDC role is required.
- Restore model: restore into a new, isolated Supabase project first. Do not point a restore command at production.
- Retention: configure B2 lifecycle rules deliberately (suggested starting point: 90 days). Keep bucket private. B2 retains prior file versions by default; do not grant the backup key delete permissions.

The workflow uploads only. Its B2 application key must be restricted to the dedicated bucket and the `health-kids-world/` prefix, with only the minimum `listFiles` and `writeFiles` capabilities (and `listAllBucketNames` only if required by the S3 client). Do not grant delete, bucket administration, or account-wide access. The scheduled job is skipped unless the repository variable `BACKUP_ENABLED` is exactly `true`.

## One-time setup

### 1. Create a private Backblaze B2 bucket

1. Create or sign in to a Backblaze account and enable B2 Cloud Storage.
2. Create a dedicated private bucket, for example `hkw-offsite-backups`.
3. Record the bucket's S3 endpoint and region shown in the Backblaze console. The endpoint format is `https://s3.<region>.backblazeb2.com`.
4. Keep the bucket private. Configure lifecycle retention (for example, 90 days) according to the required recovery window.
5. Do not use a public bucket or a master application key.

Backblaze's S3-compatible API uses Signature Version 4 and supports standard S3 clients. See the [official B2 S3-compatible API documentation](https://www.backblaze.com/docs/cloud-storage-s3-compatible-api).

### 2. Create a restricted B2 application key

In Backblaze: **B2 Cloud Storage → Application Keys → Add a New Application Key**.

- Restrict access to the dedicated backup bucket.
- Restrict the file name prefix to `health-kids-world/`.
- Grant `listFiles` and `writeFiles`. Backblaze documents that a bucket-restricted S3 key may also need `listAllBucketNames` for S3 `List Buckets` / `Head Bucket` compatibility; grant that capability only if the actual upload requires it.
- Do not grant `deleteFiles`, bucket configuration, or account administration.
- Set an expiry and rotation reminder where practical.

For the S3-compatible API, the application key ID maps to the S3 access key ID, and the application key maps to the S3 secret access key. The master application key is not supported for this API. Save the application key securely when it is first displayed.

### 3. Create an age encryption key pair offline

On a trusted, disk-encrypted computer, install age and run:

```bash
age-keygen -o hkw-backup-identity.txt
```

Keep `hkw-backup-identity.txt` offline in a secure password manager or encrypted offline storage. **Never commit or upload this private identity to GitHub, Render or Supabase.**

Copy only the public recipient (the line beginning `age1...`) into the GitHub repository variable `BACKUP_AGE_RECIPIENT`. The public recipient is not a secret; the private identity is essential for restoring backups.

### 4. Configure GitHub repository secrets and variables

In GitHub: **Settings → Secrets and variables → Actions**.

Add these repository secrets:
- `SUPABASE_DB_URL`: the production database connection URI. Prefer the Supabase **Session pooler** connection string (not Transaction pooler) if the direct connection is not reachable from GitHub-hosted runners. Keep the password URL-encoded.
- `SUPABASE_ACCESS_TOKEN`: a narrowly controlled Supabase personal access token with access to this project. Do not put it in code or a public variable.
- `B2_APPLICATION_KEY_ID`: the restricted B2 application key ID.
- `B2_APPLICATION_KEY`: the restricted B2 application key secret. Never commit it.

Add these repository variables:
- `BACKUP_ENABLED`: set to `false` initially; change to `true` only after the bucket, restricted key, Supabase secrets and encryption recipient are configured and verified.
- `SUPABASE_PROJECT_REF`: the project reference.
- `BACKUP_AGE_RECIPIENT`: the age public recipient only.
- `B2_S3_ENDPOINT`: the exact endpoint shown by Backblaze, such as `https://s3.us-west-004.backblazeb2.com` (use your actual region).
- `B2_REGION`: the region component from that endpoint, such as `us-west-004`.
- `B2_BUCKET`: the dedicated private bucket name.

Use GitHub environment protection / required reviewer controls if available. Do not run the workflow from an untrusted fork or feature branch.

### 5. Run and verify the first backup

After configuration, set `BACKUP_ENABLED=true` as the final activation step.

1. Open **Actions → Supabase encrypted off-site backup**.
2. Select **Run workflow** on `main`.
3. Confirm the job completes successfully.
4. Confirm two files appear under `health-kids-world/<timestamp>-run-<id>/` in B2: the encrypted archive and its SHA-256 checksum. The archive also contains a per-file SHA-256 list for the downloaded Storage objects.
5. Confirm the bucket remains private and the backup key cannot delete objects.
6. Record the backup timestamp and object key in the operations log.

A green workflow run proves that a backup was created and uploaded; it does **not** prove the backup can be restored. A restore drill is still mandatory.

## Restore drill (safe, non-production)

### 1. Download and verify

On a trusted, disk-encrypted machine with AWS CLI (or another S3-compatible client) and age installed, configure a separate read-only B2 application key restricted to the backup bucket and prefix. Use the bucket's B2 endpoint:

```bash
export AWS_ACCESS_KEY_ID="YOUR_READ_ONLY_B2_KEY_ID"
export AWS_SECRET_ACCESS_KEY="YOUR_READ_ONLY_B2_APPLICATION_KEY"
export AWS_DEFAULT_REGION="YOUR_B2_REGION"
B2_ENDPOINT="https://s3.YOUR_B2_REGION.backblazeb2.com"
B2_BUCKET="YOUR_BUCKET"

aws s3 cp --endpoint-url "$B2_ENDPOINT" \
  "s3://$B2_BUCKET/health-kids-world/OBJECT_PREFIX/hkw-backup.tar.gz.age" .
aws s3 cp --endpoint-url "$B2_ENDPOINT" \
  "s3://$B2_BUCKET/health-kids-world/OBJECT_PREFIX/hkw-backup.tar.gz.age.sha256" .
sha256sum --check hkw-backup.tar.gz.age.sha256
age --decrypt --identity hkw-backup-identity.txt \
  --output hkw-backup.tar.gz hkw-backup.tar.gz.age
tar -xzf hkw-backup.tar.gz
(cd hkw-backup && sha256sum --check storage-files.sha256)
```

### 2. Restore into a NEW Supabase project

Create or select an isolated test project. Obtain its database connection string and project reference. Never use the production connection string for a test restore.

```bash
pg_restore --no-owner \
  --dbname="YOUR_NEW_TEST_PROJECT_DATABASE_URL" \
  hkw-backup/database.dump
```

The target must be a clean, compatible Supabase project. Review restore output for platform-managed roles/extensions and resolve any version-specific issues before calling the restore successful. The backup preserves object grants so the restored project does not silently inherit broader target defaults; verify the resulting `anon`, `authenticated`, and `service_role` privileges before exposing the project.

### 3. Restore Storage files

The database dump restores Storage bucket and object metadata. Upload the actual files after the database restore, using the test project's Supabase CLI credentials. The CLI copy operation uploads into the existing object paths; confirm the CLI reports success for every file. Then verify the restored file count and contents against `storage-files.sha256` before declaring the drill successful:

```bash
npx --yes supabase@3.5.0 storage cp \
  ./hkw-backup/storage/hkw-private ss:///hkw-private \
  --recursive --experimental --remote="YOUR_NEW_TEST_PROJECT_REF"
```

Repeat for each bucket listed in `hkw-backup/manifest.json`, substituting that bucket's local folder and destination. Do not upload test data into production.

After upload, download the restored objects back from the test project and compare their hashes with the original backup files:

```bash
mkdir -p restore-check/storage/hkw-private
npx --yes supabase@3.5.0 storage cp \
  ss:///hkw-private ./restore-check/storage/hkw-private \
  --recursive --experimental --remote="YOUR_NEW_TEST_PROJECT_REF"
(cd restore-check && sha256sum --check ../hkw-backup/storage-files.sha256)
```

Repeat the download verification for every bucket. The drill passes only when all expected files are present and every checksum matches.

**Metadata limitation:** The database dump contains the original Storage metadata, but uploading files through the Storage API can update per-object metadata such as content type, cache control, and user metadata. Verify these fields during the restore drill if the application depends on them. Exact metadata fidelity is not yet proven by this workflow.

### 4. Verify restored data

At minimum:
- Compare the manifest bucket list and file count with the restored Storage contents.
- Compare key business-table row counts against the source backup manifest / recorded pre-backup counts.
- Confirm user authentication records and role relationships are present.
- Open representative private Storage objects using an authorised test account.
- Run backend tests against the isolated restore environment.
- Confirm private buckets remain private and RLS / grants are intact.

Record the date, backup key, restore target, errors, row counts, file counts and pass/fail result. Only a successful isolated restore drill validates recoverability.

## Incident response

1. Declare the incident and record the time detected.
2. Isolate affected services and prevent further writes where necessary.
3. Preserve provider logs and relevant evidence.
4. Revoke compromised sessions, API tokens and credentials; rotate secrets using a reviewed change plan.
5. Identify a backup created before the compromise. Do not assume the newest backup is clean.
6. Restore into an isolated project and inspect it before any production cutover.
7. Validate user records, Storage files, permissions and application behaviour.
8. Reopen service only after the incident owner approves the clean environment.
9. Record the incident, data-loss window, notifications and follow-up controls.

## Recovery targets and limitations

Initial planning targets (not current guarantees):
- RPO: up to six hours, based on the scheduled backup cadence. GitHub schedule delays or failed runs can make the actual window longer.
- RTO: set after a timed restore drill; do not advertise a recovery time until measured.

The backup system cannot recover data that was never persisted, including the current in-memory health-submission relay. It also cannot recover locally saved operator files unless those devices have a separately approved backup process.
