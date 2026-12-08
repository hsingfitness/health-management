import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite:///./security_headers_test.sqlite")
os.environ.setdefault("JWT_SECRET", "test-secret-for-security-headers")

from fastapi.testclient import TestClient

from app.main import app, settings

client = TestClient(app)


def test_api_responses_include_baseline_security_and_no_store_headers(monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "development")
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert response.headers["permissions-policy"] == "camera=(), microphone=(), geolocation=()"
    assert response.headers["cache-control"] == "no-store"
    assert "strict-transport-security" not in response.headers


def test_hsts_is_sent_for_https_in_production_mode(monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "production")
    response = TestClient(app, base_url="https://testserver").get("/")

    assert response.status_code == 200
    assert response.headers["strict-transport-security"] == "max-age=31536000"

def test_hsts_is_sent_for_https_even_when_environment_flag_is_not_set(monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "development")
    response = TestClient(app, base_url="https://testserver").get("/")

    assert response.status_code == 200
    assert response.headers["strict-transport-security"] == "max-age=31536000"


def test_oversized_json_request_is_rejected_before_route_processing():
    response = client.post(
        "/api/reports/generate",
        content="{}",
        headers={
            "content-type": "application/json",
            "content-length": str(2 * 1024 * 1024 + 1),
        },
    )

    assert response.status_code == 413
    assert response.json()["detail"] == "JSON request body is too large."


def test_hsts_is_advertised_in_production_behind_internal_http_proxy(monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "production")
    response = TestClient(app, base_url="http://testserver").get("/")

    assert response.status_code == 200
    assert response.headers["strict-transport-security"] == "max-age=31536000"
