from pathlib import Path


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
BACKUP_WORKFLOW = REPOSITORY_ROOT / ".github" / "workflows" / "supabase-offsite-backup.yml"


def test_backup_workflow_is_disabled_until_explicitly_configured():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "if: ${{ vars.BACKUP_ENABLED == 'true' }}" in workflow
    assert "workflow_dispatch:" in workflow
    assert "schedule:" in workflow


def test_backup_workflow_uses_least_privilege_oidc_and_no_checkout_token():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "contents: read" in workflow
    assert "id-token: write" in workflow
    assert "persist-credentials: false" in workflow
    assert "aws-actions/configure-aws-credentials@b47578312673ae6fa5b5096b330d9fbac3d116df" in workflow
    assert "role-to-assume:" in workflow


def test_backup_workflow_encrypts_bundle_and_preserves_database_grants():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "pg_dump --format=custom --no-owner" in workflow
    assert "--no-acl" not in workflow
    assert "age --recipient" in workflow
    assert "sha256sum" in workflow
    assert "--sse AES256" in workflow


def test_backup_workflow_never_deletes_remote_backups_or_restores_production():
    workflow = BACKUP_WORKFLOW.read_text(encoding="utf-8")

    assert "aws s3 rm" not in workflow
    assert "s3:DeleteObject" not in workflow
    assert "pg_restore --dbname" not in workflow
    assert "BACKUP_S3_BUCKET" in workflow
