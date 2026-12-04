import os
import sys
from pathlib import Path
from types import SimpleNamespace

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("payment_settlement_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from app.routers.payments import _session_matches_order


def make_order():
    return SimpleNamespace(
        id="order-123",
        amount_total=Decimal("29.99"),
        currency="aud",
    )


from decimal import Decimal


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
