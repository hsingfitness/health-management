import asyncio
import os
import sys
from pathlib import Path
from types import SimpleNamespace

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./reports_websocket_auth_test.sqlite")
os.environ.setdefault("JWT_SECRET", "reports-websocket-auth-test-secret")

from app.routers import reports as reports_router


class FakeQuery:
    def __init__(self, user):
        self.user = user

    def filter(self, *_args, **_kwargs):
        return self

    def first(self):
        return self.user


class FakeSession:
    def __init__(self, user):
        self.user = user

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def query(self, *_args, **_kwargs):
        return FakeQuery(self.user)


def test_receiver_token_requires_current_super_admin_role(monkeypatch):
    monkeypatch.setattr(reports_router, "decode_access_token", lambda token: "user-1" if token == "valid" else None)
    monkeypatch.setattr(
        reports_router,
        "SessionLocal",
        lambda: FakeSession(SimpleNamespace(role="super_admin")),
    )

    assert reports_router._is_active_super_admin_token("valid") is True


def test_receiver_token_is_rejected_after_admin_role_is_revoked(monkeypatch):
    monkeypatch.setattr(reports_router, "decode_access_token", lambda _token: "user-1")
    monkeypatch.setattr(
        reports_router,
        "SessionLocal",
        lambda: FakeSession(SimpleNamespace(role="operator")),
    )

    assert reports_router._is_active_super_admin_token("valid") is False


def test_receiver_token_is_rejected_when_user_no_longer_exists(monkeypatch):
    monkeypatch.setattr(reports_router, "decode_access_token", lambda _token: "user-1")
    monkeypatch.setattr(reports_router, "SessionLocal", lambda: FakeSession(None))

    assert reports_router._is_active_super_admin_token("valid") is False


def test_receiver_rejects_expired_or_invalid_token_without_database_lookup(monkeypatch):
    def no_database():
        raise AssertionError("Database must not be queried for an invalid token.")

    monkeypatch.setattr(reports_router, "decode_access_token", lambda _token: None)
    monkeypatch.setattr(reports_router, "SessionLocal", no_database)

    assert reports_router._is_active_super_admin_token("expired") is False


def test_submission_ack_requires_explicit_saved_receipt(monkeypatch):
    loop = asyncio.new_event_loop()
    try:
        future = loop.create_future()
        receiver = object()
        monkeypatch.setattr(reports_router, "_pending_submissions", {"submission-1": future})
        monkeypatch.setattr(reports_router, "_pending_submission_receivers", {"submission-1": receiver})

        assert reports_router._resolve_pending_submission_ack("submission-1", "download_started", receiver) is False
        assert reports_router._resolve_pending_submission_ack("submission-1", "saved", object()) is False
        assert future.done() is False

        assert reports_router._resolve_pending_submission_ack("submission-1", "saved", receiver) is True
        assert future.done() is True
        assert future.result() is True
    finally:
        loop.close()


def test_submission_ack_rejects_unknown_or_malformed_ids(monkeypatch):
    loop = asyncio.new_event_loop()
    try:
        future = loop.create_future()
        receiver = object()
        monkeypatch.setattr(reports_router, "_pending_submissions", {"submission-1": future})
        monkeypatch.setattr(reports_router, "_pending_submission_receivers", {"submission-1": receiver})

        assert reports_router._resolve_pending_submission_ack(None, "saved", receiver) is False
        assert reports_router._resolve_pending_submission_ack("unknown", "saved", receiver) is False
        assert future.done() is False
    finally:
        loop.close()


def test_receiver_disconnect_fails_its_pending_submission_immediately(monkeypatch):
    loop = asyncio.new_event_loop()
    try:
        future = loop.create_future()
        receiver = object()
        other_receiver = object()
        monkeypatch.setattr(
            reports_router,
            "_pending_submissions",
            {"submission-1": future},
        )
        monkeypatch.setattr(
            reports_router,
            "_pending_submission_receivers",
            {"submission-1": receiver},
        )

        reports_router._fail_pending_submissions_for_receiver(other_receiver)
        assert future.done() is False

        reports_router._fail_pending_submissions_for_receiver(receiver)
        assert future.done() is True
        assert isinstance(future.exception(), ConnectionError)
    finally:
        loop.close()


def test_health_submission_relay_has_short_bounded_lifetime():
    assert reports_router.PENDING_ACK_TIMEOUT_SECONDS == 120


def test_intake_version_identifies_saved_receipt_protocol():
    assert reports_router.intake_version() == {
        "version": 3,
        "delivery": "ephemeral-local-relay",
    }
