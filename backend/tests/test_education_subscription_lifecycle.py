from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.models import EducationMembership
from app.routers.education import handle_education_event, membership_is_active


_UNSET = object()


def make_membership(
    status="active",
    current_period_end=_UNSET,
    risk_flag=False,
    cancel_at_period_end=False,
    stripe_customer_id="cus_test_123",
    stripe_subscription_id="sub_test_123",
):
    if current_period_end is _UNSET:
        current_period_end = datetime.now(timezone.utc) + timedelta(days=30)
    return SimpleNamespace(
        user_id="user-123",
        status=status,
        current_period_end=current_period_end,
        risk_flag=risk_flag,
        cancel_at_period_end=cancel_at_period_end,
        stripe_customer_id=stripe_customer_id,
        stripe_subscription_id=stripe_subscription_id,
    )


class FakeQuery:
    def __init__(self, membership):
        self.membership = membership

    def filter(self, *_conditions):
        return self

    def first(self):
        return self.membership

class FakeDB:
    def __init__(self, membership):
        self.membership = membership
        self.commits = 0

    def query(self, _model):
        return FakeQuery(self.membership)

    def commit(self):
        self.commits += 1


class SQLiteDB:
    """Use real SQL filtering for tests that exercise Stripe-ID matching."""

    def __init__(self, membership):
        self.engine = create_engine("sqlite:///:memory:")
        EducationMembership.__table__.create(self.engine)
        self.session = Session(self.engine)
        self.membership = EducationMembership(
            user_id=membership.user_id,
            status=membership.status,
            current_period_end=membership.current_period_end,
            risk_flag=membership.risk_flag,
            cancel_at_period_end=membership.cancel_at_period_end,
            stripe_customer_id=membership.stripe_customer_id,
            stripe_subscription_id=membership.stripe_subscription_id,
        )
        self.session.add(self.membership)
        self.session.commit()
        self.commits = 0

    def query(self, model):
        return self.session.query(model)

    def commit(self):
        self.commits += 1
        self.session.commit()

    def close(self):
        self.session.close()
        self.engine.dispose()




def subscription_event(event_type, **overrides):
    subscription = {
        "id": "sub_test_123",
        "customer": "cus_test_123",
        "status": "active",
        "current_period_end": int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp()),
        "cancel_at_period_end": False,
    }
    subscription.update(overrides)
    return {"type": event_type, "data": {"object": subscription}}


def invoice_event(event_type, **overrides):
    invoice = {
        "id": "in_test_123",
        "customer": "cus_test_123",
        "subscription": "sub_test_123",
    }
    invoice.update(overrides)
    return {"type": event_type, "data": {"object": invoice}}


def test_subscription_created_records_stripe_ids_period_and_active_status():
    membership = make_membership(
        status="incomplete",
        current_period_end=None,
        # Checkout has already persisted the customer ID; the subscription ID
        # must be copied from the first subscription webhook.
        stripe_customer_id="cus_test_123",
        stripe_subscription_id=None,
    )
    db = SQLiteDB(membership)
    membership = db.membership
    end_timestamp = int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp())

    handle_education_event(
        subscription_event(
            "customer.subscription.created",
            current_period_end=end_timestamp,
        ),
        db,
    )

    assert membership.status == "active"
    assert membership.stripe_customer_id == "cus_test_123"
    assert membership.stripe_subscription_id == "sub_test_123"
    actual_period_end = membership.current_period_end
    if actual_period_end.tzinfo is None:
        actual_period_end = actual_period_end.replace(tzinfo=timezone.utc)
    assert actual_period_end == datetime.fromtimestamp(end_timestamp, tz=timezone.utc)
    assert db.commits == 1
    assert membership_is_active(membership)
    db.close()


def test_cancel_at_period_end_keeps_access_until_the_period_expires():
    membership = make_membership(status="active")
    db = FakeDB(membership)
    end_timestamp = int((datetime.now(timezone.utc) + timedelta(days=5)).timestamp())

    handle_education_event(
        subscription_event(
            "customer.subscription.updated",
            cancel_at_period_end=True,
            current_period_end=end_timestamp,
        ),
        db,
    )

    assert membership.cancel_at_period_end is True
    assert membership.status == "active"
    assert membership_is_active(membership)
    assert not membership_is_active(membership, now=membership.current_period_end + timedelta(seconds=1))
    assert db.commits == 1


def test_deleted_subscription_revokes_access_even_if_period_end_is_in_future():
    membership = make_membership(status="active")
    db = FakeDB(membership)

    handle_education_event(subscription_event("customer.subscription.deleted"), db)

    assert membership.status == "canceled"
    assert not membership_is_active(membership)
    assert db.commits == 1


def test_invoice_paid_renews_a_past_due_subscription():
    membership = make_membership(status="past_due")
    db = FakeDB(membership)

    handle_education_event(invoice_event("invoice.paid"), db)

    assert membership.status == "active"
    assert membership_is_active(membership)
    assert db.commits == 1


def test_invoice_payment_failed_moves_subscription_to_past_due_and_denies_access():
    membership = make_membership(status="active")
    db = FakeDB(membership)

    handle_education_event(invoice_event("invoice.payment_failed"), db)

    assert membership.status == "past_due"
    assert not membership_is_active(membership)
    assert db.commits == 1


def test_expired_active_period_is_denied():
    expired = datetime.now(timezone.utc) - timedelta(seconds=1)
    membership = make_membership(status="active", current_period_end=expired)

    assert not membership_is_active(membership)


def test_missing_period_end_fails_closed():
    membership = make_membership(status="active", current_period_end=None)

    assert not membership_is_active(membership)


def test_invoice_paid_does_not_reactivate_risk_flagged_subscription():
    membership = make_membership(status="past_due", risk_flag=True)
    db = FakeDB(membership)

    handle_education_event(invoice_event("invoice.paid"), db)

    assert membership.status == "past_due"
    assert membership.risk_flag is True
    assert not membership_is_active(membership)
    assert db.commits == 0


def test_invoice_paid_does_not_reactivate_canceled_or_incomplete_expired_subscription():
    for status in ("canceled", "incomplete_expired"):
        membership = make_membership(status=status)
        db = FakeDB(membership)

        handle_education_event(invoice_event("invoice.paid"), db)

        assert membership.status == status
        assert not membership_is_active(membership)
        assert db.commits == 0


def test_unmatched_subscription_id_and_unrelated_event_are_ignored():
    membership = make_membership(
        status="active",
        stripe_customer_id="cus_test_123",
        stripe_subscription_id="sub_existing_456",
    )
    db = SQLiteDB(membership)
    membership = db.membership

    handle_education_event(
        subscription_event("customer.subscription.updated", id="sub_unmatched_789"),
        db,
    )
    handle_education_event(
        {"type": "payment_intent.succeeded", "data": {"object": {"id": "pi_test_123"}}},
        db,
    )

    assert membership.status == "active"
    assert membership.stripe_subscription_id == "sub_existing_456"
    assert db.commits == 0
    db.close()
