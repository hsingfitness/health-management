import asyncio
import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./rate_limit_test.sqlite")
os.environ.setdefault("JWT_SECRET", "rate-limit-test-secret")

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from redis.exceptions import RedisError

from app.config import settings
from app.main import app
from app import rate_limit
from app.routers import reports as reports_router

client = TestClient(app)


class FakeRedis:
    def __init__(self):
        self.counts = {}
        self.keys = []
        self.fail = False

    def eval(self, script, numkeys, key, window_seconds):
        if self.fail:
            raise RedisError("simulated Redis outage")
        assert numkeys == 1
        self.keys.append(key)
        self.counts[key] = self.counts.get(key, 0) + 1
        return self.counts[key]

    def ttl(self, key):
        return 42


def test_fixed_window_counter_returns_429_with_retry_after(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "redis://test")
    monkeypatch.setattr(rate_limit, "_redis_client", lambda: fake)

    for _ in range(3):
        rate_limit.enforce_rate_limit("test", "203.0.113.9", 3, 60)

    with pytest.raises(HTTPException) as error:
        rate_limit.enforce_rate_limit("test", "203.0.113.9", 3, 60)

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "42"


def test_rate_limit_keys_hash_client_ip_and_separate_scopes(monkeypatch):
    monkeypatch.setattr(settings, "JWT_SECRET", "test-secret")
    login_key = rate_limit._rate_limit_key("login", "203.0.113.9")
    signup_key = rate_limit._rate_limit_key("signup", "203.0.113.9")

    assert "203.0.113.9" not in login_key
    assert login_key != signup_key
    assert login_key.startswith("hm:rate-limit:v1:login:")


def test_redis_outage_fails_closed_when_rate_limiting_is_configured(monkeypatch):
    fake = FakeRedis()
    fake.fail = True
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "redis://test")
    monkeypatch.setattr(rate_limit, "_redis_client", lambda: fake)

    with pytest.raises(HTTPException) as error:
        rate_limit.enforce_rate_limit("login", "203.0.113.9", 10, 900)

    assert error.value.status_code == 503
    assert error.value.headers["Retry-After"] == "30"


def test_local_fallback_enforces_limit_without_redis(monkeypatch):
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "")
    monkeypatch.setattr(rate_limit, "_local_counters", {})
    monkeypatch.setattr(rate_limit, "_local_calls", 0)

    rate_limit.enforce_rate_limit("login", "203.0.113.9", 1, 60)
    with pytest.raises(HTTPException) as error:
        rate_limit.enforce_rate_limit("login", "203.0.113.9", 1, 60)

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "60"


def test_local_fallback_resets_after_window(monkeypatch):
    now = [100.0]
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "")
    monkeypatch.setattr(rate_limit, "_local_counters", {})
    monkeypatch.setattr(rate_limit, "_local_calls", 0)
    monkeypatch.setattr(rate_limit.time, "monotonic", lambda: now[0])

    rate_limit.enforce_rate_limit("login", "203.0.113.9", 1, 60)
    with pytest.raises(HTTPException):
        rate_limit.enforce_rate_limit("login", "203.0.113.9", 1, 60)

    now[0] = 161.0
    rate_limit.enforce_rate_limit("login", "203.0.113.9", 1, 60)


def test_local_fallback_fails_closed_at_capacity_without_evicting_active_counters(monkeypatch):
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "")
    monkeypatch.setattr(rate_limit, "_local_counters", {})
    monkeypatch.setattr(rate_limit, "_local_calls", 0)
    monkeypatch.setattr(rate_limit, "_LOCAL_MAX_ENTRIES", 2)

    rate_limit.enforce_rate_limit("login", "203.0.113.1", 1, 60)
    rate_limit.enforce_rate_limit("login", "203.0.113.2", 5, 60)

    with pytest.raises(HTTPException) as capacity_error:
        rate_limit.enforce_rate_limit("login", "203.0.113.3", 5, 60)

    assert capacity_error.value.status_code == 503
    assert len(rate_limit._local_counters) == 2

    with pytest.raises(HTTPException) as original_limit:
        rate_limit.enforce_rate_limit("login", "203.0.113.1", 1, 60)

    assert original_limit.value.status_code == 429


def test_assessment_endpoint_enforces_shared_limit_without_storing_health_text(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(settings, "RATE_LIMIT_REDIS_URL", "redis://test")
    monkeypatch.setattr(rate_limit, "_redis_client", lambda: fake)

    async def accept_in_memory(*args, **kwargs):
        return None

    monkeypatch.setattr(reports_router, "_deliver_to_local_receiver", accept_in_memory)
    payload = {
        "symptom_details": "Private symptom description that must not enter Redis keys",
        "consent": True,
        "consent_version": "health-review-2026-12-06-v1",
    }

    for _ in range(10):
        response = client.post("/api/reports/generate", json=payload)
        assert response.status_code == 200

    blocked = client.post(
        "/api/reports/generate",
        json=payload,
        headers={"X-Forwarded-For": "198.51.100.77"},
    )
    assert blocked.status_code == 429
    assert blocked.headers["retry-after"] == "42"
    assert all("Private symptom description" not in key for key in fake.keys)
    assert all("198.51.100.77" not in key for key in fake.keys)
