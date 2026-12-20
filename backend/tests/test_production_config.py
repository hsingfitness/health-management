import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.config import Settings


def test_development_allows_local_sqlite(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///./dev.db")
    monkeypatch.setenv("JWT_SECRET", "local-development-secret")
    monkeypatch.setenv("FRONTEND_ORIGINS", "*")
    Settings().validate()


def test_production_rejects_sqlite_database(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///./dev.db")
    monkeypatch.setenv("JWT_SECRET", "a" * 64)
    monkeypatch.setenv("FRONTEND_ORIGINS", "https://hsingfitness.github.io")
    try:
        Settings().validate()
    except RuntimeError as exc:
        assert "DATABASE_URL" in str(exc)
    else:
        raise AssertionError("Production must reject SQLite")


def test_production_rejects_default_secret_and_wildcard_cors(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://example")
    monkeypatch.setenv("JWT_SECRET", "dev-secret-change-me-before-deploying-to-production-please")
    monkeypatch.setenv("FRONTEND_ORIGINS", "*")
    try:
        Settings().validate()
    except RuntimeError as exc:
        assert "JWT_SECRET" in str(exc)
        assert "FRONTEND_ORIGINS" in str(exc)
    else:
        raise AssertionError("Production must reject insecure defaults")


def test_production_rejects_wildcard_inside_origin_list(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://example")
    monkeypatch.setenv("JWT_SECRET", "a" * 64)
    monkeypatch.setenv(
        "FRONTEND_ORIGINS",
        "https://hsingfitness.github.io, *",
    )
    try:
        Settings().validate()
    except RuntimeError as exc:
        assert "FRONTEND_ORIGINS" in str(exc)
    else:
        raise AssertionError("Production must reject wildcard entries in an origin list")


def test_production_accepts_postgres_strong_secret_and_explicit_origin(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://example")
    monkeypatch.setenv("JWT_SECRET", "a" * 64)
    monkeypatch.setenv("FRONTEND_ORIGINS", "https://hsingfitness.github.io")
    Settings().validate()
