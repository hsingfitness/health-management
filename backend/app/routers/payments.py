import hashlib
import json
import re
import secrets
from decimal import Decimal, ROUND_HALF_UP

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, get_current_user_optional
from ..models import Order, Product, User
from ..schemas import CheckoutRequest, CheckoutResponse, OrderOut
from ..rate_limit import rate_limit_dependency
from .education import handle_education_event

router = APIRouter(prefix="/payments", tags=["payments"])

PLAN_PRODUCT_IDS = {"plan-member": "member", "plan-vip": "vip"}
PLAN_PRICES = {"plan-member": 200.00, "plan-vip": 100.00}
PLAN_NAMES = {
    "plan-member": "Member Health Dashboard — One-off unlock",
    "plan-vip": "VIP Wellness Review — Upgrade",
}
MAX_MARKETPLACE_QUANTITY = 99

MARKETPLACE_CURRENCY = "aud"


def _checkout_idempotency_key(request: Request) -> str:
    """Read a high-entropy client operation key, or create one for legacy callers."""
    key = (request.headers.get("idempotency-key") or "").strip()
    if not key:
        return secrets.token_urlsafe(32)
    if not re.fullmatch(r"[A-Za-z0-9._:-]{8,128}", key):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid checkout idempotency key.",
        )
    return key


def _checkout_request_hash(checkout: dict, payload: CheckoutRequest, current_user: User | None) -> str:
    """Bind one key to one exact cart, account, and redirect destination."""
    canonical = {
        "purchase_type": checkout["purchase_type"],
        "items": sorted(checkout["order_items"], key=lambda item: item["id"]),
        "line_items": sorted(checkout["line_items"], key=lambda item: json.dumps(item, sort_keys=True)),
        "requires_shipping": bool(checkout.get("requires_shipping")),
        "amount_total": format(Decimal(str(checkout["amount_total"])).quantize(Decimal("0.01")), "f"),
        "currency": checkout["currency"].lower(),
        "user_id": str(current_user.id) if current_user else None,
        "success_path": payload.success_path,
        "cancel_path": payload.cancel_path,
    }
    encoded = json.dumps(canonical, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _existing_checkout_response(
    order: Order,
    request_hash: str,
    current_user: User | None,
    db: Session,
) -> CheckoutResponse | None:
    """Return the existing live Checkout URL, or reject a reused/closed key."""
    expected_user_id = str(current_user.id) if current_user else None
    if (
        order.checkout_request_hash != request_hash
        or order.user_id != expected_user_id
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This checkout key is already associated with a different cart or account.",
        )

    if order.status == "canceled":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="This checkout attempt has expired or was canceled. Start a new checkout.",
        )
    if order.status == "paid":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This order is already paid. Check your order history before trying again.",
        )

    if not order.stripe_session_id:
        # A previous request may have stopped after persisting the order but
        # before receiving Stripe's response. Recreate with the same Stripe
        # idempotency key below; Stripe will return the original Session.
        return None

    try:
        session = stripe.checkout.Session.retrieve(order.stripe_session_id)
    except stripe.error.StripeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The existing checkout session could not be checked. Please retry shortly.",
        )

    if session.get("status") == "expired":
        order.status = "canceled"
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="This checkout attempt has expired. Start a new checkout.",
        )
    if session.get("status") == "open" and session.get("url"):
        return CheckoutResponse(
            checkout_url=session.url,
            order_id=str(order.id),
            order_access_token=order.access_token,
        )

    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="Payment is already processing or this checkout is no longer open. Check your order status before retrying.",
    )


def _verify_marketplace_price(product: Product) -> None:
    """Require a live one-time Stripe Price that matches the local AUD catalogue."""
    try:
        stripe_price = stripe.Price.retrieve(product.stripe_price_id)
    except stripe.error.StripeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Stripe Price ID could not be verified for product: {product.id}",
        )

    expected_amount = round(float(product.price) * 100)
    if (
        not stripe_price.get("active")
        or stripe_price.get("type") != "one_time"
        or stripe_price.get("currency") != MARKETPLACE_CURRENCY
        or stripe_price.get("unit_amount") != expected_amount
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Stripe Price configuration does not match the AUD catalogue for product: {product.id}",
        )


def _frontend_base_url() -> str:
    # GitHub Pages project sites live below /<repository>/; CORS origins do not
    # include that path, so checkout redirects need a separate full base URL.
    configured_base = settings.FRONTEND_BASE_URL.strip()
    if configured_base:
        return configured_base.rstrip("/")

    origins = settings.FRONTEND_ORIGINS.strip()
    if origins in ("", "*"):
        return "http://localhost:8080"
    return origins.split(",")[0].strip().rstrip("/")


def _with_order_params(path: str, order: Order) -> str:
    path = path if path.startswith("/") else "/" + path
    joiner = "&" if "?" in path else "?"
    # Keep bearer credentials out of URLs: they can leak through browser history,
    # copied links, analytics, and referrer headers. Authenticated plan purchases
    # are verified through the user's session; guest order access uses the token
    # returned in the checkout API response via a request header when needed.
    return f"{path}{joiner}order={order.id}"


def _plan_checkout(payload: CheckoutRequest, current_user: User | None):
    if current_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Please log in before purchasing a plan.")

    plan_items = [item for item in payload.items if item.id in PLAN_PRODUCT_IDS]
    if len(plan_items) != len(payload.items) or len(plan_items) != 1 or plan_items[0].qty != 1:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Plan checkout supports one plan item at a time.")

    item = plan_items[0]
    price = PLAN_PRICES[item.id]
    name = PLAN_NAMES[item.id]
    return {
        "purchase_type": "plan",
        "order_items": [{"id": item.id, "name": name, "price": price, "qty": 1, "type": "plan"}],
        "line_items": [{
            "price_data": {
                "currency": "usd",
                "product_data": {"name": name},
                "unit_amount": round(price * 100),
            },
            "quantity": 1,
        }],
        "amount_total": price,
        "currency": "usd",
        "requires_shipping": False,
    }


def _require_account_for_digital_checkout(checkout: dict, current_user: User | None) -> None:
    """Digital content must be attached to an account so the buyer can unlock it later."""
    has_digital_content = any(
        str((item or {}).get("content_type") or "").startswith("digital_")
        for item in checkout.get("order_items", [])
    )
    if has_digital_content and current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please log in before purchasing digital content so it can be linked to your account.",
        )


def _marketplace_checkout(payload: CheckoutRequest, db: Session):
    if not payload.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart must contain at least one item.")

    quantities: dict[str, int] = {}
    for item in payload.items:
        product_id = item.product_id or item.id
        quantity = item.quantity if item.quantity is not None else item.qty
        if not product_id:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Each item requires product_id.")
        if not isinstance(quantity, int) or quantity <= 0 or quantity > MAX_MARKETPLACE_QUANTITY:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Quantity must be an integer from 1 to 99.")
        quantities[product_id] = quantities.get(product_id, 0) + quantity
        if quantities[product_id] > MAX_MARKETPLACE_QUANTITY:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Quantity must be an integer from 1 to 99.")

    products = db.query(Product).filter(Product.id.in_(quantities.keys())).all()
    by_id = {p.id: p for p in products}
    missing = [pid for pid in quantities if pid not in by_id]
    if missing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown product_id: {missing[0]}")

    line_items = []
    order_items = []
    amount_total = 0.0
    requires_shipping = False
    for product_id, quantity in quantities.items():
        product = by_id[product_id]
        if not product.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Product is not active: {product_id}")
        if not product.stripe_price_id:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=f"Stripe Price ID is not configured for product: {product_id}")
        _verify_marketplace_price(product)
        unit_price = float(product.price)
        if not str(product.content_type or "").startswith("digital_"):
            requires_shipping = True
        order_items.append({
            "id": product.id,
            "product_id": product.id,
            "name": product.name,
            "price": unit_price,
            "qty": quantity,
            "quantity": quantity,
            "type": "marketplace",
            "content_type": product.content_type,
        })
        line_items.append({"price": product.stripe_price_id, "quantity": quantity})
        amount_total += unit_price * quantity

    return {
        "purchase_type": "marketplace",
        "order_items": order_items,
        "line_items": line_items,
        "amount_total": amount_total,
        "currency": MARKETPLACE_CURRENCY,
        "requires_shipping": requires_shipping,
    }


@router.post("/create-checkout-session", response_model=CheckoutResponse)
def create_checkout_session(
    payload: CheckoutRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
    _rate_limit: None = Depends(rate_limit_dependency("checkout", 5, 900)),
):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Payments aren't configured yet. Set STRIPE_SECRET_KEY on the server.")

    stripe.api_key = settings.STRIPE_SECRET_KEY

    purchase_type = (payload.type or "").lower()
    has_plan_item = any((item.product_id or item.id) in PLAN_PRODUCT_IDS for item in payload.items)
    if purchase_type in ("member", "vip", "plan") or has_plan_item:
        checkout = _plan_checkout(payload, current_user)
    elif purchase_type in ("", "marketplace"):
        checkout = _marketplace_checkout(payload, db)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported checkout type.")

    if checkout["purchase_type"] == "marketplace":
        _require_account_for_digital_checkout(checkout, current_user)

    idempotency_key = _checkout_idempotency_key(request)
    request_hash = _checkout_request_hash(checkout, payload, current_user)

    order = db.query(Order).filter(Order.checkout_idempotency_key == idempotency_key).first()
    if order:
        existing_response = _existing_checkout_response(order, request_hash, current_user, db)
        if existing_response:
            return existing_response
    else:
        order = Order(
            user_id=str(current_user.id) if current_user else None,
            items=checkout["order_items"],
            amount_total=checkout["amount_total"],
            currency=checkout["currency"],
            status="pending",
            access_token=secrets.token_urlsafe(32),
            checkout_idempotency_key=idempotency_key,
            checkout_request_hash=request_hash,
        )
        db.add(order)
        try:
            db.commit()
            db.refresh(order)
        except IntegrityError:
            # Another request with the same key may have inserted the order
            # milliseconds earlier. Recover that row and reuse its Stripe key.
            db.rollback()
            order = db.query(Order).filter(Order.checkout_idempotency_key == idempotency_key).first()
            if not order:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Checkout is already being started. Please retry shortly.",
                )
            existing_response = _existing_checkout_response(order, request_hash, current_user, db)
            if existing_response:
                return existing_response

    base_url = _frontend_base_url()
    session_options = dict(
        mode="payment",
        line_items=checkout["line_items"],
        success_url=f"{base_url}{_with_order_params(payload.success_path, order)}",
        cancel_url=f"{base_url}{payload.cancel_path if payload.cancel_path.startswith('/') else '/' + payload.cancel_path}",
        metadata={"order_id": str(order.id), "purchase_type": checkout["purchase_type"]},
    )
    if checkout.get("requires_shipping"):
        session_options["shipping_address_collection"] = {"allowed_countries": ["AU"]}
        session_options["phone_number_collection"] = {"enabled": True}

    try:
        # A stable server-side key covers retries even if the process loses
        # Stripe's response before it can save stripe_session_id locally.
        session = stripe.checkout.Session.create(
            **session_options,
            idempotency_key=f"hm-checkout-order-{order.id}",
        )
    except stripe.error.StripeError:
        # Keep the pending order and key: a retry must reuse the same Stripe
        # operation rather than creating a fresh order/session after a timeout.
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Payment provider error. Please try again later.")

    order.stripe_session_id = session.id
    db.commit()
    return CheckoutResponse(checkout_url=session.url, order_id=str(order.id), order_access_token=order.access_token)


def _session_matches_order(order: Order, session: dict) -> bool:
    """Only settle an order when the paid Stripe session matches its stored total."""
    amount_total = session.get("amount_total")
    currency = session.get("currency")
    metadata = session.get("metadata") or {}
    if not isinstance(amount_total, int) or isinstance(amount_total, bool):
        return False
    expected_amount = int((Decimal(str(order.amount_total)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    return (
        session.get("payment_status") == "paid"
        and amount_total == expected_amount
        and isinstance(currency, str)
        and currency.lower() == str(order.currency).lower()
        and metadata.get("order_id") == str(order.id)
    )


def _finalize_order(order: Order, db: Session, session: dict | None = None) -> None:
    # Refund/dispute states are terminal for entitlement purposes. A replayed
    # Checkout completion event must never restore access after a refund.
    if order.status in {"paid", "refunded", "disputed"}:
        return
    order.status = "paid"
    if session:
        shipping_details = session.get("shipping_details")
        customer_details = session.get("customer_details") or {}
        if shipping_details:
            order.shipping_details = {
                "name": shipping_details.get("name"),
                "address": shipping_details.get("address") or {},
                "phone": customer_details.get("phone"),
            }
        payment_intent = session.get("payment_intent")
        if payment_intent:
            order.stripe_payment_intent_id = payment_intent if isinstance(payment_intent, str) else payment_intent.get("id")
    plan_ids = [PLAN_PRODUCT_IDS[i["id"]] for i in (order.items or []) if i.get("id") in PLAN_PRODUCT_IDS]
    if plan_ids and order.user_id:
        user = db.query(User).filter(User.id == order.user_id).first()
        if user:
            new_plan = "vip" if "vip" in plan_ids else "member"
            if new_plan == "vip" or user.plan != "vip":
                user.plan = new_plan
    db.commit()


@router.post("/orders/{order_id}/verify", response_model=OrderOut)
def verify_order(order_id: str, request: Request, db: Session = Depends(get_db), current_user: User | None = Depends(get_current_user_optional)):
    order = db.query(Order).filter(Order.id == order_id).first()
    # Access credentials are accepted only in headers, never in URLs.
    token = request.headers.get("x-order-access-token")
    owns_order = order and current_user and order.user_id == str(current_user.id)
    has_token = order and order.access_token and token and secrets.compare_digest(order.access_token, token)
    if not order or not (owns_order or has_token):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if order.status not in {"paid", "refunded", "disputed"} and order.stripe_session_id and settings.STRIPE_SECRET_KEY:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            session = stripe.checkout.Session.retrieve(order.stripe_session_id)
            if _session_matches_order(order, session):
                _finalize_order(order, db, session)
        except stripe.error.StripeError:
            pass

    return OrderOut(id=str(order.id), items=order.items, amount_total=float(order.amount_total), currency=order.currency, status=order.status, delivery_status=order.delivery_status, shipping_carrier=order.shipping_carrier, tracking_number=order.tracking_number, tracking_url=order.tracking_url, shipped_at=order.shipped_at, delivered_at=order.delivered_at, created_at=order.created_at)


def _handle_checkout_session_event(event: dict, db: Session) -> None:
    """Apply a verified Checkout event without overwriting a settled order."""
    event_type = event.get("type")
    if event_type not in (
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.async_payment_failed",
        "checkout.session.expired",
    ):
        return

    session = event["data"]["object"]
    order = db.query(Order).filter(Order.stripe_session_id == session["id"]).first()
    if not order:
        return

    if event_type in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        # A completed Checkout flow is not necessarily a settled payment
        # when delayed payment methods are enabled.
        if _session_matches_order(order, session):
            _finalize_order(order, db, session)
        return

    # Expired sessions and failed delayed payments should not remain in the
    # customer order list as permanently pending. Never downgrade a paid order.
    if order.status == "pending":
        order.status = "canceled"
        db.commit()


def _handle_charge_refunded_event(event: dict, db: Session) -> None:
    """Revoke digital access after Stripe confirms a full charge refund."""
    if event.get("type") != "charge.refunded":
        return
    charge = event.get("data", {}).get("object", {})
    if not charge.get("refunded"):
        return
    payment_intent = charge.get("payment_intent")
    if isinstance(payment_intent, dict):
        payment_intent = payment_intent.get("id")
    if not isinstance(payment_intent, str) or not payment_intent:
        return
    order = db.query(Order).filter(Order.stripe_payment_intent_id == payment_intent).first()
    if order and order.status != "refunded":
        order.status = "refunded"
        db.commit()


@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Webhook not configured.")
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid webhook signature.")
    _handle_checkout_session_event(event, db)
    _handle_charge_refunded_event(event, db)
    handle_education_event(event, db)
    return {"received": True}


@router.get("/orders", response_model=list[OrderOut])
def list_my_orders(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    orders = db.query(Order).filter(Order.user_id == str(current_user.id)).order_by(Order.created_at.desc()).all()
    return [OrderOut(id=str(o.id), items=o.items, amount_total=float(o.amount_total), currency=o.currency, status=o.status, delivery_status=o.delivery_status, shipping_carrier=o.shipping_carrier, tracking_number=o.tracking_number, tracking_url=o.tracking_url, shipped_at=o.shipped_at, delivered_at=o.delivered_at, created_at=o.created_at) for o in orders]
