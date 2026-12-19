# Supabase backup recovery runbook

**Purpose:** Recover the encrypted database + Supabase Storage archive created by `.github/workflows/supabase-offsite-backup.yml`.

**Safety rule:** Perform every restore into a disposable, isolated recovery project or PostgreSQL 17 instance. Never restore a test archive over the production project. Do not place the age private identity, database passwords, access tokens, or B2 credentials in this repository, shell history, logs, or a shared workstation.

## 1. Required recovery materials

Before starting, confirm that you have:

- Access to the private Backblaze B2 bucket and the exact backup prefix.
- The matching age private identity for the public recipient used by the backup workflow.
- A PostgreSQL 17 recovery environment, plus a separate Supabase recovery project if Storage and application-level verification are required.
- The target project's connection details and least-privilege credentials.
- The backup archive and its sidecar SHA-256 file.

The age private identity is essential. If it is lost, the encrypted archive cannot be decrypted.

## 2. Download and verify the encrypted archive

Run these commands in a private recovery workspace. Replace placeholders locally; do not commit them.

```bash
set -euo pipefail
umask 077

export B2_ENDPOINT="https://s3.<region>.backblazeb2.com"
export B2_BUCKET="<private-bucket>"
export BACKUP_PREFIX="health-kids-world/<timestamp>-run-<run-id>"

mkdir -p "$HOME/backup-recovery"
cd "$HOME/backup-recovery"

aws s3 cp \
  "s3://$B2_BUCKET/$BACKUP_PREFIX/hkw-backup.tar.gz.age" \
  ./hkw-backup.tar.gz.age \
  --endpoint-url "$B2_ENDPOINT" --no-progress

aws s3 cp \
  "s3://$B2_BUCKET/$BACKUP_PREFIX/hkw-backup.tar.gz.age.sha256" \
  ./hkw-backup.tar.gz.age.sha256 \
  --endpoint-url "$B2_ENDPOINT" --no-progress

sha256sum -c hkw-backup.tar.gz.age.sha256
```

The checksum file contains the archive filename. Keep the archive and checksum together in the same directory when running `sha256sum -c`.

## 3. Decrypt and inspect the archive

Use the matching age identity from a protected location. Do not copy the identity into the repository or backup workspace.

```bash
age --decrypt \
  --identity "$HOME/.config/age/backup-identity.txt" \
  --output ./hkw-backup.tar.gz \
  ./hkw-backup.tar.gz.age

tar -tzf ./hkw-backup.tar.gz
mkdir -p ./unpacked
tar -xzf ./hkw-backup.tar.gz -C ./unpacked

cd ./unpacked/hkw-backup
sha256sum -c storage-files.sha256
pg_restore --list database.dump > /dev/null
cat manifest.json
```

Confirm the manifest's project reference, creation time, bucket list, and Storage file count match the intended recovery point. Treat the manifest as evidence to inspect, not proof that the remote upload or restore is valid.

## 4. Restore the database into an isolated PostgreSQL 17 target

Create a new, empty disposable database on a compatible PostgreSQL 17 instance. Use a dedicated recovery account and a connection string supplied securely by the recovery environment.

```bash
createdb --maintenance-db="$RECOVERY_ADMIN_URL" recovery_test

pg_restore \
  --dbname="$RECOVERY_DATABASE_URL" \
  --no-owner \
  --no-privileges \
  --exit-on-error \
  ./database.dump
```

If the restore reports missing extensions, unsupported managed-service objects, ownership or privilege problems, stop and resolve the compatibility issue in the disposable target. Do not work around errors by restoring into production or by granting broad privileges to production roles.

A plain PostgreSQL restore is a database-level test. It does not by itself prove that a Supabase project is fully recoverable: managed Auth, Storage, Edge Functions, secrets, network settings, and other platform configuration may require separate recovery steps.

## 5. Restore and verify Storage objects in a separate recovery project

First recreate or confirm the Storage buckets in the isolated recovery project. Preserve each bucket's intended public/private setting and policies. The database archive includes Storage metadata; the archive's `storage/` directory contains the downloaded object files.

The Supabase CLI supports recursive Storage copy. CLI v3 targets the local stack by default, so specify the recovery project explicitly with `--remote=<recovery-project-ref>`. Because this command writes objects to a hosted project, include `--yes` for unattended execution. The following is the command shape for a recovery upload; validate it against the installed CLI version and a disposable test bucket before using it:

```bash
supabase storage cp \
  "./storage/<bucket>/" \
  "ss:///<bucket>" \
  --recursive --experimental --yes \
  --remote="<recovery-project-ref>"
```

Do not run this against the production project as part of a drill. Confirm object counts and compare downloaded object checksums against `storage-files.sha256`. Check representative file downloads, MIME types, and access policies.

## 6. Application-level recovery checks

Use synthetic/test accounts only. Do not inspect or expose real customer records during a recovery drill.

- Confirm the database is reachable and expected schemas, tables, indexes, and extensions are present.
- Confirm authentication works using a disposable test account.
- Confirm Storage objects can be listed and retrieved according to their intended access policies.
- Confirm application read paths for account/profile data and non-sensitive catalogue data.
- If payment-related records are present, verify their structural consistency without initiating charges, refunds, or live webhook actions.
- Check backend logs for migration, permission, missing-object, or connection errors.
- Record any platform settings, secrets, Edge Functions, or external integrations that were not included in the archive and must be recreated separately.

## 7. Record the drill

For each drill, record:

| Field | Record |
|---|---|
| Backup run ID and timestamp | |
| Archive checksum result | Pass / fail |
| Decryption result | Pass / fail |
| Database restore result | Pass / fail |
| Storage object count and checksum result | |
| Application smoke-test result | Pass / fail |
| Start and finish time | |
| Actual recovery duration (RTO evidence) | |
| Latest restored data timestamp (RPO evidence) | |
| Errors and follow-up actions | |

Do not publish an RPO or RTO as a guarantee until repeated end-to-end drills demonstrate it. A six-hour scheduled interval is only a proposed RPO until successful runs and restore tests are proven.

## 8. Important exclusions and limitations

The current backup workflow archives the PostgreSQL database and Storage objects. The PR-branch version also downloads the uploaded encrypted archive and checksum sidecar from B2 and verifies the downloaded archive's SHA-256 checksum before reporting success. This is remote-transfer integrity verification; it does not prove that the archive can be decrypted or restored.

The workflow does not, by itself, prove recovery of every Supabase platform setting, Edge Function source, function secret, external service credential, DNS setting, Stripe configuration, or GitHub secret. Inventory and back up those items separately using their respective secure management systems. No successful end-to-end backup or isolated restore drill has yet been demonstrated.
