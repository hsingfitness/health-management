from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.routers.education import membership_is_active


def make_membership(status="active", end=None, risk_flag=False):
    return SimpleNamespace(
        status=status,
        current_period_end=end if end is not None else datetime.now(timezone.utc) + timedelta(days=1),
        risk_flag=risk_flag,
    )


def test_active_subscription_with_future_period_is_allowed():
    assert membership_is_active(make_membership())


def test_inactive_and_past_due_subscriptions_are_denied():
    assert not membership_is_active(make_membership(status="inactive"))
    assert not membership_is_active(make_membership(status="past_due"))
    assert not membership_is_active(make_membership(status="trialing"))


def test_expired_subscription_is_denied():
    end = datetime.now(timezone.utc) - timedelta(seconds=1)
    assert not membership_is_active(make_membership(end=end))


def test_payment_risk_flag_overrides_active_status():
    assert not membership_is_active(make_membership(risk_flag=True))


def test_missing_membership_or_period_end_fails_closed():
    assert not membership_is_active(None)
    missing_period = SimpleNamespace(status="active", current_period_end=None, risk_flag=False)
    assert not membership_is_active(missing_period)
