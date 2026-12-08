from pathlib import Path


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
BACKUP_WORKFLOW = REPOSITORY_ROOT / ".github" / "workflows" / "supabase-offsite-backup.yml"


def test_backup_workflow_is_disabled_until_explicitly_configured():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "if: ${{ vars.BACKUP_ENABLED == 'true' }}" in workflow
    assert "workflow_dispatch:" in workflow
    assert "schedule:" in workflow


def test_backup_workflow_uses_least_privilege_b2_credentials_and_no_checkout_token():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "contents: read" in workflow
    assert "id-token: write" not in workflow
    assert "persist-credentials: false" in workflow
    assert "B2_APPLICATION_KEY_ID" in workflow
    assert "B2_APPLICATION_KEY" in workflow
    assert "B2_S3_ENDPOINT" in workflow
    assert "B2_BUCKET" in workflow
    assert "aws-actions/configure-aws-credentials" not in workflow
    assert "role-to-assume:" not in workflow


def test_backup_workflow_encrypts_bundle_and_preserves_database_grants():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "pg_dump --format=custom --no-owner" in workflow
    assert "--no-acl" not in workflow
    assert "age --recipient" in workflow
    assert "sha256sum" in workflow
    # The archive is encrypted client-side; B2 server-side encryption flags
    # are intentionally not required for the S3-compatible upload.
    assert "--sse AES256" not in workflow


def test_backup_workflow_never_deletes_remote_backups_or_restores_production():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "aws s3 rm" not in workflow
    assert "deleteFiles" not in workflow
    assert "pg_restore --dbname" not in workflow
    assert "B2_BUCKET" in workflow
    assert "health-kids-world/" in workflow


def test_backup_workflow_validates_b2_endpoint_and_checksums_storage_files():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert 'B2_ENDPOINT" != "https://s3.$B2_REGION.backblazeb2.com"' in workflow
    assert 'B2_BUCKET" =~ ^[a-z0-9]' in workflow
    assert 'storage-files.sha256' in workflow
    assert 'sha256sum' in workflow
