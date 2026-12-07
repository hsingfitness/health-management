from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

from app.routers.education import membership_is_active


def make_membership(status="active", end=None, risk_flag=False):
    return SimpleNamespace(
        status=status,
        current_period_end=end if end is not None else datetime.now(timezone.utc) + timedelta(days=1),
        risk_flag=risk_flag,
        cancel_at_period_end=False,
        stripe_customer_id=None,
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


class FakeMembershipQuery:
    def __init__(self, membership):
        self.membership = membership

    def filter(self, *_conditions):
        return self

    def first(self):
        return self.membership


class FakeMappings:
    def __init__(self, row):
        self.row = row

    def first(self):
        return self.row


class FakeContentResult:
    def __init__(self, row):
        self.row = row

    def mappings(self):
        return FakeMappings(self.row)


class FakeEducationDB:
    def __init__(self, membership, content=None):
        self.membership = membership
        self.content = content or {
            "title": "Education",
            "content_html": "<article>Private lesson</article>",
            "translations": {},
        }

    def query(self, _model):
        return FakeMembershipQuery(self.membership)

    def execute(self, *_args, **_kwargs):
        return FakeContentResult(self.content)


def test_education_content_requires_subscription_not_assessment_plan():
    from app.routers.education import education_content

    active_subscription = make_membership()
    for plan in ("free", "member", "vip"):
        user = SimpleNamespace(id="user-123", plan=plan)
        result = education_content(
            "education",
            db=FakeEducationDB(active_subscription),
            current_user=user,
        )
        assert result["html"] == "<article>Private lesson</article>", plan


def test_vip_assessment_plan_without_education_subscription_is_denied():
    from fastapi import HTTPException
    from app.routers.education import education_content

    vip_user = SimpleNamespace(id="user-123", plan="vip")
    with pytest.raises(HTTPException) as exc:
        education_content(
            "education",
            db=FakeEducationDB(None),
            current_user=vip_user,
        )
    assert exc.value.status_code == 403


def test_education_access_status_reflects_subscription_for_all_assessment_plans():
    from app.routers.education import education_access

    active_subscription = make_membership()
    for plan in ("free", "member", "vip"):
        user = SimpleNamespace(id="user-123", plan=plan)
        result = education_access(
            db=FakeEducationDB(active_subscription),
            current_user=user,
        )
        assert result["active"] is True, plan


def test_education_content_denies_flagged_or_expired_subscription():
    from fastapi import HTTPException
    from app.routers.education import education_content

    user = SimpleNamespace(id="user-123", plan="vip")
    expired = make_membership(end=datetime.now(timezone.utc) - timedelta(seconds=1))
    flagged = make_membership(risk_flag=True)
    for membership in (expired, flagged):
        with pytest.raises(HTTPException) as exc:
            education_content(
                "education",
                db=FakeEducationDB(membership),
                current_user=user,
            )
        assert exc.value.status_code == 403
