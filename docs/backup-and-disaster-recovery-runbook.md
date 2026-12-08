# Health Kids World — Backup and Disaster Recovery Runbook

**Status:** implementation prepared; backups are NOT active until the GitHub and AWS configuration below is completed and a successful workflow run is verified.

## Scope and current architecture

The production application uses Supabase PostgreSQL and Supabase Storage. The current Storage bucket discovered during the review is private and named `hkw-private`. The workflow reads the bucket list from PostgreSQL on every run so future buckets are included automatically.

This backup contains:
- A PostgreSQL custom-format dump, including database schemas, rows, Storage metadata, and object-level grants/ACLs.
- The actual files in every Supabase Storage bucket.
- A manifest with the project reference, bucket names, file count and backup timestamp.

It does not back up:
- GitHub repository contents (those are version-controlled separately).
- Render configuration, environment variables, secrets or deployment settings.
- Operator computers, browser localStorage, or encrypted health-intake files saved locally by an operator. Those require a separately governed endpoint backup process.
- Health-intake submissions that are only relayed in process memory and never persisted to Supabase. A database backup cannot recover data that was never written to the database.

## Backup design

- Frequency: every six hours (GitHub Actions schedule, UTC), plus manual workflow dispatch.
- Destination: a private AWS S3 bucket, separate from Supabase and Render.
- Encryption: the backup bundle is encrypted client-side with age before upload; S3 server-side encryption is also enabled.
- Authentication: GitHub Actions uses AWS OIDC temporary credentials, not long-lived AWS access keys.
- Restore model: restore into a new, isolated Supabase project first. Do not point a restore command at production.
- Retention: configure S3 lifecycle retention deliberately (suggested starting point: 90 days). Enable bucket versioning and block all public access. Consider S3 Object Lock if immutable retention is required.

The workflow uploads only; its AWS role should not have permissions to delete objects or change bucket policy/versioning. The scheduled job is skipped unless the repository variable `BACKUP_ENABLED` is exactly `true`, so merging the workflow before setup will not create repeated failed runs.

## One-time setup

### 1. Create an independent S3 bucket

Create a dedicated bucket in an AWS account separate from the Supabase account. Configure:
- Block all public access.
- Bucket versioning enabled.
- Default encryption enabled (the workflow also requests SSE-S3 on each upload).
- A lifecycle rule for the chosen retention period (for example, 90 days).
- Access logging or CloudTrail data-event monitoring where appropriate.

Do not put backups in the public website repository or ordinary GitHub build artifacts.

### 2. Create an age encryption key pair offline

On a trusted, disk-encrypted computer, install age and run:

```bash
age-keygen -o hkw-backup-identity.txt
```

Keep `hkw-backup-identity.txt` offline in a secure password manager or encrypted offline storage. **Never commit or upload this private identity to GitHub, Render or Supabase.**

Copy only the public recipient (the line beginning `age1...`) into the GitHub repository variable `BACKUP_AGE_RECIPIENT`. The public recipient is not a secret; the private identity is essential for restoring backups.

### 3. Configure AWS OIDC

Create an AWS IAM OIDC provider for GitHub Actions (`token.actions.githubusercontent.com`) and a role whose trust policy is restricted to this exact repository and the default branch:

- Audience: `sts.amazonaws.com`
- Subject: `repo:hsingfitness/health-management:ref:refs/heads/main`

Grant the role only the ability to upload objects under `arn:aws:s3:::YOUR_BUCKET/health-kids-world/*` (and the minimum multipart-upload permissions required by your chosen AWS CLI transfer settings). Do not grant `s3:DeleteObject`, bucket-policy changes, versioning changes, or broad account permissions.

Set the GitHub repository variable `BACKUP_AWS_ROLE_ARN` to the role ARN, `BACKUP_AWS_REGION` to the bucket region, and `BACKUP_S3_BUCKET` to the bucket name.

### 4. Configure GitHub repository secrets and variables

In GitHub: **Settings → Secrets and variables → Actions**.

Add these repository secrets:
- `SUPABASE_DB_URL`: the production database connection URI. Prefer the Supabase **Session pooler** connection string (not Transaction pooler) if the direct connection is not reachable from GitHub-hosted runners. Keep the password URL-encoded.
- `SUPABASE_ACCESS_TOKEN`: a narrowly controlled Supabase personal access token with access to this project. Do not put it in code or a public variable.

Add these repository variables:
- `BACKUP_ENABLED`: set to `false` initially; change to `true` only after the S3 bucket, OIDC role, secrets and encryption recipient are configured and verified.
- `SUPABASE_PROJECT_REF`: the project reference.
- `BACKUP_AGE_RECIPIENT`: the age public recipient only.
- `BACKUP_AWS_ROLE_ARN`: the restricted AWS OIDC role ARN.
- `BACKUP_AWS_REGION`: the S3 bucket region.
- `BACKUP_S3_BUCKET`: the private bucket name.

Use GitHub's environment protection / required reviewer controls if available. Do not run the workflow from an untrusted fork or feature branch.

### 5. Run and verify the first backup

After configuration, set `BACKUP_ENABLED=true` as the final activation step.

1. Open **Actions → Supabase encrypted off-site backup**.
2. Select **Run workflow** on `main`.
3. Confirm the job completes successfully.
4. Confirm two files appear under `health-kids-world/<timestamp>-run-<id>/` in S3: the encrypted archive and its SHA-256 checksum.
5. Confirm the S3 object is private, encrypted and versioned.
6. Record the backup timestamp and object key in the operations log.

A green workflow run proves that a backup was created and uploaded; it does **not** prove the backup can be restored. A restore drill is still mandatory.

## Restore drill (safe, non-production)

### 1. Download and verify

On a trusted, disk-encrypted machine with AWS CLI and age installed:

```bash
aws s3 cp "s3://YOUR_BUCKET/health-kids-world/OBJECT_PREFIX/hkw-backup.tar.gz.age" .
aws s3 cp "s3://YOUR_BUCKET/health-kids-world/OBJECT_PREFIX/hkw-backup.tar.gz.age.sha256" .
sha256sum --check hkw-backup.tar.gz.age.sha256
age --decrypt --identity hkw-backup-identity.txt \
  --output hkw-backup.tar.gz hkw-backup.tar.gz.age
tar -xzf hkw-backup.tar.gz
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

The database dump restores Storage bucket and object metadata. Upload the actual files after the database restore, using the test project's Supabase CLI credentials:

```bash
npx --yes supabase@3.5.0 storage cp \
  ./hkw-backup/storage/hkw-private ss:///hkw-private \
  --recursive --experimental --remote="YOUR_NEW_TEST_PROJECT_REF"
```

Repeat for each bucket listed in `hkw-backup/manifest.json`. Do not upload test data into production.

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
