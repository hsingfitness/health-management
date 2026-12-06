import re
import secrets
from datetime import datetime, timezone

import stripe
from stripe import StripeClient
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user
from ..models import EducationMembership, User
from ..rate_limit import rate_limit_dependency

router = APIRouter(prefix="/education", tags=["education"])
CONTENT_SLUGS = {"education", "fitness-index", "fitness-strength", "fitness-control", "fitness-power"}
ACTIVE_SUBSCRIPTION_STATUSES = {"active"}


def _value(obj, key, default=None):
    return obj.get(key, default) if isinstance(obj, dict) else getattr(obj, key, default)


def _as_dict(obj):
    if isinstance(obj, dict):
        return obj
    if hasattr(obj, "to_dict"):
        return obj.to_dict()
    return dict(obj) if obj is not None else {}


def _identifier(value):
    return value if isinstance(value, str) else _value(value, "id")


def membership_is_active(membership, now=None):
    """Fail closed unless Stripe confirms a live, unflagged subscription period."""
    if not membership or membership.risk_flag or membership.status not in ACTIVE_SUBSCRIPTION_STATUSES:
        return False
    period_end = membership.current_period_end
    if period_end is None:
        return False
    if period_end.tzinfo is None:
        period_end = period_end.replace(tzinfo=timezone.utc)
    return period_end > (now or datetime.now(timezone.utc))


def _current_membership(db, user_id):
    return db.query(EducationMembership).filter(EducationMembership.user_id == str(user_id)).first()


def _membership_response(membership):
    return {
        "active": membership_is_active(membership),
        "status": membership.status if membership else "inactive",
        "current_period_end": membership.current_period_end.isoformat() if membership and membership.current_period_end else None,
        "cancel_at_period_end": bool(membership.cancel_at_period_end) if membership else False,
        "requires_review": bool(membership and membership.risk_flag),
        "checkout_enabled": bool(settings.STRIPE_SECRET_KEY and settings.EDUCATION_STRIPE_PRICE_ID and (not membership or not membership.stripe_subscription_id or membership.status in {"canceled", "incomplete_expired"})),
        "portal_enabled": bool(membership and membership.stripe_customer_id and settings.STRIPE_SECRET_KEY),
    }


def _frontend_base_url():
    configured = settings.FRONTEND_BASE_URL.strip().rstrip("/")
    if configured:
        return configured
    origins = settings.FRONTEND_ORIGINS.strip()
    if origins and origins != "*":
        return origins.split(",")[0].strip().rstrip("/") + "/health-management"
    raise HTTPException(status_code=503, detail="Frontend redirect URL is not configured.")


def _unix_datetime(value):
    return datetime.fromtimestamp(int(value), tz=timezone.utc) if value else None


@router.get("/access")
def education_access(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return _membership_response(_current_membership(db, current_user.id))


@router.get("/content/{slug}")
def education_content(slug: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if slug not in CONTENT_SLUGS:
        raise HTTPException(status_code=404, detail="Education page not found.")
    if not membership_is_active(_current_membership(db, current_user.id)):
        raise HTTPException(status_code=403, detail="An active Education membership is required.")
    row = db.execute(
        text("SELECT title, content_html, translations FROM private.education_content WHERE slug = :slug"),
        {"slug": slug},
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=503, detail="This Education course is being prepared.")
    return {"slug": slug, "title": row["title"], "html": row["content_html"], "translations": row["translations"] or {}}


@router.post("/checkout")
def create_education_checkout(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _rate_limit: None = Depends(rate_limit_dependency("education-checkout", 5, 900)),
):
    if not settings.STRIPE_SECRET_KEY or not settings.EDUCATION_STRIPE_PRICE_ID:
        raise HTTPException(status_code=503, detail="Education membership checkout is not configured yet.")
    membership = _current_membership(db, current_user.id)
    if membership_is_active(membership):
        raise HTTPException(status_code=409, detail="Your Education membership is already active.")
    if membership and membership.risk_flag:
        raise HTTPException(status_code=403, detail="Your membership requires a manual payment review.")
    if membership and membership.stripe_subscription_id and membership.status not in {"canceled", "incomplete_expired"}:
        raise HTTPException(status_code=409, detail="An existing subscription needs attention. Use Manage subscription before starting another one.")

    client = StripeClient(settings.STRIPE_SECRET_KEY, max_network_retries=2)
    try:
        price = client.v1.prices.retrieve(settings.EDUCATION_STRIPE_PRICE_ID)
        if not price.active or not price.recurring or str(price.currency).lower() != "aud":
            raise HTTPException(status_code=503, detail="The Education Stripe Price must be active, recurring and denominated in AUD.")

        if membership is None:
            membership = EducationMembership(user_id=str(current_user.id), status="inactive")
            db.add(membership)
            db.commit()
            db.refresh(membership)

        if not membership.stripe_customer_id:
            customer = client.v1.customers.create(
                params={
                    "email": current_user.email,
                    "name": current_user.name,
                    "metadata": {"hm_user_id": str(current_user.id), "purpose": "education_membership"},
                },
                options={"idempotency_key": f"hm-education-customer-{current_user.id}"},
            )
            membership.stripe_customer_id = customer.id
            db.commit()

        # Mark the pending attempt before contacting Checkout so a fast webhook\n        # cannot be overwritten by a late "incomplete" write.\n        if membership.status in {"canceled", "incomplete_expired"}:\n            membership.stripe_subscription_id = None\n        membership.status = "incomplete"\n        membership.current_period_end = None\n        membership.cancel_at_period_end = False\n        db.commit()\n\n        key = (request.headers.get("idempotency-key") or "").strip()
        if not re.fullmatch(r"[A-Za-z0-9._:-]{8,128}", key):
            key = secrets.token_urlsafe(24)
        base = _frontend_base_url()
        session = client.v1.checkout.sessions.create(
            params={
                "mode": "subscription",
                "customer": membership.stripe_customer_id,
                "client_reference_id": str(current_user.id),
                "line_items": [{"price": settings.EDUCATION_STRIPE_PRICE_ID, "quantity": 1}],
                "success_url": f"{base}/education.html?checkout=success&session_id={{CHECKOUT_SESSION_ID}}",
                "cancel_url": f"{base}/education-membership.html?checkout=canceled",
                "metadata": {"purpose": "education_membership", "user_id": str(current_user.id)},
                "subscription_data": {"metadata": {"purpose": "education_membership", "user_id": str(current_user.id)}},
            },
            options={"idempotency_key": key},
        )
    except HTTPException:
        raise
    except stripe.StripeError:
        raise HTTPException(status_code=502, detail="Stripe could not start the Education checkout. Please try again.")

    return {"checkout_url": session.url}


@router.post("/portal")
def create_education_portal(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    membership = _current_membership(db, current_user.id)
    if not membership or not membership.stripe_customer_id or not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=404, detail="No Education billing account was found.")
    client = StripeClient(settings.STRIPE_SECRET_KEY, max_network_retries=2)
    try:
        portal = client.v1.billing_portal.sessions.create(params={
            "customer": membership.stripe_customer_id,
            "return_url": _frontend_base_url() + "/education-membership.html",
        })
    except stripe.StripeError:
        raise HTTPException(status_code=502, detail="Stripe could not open subscription management.")
    return {"portal_url": portal.url}


def _find_membership(db, customer_id=None, subscription_id=None):
    if subscription_id:
        row = db.query(EducationMembership).filter(EducationMembership.stripe_subscription_id == subscription_id).first()
        if row:
            return row
    if customer_id:
        query = db.query(EducationMembership).filter(EducationMembership.stripe_customer_id == customer_id)
        if subscription_id:
            query = query.filter(
                (EducationMembership.stripe_subscription_id == subscription_id)
                | (EducationMembership.stripe_subscription_id.is_(None))
            )
        return query.first()
    return None


def _subscription_id_from_invoice(invoice):
    data = _as_dict(invoice)
    direct = data.get("subscription")
    if direct:
        return _identifier(direct)
    parent = data.get("parent") or {}
    details = parent.get("subscription_details") or {}
    return _identifier(details.get("subscription"))


def handle_education_event(event, db):
    """Apply verified Stripe subscription and subscription-risk events."""
    event_type = _value(event, "type")
    obj = _value(_value(event, "data", {}), "object", {})
    data = _as_dict(obj)

    if event_type == "checkout.session.completed" and data.get("mode") == "subscription":
        customer_id = _identifier(data.get("customer"))
        subscription_id = _identifier(data.get("subscription"))
        membership = _find_membership(db, customer_id, subscription_id)
        if membership:
            membership.stripe_customer_id = customer_id or membership.stripe_customer_id
            membership.stripe_subscription_id = subscription_id or membership.stripe_subscription_id
            if membership.status not in ACTIVE_SUBSCRIPTION_STATUSES:
                membership.status = "incomplete"
            db.commit()
        return

    if event_type in ("customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"):
        customer_id = _identifier(data.get("customer"))
        subscription_id = _identifier(data.get("id"))
        membership = _find_membership(db, customer_id, subscription_id)
        if not membership:
            return
        membership.stripe_customer_id = customer_id or membership.stripe_customer_id
        membership.stripe_subscription_id = subscription_id or membership.stripe_subscription_id
        membership.status = "canceled" if event_type == "customer.subscription.deleted" else str(data.get("status") or "inactive")
        membership.current_period_end = _unix_datetime(data.get("current_period_end"))
        membership.cancel_at_period_end = bool(data.get("cancel_at_period_end", False))
        db.commit()
        return

    if event_type in ("invoice.paid", "invoice.payment_failed"):
        customer_id = _identifier(data.get("customer"))
        subscription_id = _subscription_id_from_invoice(data)
        membership = _find_membership(db, customer_id, subscription_id)
        if not membership or (subscription_id and membership.stripe_subscription_id != subscription_id):
            return
        if not membership.risk_flag and membership.status not in {"canceled", "incomplete_expired"}:
            membership.status = "active" if event_type == "invoice.paid" else "past_due"
            db.commit()
        return

    if event_type not in ("charge.dispute.created", "charge.refunded", "radar.early_fraud_warning.created"):
        return
    if event_type == "charge.refunded" and not data.get("refunded"):
        return
    if event_type == "radar.early_fraud_warning.created" and data.get("actionable") is False:
        return
    if not settings.STRIPE_SECRET_KEY:
        return

    client = StripeClient(settings.STRIPE_SECRET_KEY, max_network_retries=2)
    charge_data = data
    if event_type in ("charge.dispute.created", "radar.early_fraud_warning.created"):
        charge_id = _identifier(data.get("charge"))
        if not charge_id:
            return
        charge_data = _as_dict(client.v1.charges.retrieve(charge_id))
    invoice_id = _identifier(charge_data.get("invoice"))
    if not invoice_id:
        return
    invoice_data = _as_dict(client.v1.invoices.retrieve(invoice_id))
    subscription_id = _subscription_id_from_invoice(invoice_data)
    customer_id = _identifier(charge_data.get("customer") or invoice_data.get("customer"))
    membership = _find_membership(db, customer_id, subscription_id)
    if membership and subscription_id and membership.stripe_subscription_id == subscription_id:
        membership.risk_flag = True
        membership.status = "review_required"
        db.commit()
