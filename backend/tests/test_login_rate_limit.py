"""Regression tests for the per-account login rate limit."""
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import pytest
from fastapi import HTTPException

from app.models import User
from app.routers import auth
from app.schemas import LoginRequest


class MissingUserQuery:
    def filter(self, *_args):
        return self

    def first(self):
        return None


class EmptyDatabase:
    def query(self, model):
        assert model is User
        return MissingUserQuery()


def test_login_applies_per_account_limit_to_normalized_email(monkeypatch):
    calls = []

    def record_limit(scope, identity, limit, window_seconds):
        calls.append((scope, identity, limit, window_seconds))

    monkeypatch.setattr(auth, "enforce_rate_limit", record_limit)

    with pytest.raises(HTTPException) as error:
        auth.login(
            LoginRequest(email="Person@Example.com", password="not-a-real-password"),
            EmptyDatabase(),
            None,
        )

    assert error.value.status_code == 401
    assert calls == [("login-account", "person@example.com", 5, 900)]


def test_login_stops_before_database_lookup_when_account_limit_is_exceeded(monkeypatch):
    def reject_limit(*_args):
        raise HTTPException(status_code=429, detail="Too many requests")

    class DatabaseMustNotBeQueried:
        def query(self, _model):
            pytest.fail("Database lookup must not happen after the account limit rejects login")

    monkeypatch.setattr(auth, "enforce_rate_limit", reject_limit)

    with pytest.raises(HTTPException) as error:
        auth.login(
            LoginRequest(email="Person@Example.com", password="not-a-real-password"),
            DatabaseMustNotBeQueried(),
            None,
        )

    assert error.value.status_code == 429
