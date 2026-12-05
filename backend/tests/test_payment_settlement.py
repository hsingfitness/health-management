import os
import sys
from pathlib import Path
from types import SimpleNamespace
from decimal import Decimal

import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("payment_settlement_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from app.config import Settings, settings
from app.routers.payments import (
    _frontend_base_url,
    _handle_checkout_session_event,
    _require_account_for_digital_checkout,
    _session_matches_order,
    _with_order_params,
)


def make_order():
    return SimpleNamespace(
        id="order-123",
        amount_total=Decimal("29.99"),
        currency="aud",
        status="pending",
        items=[],
        user_id=None,
    )



def make_session(**overrides):
    session = {
        "id": "cs_test_123",
        "payment_status": "paid",
        "amount_total": 2999,
        "currency": "AUD",
        "metadata": {"order_id": "order-123", "purchase_type": "marketplace"},
    }
    session.update(overrides)
    return session


def test_paid_session_matches_order_total_currency_and_metadata():
    assert _session_matches_order(make_order(), make_session()) is True


def test_settlement_rejects_wrong_amount():
    assert _session_matches_order(make_order(), make_session(amount_total=100)) is False


def test_settlement_rejects_wrong_currency():
    assert _session_matches_order(make_order(), make_session(currency="usd")) is False


def test_settlement_rejects_wrong_order_metadata():
    assert _session_matches_order(
        make_order(), make_session(metadata={"order_id": "different-order"})
    ) is False


def test_settlement_rejects_unpaid_session():
    assert _session_matches_order(make_order(), make_session(payment_status="unpaid")) is False


def test_settlement_rejects_missing_amount_or_metadata():
    assert _session_matches_order(make_order(), make_session(amount_total=None)) is False
    assert _session_matches_order(make_order(), make_session(metadata={})) is False



def test_checkout_return_url_preserves_github_pages_repository_path(monkeypatch):
    monkeypatch.setattr(
        settings,
        "FRONTEND_BASE_URL",
        "https://hsingfitness.github.io/health-management/",
    )
    monkeypatch.setattr(settings, "FRONTEND_ORIGINS", "https://hsingfitness.github.io")
    order = SimpleNamespace(id="order-123", access_token="access-token")

    return_url = _frontend_base_url() + _with_order_params("/assessment_member.html", order)

    assert return_url == (
        "https://hsingfitness.github.io/health-management/"
        "assessment_member.html?order=order-123"
    )


def test_checkout_return_url_falls_back_to_origin_when_base_url_is_unset(monkeypatch):
    monkeypatch.setattr(settings, "FRONTEND_BASE_URL", "")
    monkeypatch.setattr(settings, "FRONTEND_ORIGINS", "https://example.github.io,https://backup.example")

    assert _frontend_base_url() == "https://example.github.io"



def test_production_frontend_base_url_must_match_cors_origin(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://app:secret@example.test:5432/app")
    monkeypatch.setenv("JWT_SECRET", "a-production-secret-that-is-long-enough-123456")
    monkeypatch.setenv("FRONTEND_ORIGINS", "https://hsingfitness.github.io")
    monkeypatch.setenv("FRONTEND_BASE_URL", "https://attacker.example/health-management")

    with pytest.raises(RuntimeError, match="FRONTEND_BASE_URL must use an origin listed"):
        Settings().validate()


def test_production_frontend_base_url_accepts_github_pages_project_path(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://app:secret@example.test:5432/app")
    monkeypatch.setenv("JWT_SECRET", "a-production-secret-that-is-long-enough-123456")
    monkeypatch.setenv("FRONTEND_ORIGINS", "https://hsingfitness.github.io")
    monkeypatch.setenv("FRONTEND_BASE_URL", "https://hsingfitness.github.io/health-management")

    Settings().validate()



def test_digital_content_checkout_requires_logged_in_account():
    checkout = {"purchase_type": "marketplace", "order_items": [{"id": "guide", "content_type": "digital_text"}]}
    with pytest.raises(Exception) as exc:
        _require_account_for_digital_checkout(checkout, None)
    assert getattr(exc.value, "status_code", None) == 401


def test_physical_product_checkout_allows_guest():
    checkout = {"purchase_type": "marketplace", "order_items": [{"id": "supplement", "content_type": "physical"}]}
    assert _require_account_for_digital_checkout(checkout, None) is None


def test_digital_content_checkout_allows_logged_in_user():
    checkout = {"purchase_type": "marketplace", "order_items": [{"id": "guide", "content_type": "digital_text"}]}
    assert _require_account_for_digital_checkout(checkout, SimpleNamespace(id="user-123")) is None


class FakeQuery:
    def __init__(self, order):
        self.order = order

    def filter(self, *_conditions):
        return self

    def first(self):
        return self.order


class FakeDB:
    def __init__(self, order):
        self.order = order
        self.commits = 0

    def query(self, _model):
        return FakeQuery(self.order)

    def commit(self):
        self.commits += 1


def make_event(event_type, session):
    return {"type": event_type, "data": {"object": session}}


def test_expired_checkout_marks_pending_order_canceled():
    order = make_order()
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.expired", {"id": "cs_test_123"}), db
    )

    assert order.status == "canceled"
    assert db.commits == 1


def test_failed_delayed_payment_marks_pending_order_canceled():
    order = make_order()
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.async_payment_failed", {"id": "cs_test_123"}), db
    )

    assert order.status == "canceled"
    assert db.commits == 1


def test_failure_event_never_downgrades_a_paid_order():
    order = make_order()
    order.status = "paid"
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.async_payment_failed", {"id": "cs_test_123"}), db
    )

    assert order.status == "paid"
    assert db.commits == 0


def test_unpaid_completed_event_keeps_order_pending():
    order = make_order()
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.completed", make_session(payment_status="unpaid")), db
    )

    assert order.status == "pending"
    assert db.commits == 0


def test_paid_completed_event_settles_matching_order():
    order = make_order()
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.completed", make_session()), db
    )

    assert order.status == "paid"
    assert db.commits == 1


def test_unrelated_stripe_event_is_ignored():
    order = make_order()
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("payment_intent.succeeded", {"id": "cs_test_123"}), db
    )

    assert order.status == "pending"
    assert db.commits == 0
