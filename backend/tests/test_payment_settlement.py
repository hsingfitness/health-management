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
    _checkout_idempotency_key,
    _checkout_request_hash,
    _existing_checkout_response,
    _frontend_base_url,
    _handle_checkout_session_event,
    _require_account_for_digital_checkout,
    _handle_charge_refunded_event,
    _finalize_order,
    _session_matches_order,
    _with_order_params,
)
from app.schemas import CheckoutRequest
from starlette.requests import Request
import app.routers.payments as payments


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


def make_request(headers=None):
    raw_headers = [
        (key.lower().encode("latin-1"), value.encode("latin-1"))
        for key, value in (headers or {}).items()
    ]
    return Request({"type": "http", "method": "POST", "path": "/", "headers": raw_headers})


def test_checkout_idempotency_key_uses_client_key():
    request = make_request({"Idempotency-Key": "cart-attempt-123456"})
    assert _checkout_idempotency_key(request) == "cart-attempt-123456"


def test_checkout_idempotency_key_is_generated_for_legacy_callers():
    first = _checkout_idempotency_key(make_request())
    second = _checkout_idempotency_key(make_request())
    assert first != second
    assert len(first) >= 32


def test_checkout_idempotency_key_rejects_invalid_input():
    request = make_request({"Idempotency-Key": "contains spaces"})
    with pytest.raises(Exception) as exc:
        _checkout_idempotency_key(request)
    assert getattr(exc.value, "status_code", None) == 400


def test_checkout_request_hash_is_stable_when_cart_order_changes():
    payload = CheckoutRequest(
        items=[{"product_id": "b", "quantity": 1}, {"product_id": "a", "quantity": 2}],
        success_path="/marketplace.html?checkout=success",
        cancel_path="/marketplace.html?checkout=canceled",
    )
    checkout = {
        "purchase_type": "marketplace",
        "order_items": [
            {"id": "b", "name": "B", "price": 10.0, "qty": 1, "quantity": 1, "type": "marketplace", "content_type": "physical"},
            {"id": "a", "name": "A", "price": 5.0, "qty": 2, "quantity": 2, "type": "marketplace", "content_type": "physical"},
        ],
        "line_items": [{"price": "price_b", "quantity": 1}, {"price": "price_a", "quantity": 2}],
        "requires_shipping": True,
        "amount_total": 20.0,
        "currency": "aud",
    }
    reversed_checkout = dict(checkout, order_items=list(reversed(checkout["order_items"])))
    reversed_payload = CheckoutRequest(
        items=[{"product_id": "a", "quantity": 2}, {"product_id": "b", "quantity": 1}],
        success_path="/marketplace.html?checkout=success",
        cancel_path="/marketplace.html?checkout=canceled",
    )

    assert _checkout_request_hash(checkout, payload, None) == _checkout_request_hash(reversed_checkout, reversed_payload, None)


def test_existing_checkout_key_cannot_be_reused_for_another_cart():
    order = SimpleNamespace(
        id="order-123",
        checkout_request_hash="first-request",
        user_id=None,
        status="pending",
        stripe_session_id=None,
        access_token="token",
    )
    with pytest.raises(Exception) as exc:
        _existing_checkout_response(order, "different-request", None, FakeDB(order))
    assert getattr(exc.value, "status_code", None) == 409


def test_existing_canceled_order_requires_a_new_checkout_key():
    order = SimpleNamespace(
        id="order-123",
        checkout_request_hash="request-hash",
        user_id=None,
        status="canceled",
        stripe_session_id=None,
        access_token="token",
    )
    with pytest.raises(Exception) as exc:
        _existing_checkout_response(order, "request-hash", None, FakeDB(order))
    assert getattr(exc.value, "status_code", None) == 410


def test_existing_paid_order_cannot_be_restarted():
    order = SimpleNamespace(
        id="order-123",
        checkout_request_hash="request-hash",
        user_id=None,
        status="paid",
        stripe_session_id=None,
        access_token="token",
    )
    with pytest.raises(Exception) as exc:
        _existing_checkout_response(order, "request-hash", None, FakeDB(order))
    assert getattr(exc.value, "status_code", None) == 409


class FakeStripeSession(dict):
    def __getattr__(self, name):
        return self.get(name)


def test_existing_open_checkout_reuses_the_same_stripe_session(monkeypatch):
    order = SimpleNamespace(
        id="order-123",
        checkout_request_hash="request-hash",
        user_id=None,
        status="pending",
        stripe_session_id="cs_test_123",
        access_token="token",
    )
    monkeypatch.setattr(
        payments.stripe.checkout.Session,
        "retrieve",
        lambda _session_id: FakeStripeSession(status="open", url="https://checkout.stripe.test/session"),
    )

    response = _existing_checkout_response(order, "request-hash", None, FakeDB(order))

    assert response.checkout_url == "https://checkout.stripe.test/session"
    assert response.order_id == "order-123"
    assert response.order_access_token == "token"


def test_expired_existing_checkout_is_marked_canceled(monkeypatch):
    order = SimpleNamespace(
        id="order-123",
        checkout_request_hash="request-hash",
        user_id=None,
        status="pending",
        stripe_session_id="cs_test_123",
        access_token="token",
    )
    db = FakeDB(order)
    monkeypatch.setattr(
        payments.stripe.checkout.Session,
        "retrieve",
        lambda _session_id: FakeStripeSession(status="expired", url=None),
    )

    with pytest.raises(Exception) as exc:
        _existing_checkout_response(order, "request-hash", None, db)

    assert getattr(exc.value, "status_code", None) == 410
    assert order.status == "canceled"
    assert db.commits == 1



@pytest.mark.parametrize("content_type", ["digital_video", "digital_pdf", "digital_bundle"])
def test_video_and_pdf_checkout_requires_a_customer_account(content_type):
    checkout = {"purchase_type": "marketplace", "order_items": [{"id": "hkw-resource", "content_type": content_type}]}
    with pytest.raises(Exception) as exc:
        _require_account_for_digital_checkout(checkout, None)
    assert getattr(exc.value, "status_code", None) == 401


def test_full_charge_refund_revokes_order_entitlement():
    order = make_order()
    order.stripe_payment_intent_id = "pi_refunded_123"
    db = FakeDB(order)
    event = {
        "type": "charge.refunded",
        "data": {"object": {"refunded": True, "payment_intent": "pi_refunded_123"}},
    }

    _handle_charge_refunded_event(event, db)

    assert order.status == "refunded"
    assert db.commits == 1


def test_refunded_order_cannot_be_reactivated_by_checkout_event_replay():
    order = make_order()
    order.status = "refunded"
    db = FakeDB(order)

    _handle_checkout_session_event(
        make_event("checkout.session.completed", make_session()), db
    )

    assert order.status == "refunded"
    assert db.commits == 0


def test_finalization_does_not_restore_refunded_order():
    order = make_order()
    order.status = "refunded"
    db = FakeDB(order)

    _finalize_order(order, db, make_session())

    assert order.status == "refunded"
    assert db.commits == 0
