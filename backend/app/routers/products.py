import stripe
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, require_permission, require_role
from ..models import DigitalAsset, Order, Product, Supplier, SupplierOffer, SupplierProduct, User
from ..schemas import StripePriceSyncRequest, AdminProductOut, ProductCreate, ProductOut, ProductUpdate

router = APIRouter(tags=["products"])

SUPPORTED_LANGUAGES = ("en", "zh", "ja", "ko")


def _validate_product_activation(is_active: bool, stripe_price_id: str | None) -> None:
    """Prevent public listings that cannot complete the configured payment flow."""
    if not is_active:
        return
    if not stripe_price_id or not stripe_price_id.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Set a Stripe Price ID before activating this product.",
        )
    if not settings.STRIPE_SECRET_KEY or not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Configure the Stripe secret key and webhook secret before activating this product.",
        )


def _validate_digital_asset_readiness(db: Session, product_id: str, content_type: str, is_active: bool) -> None:
    """Do not publish a paid digital product until its required private files exist."""
    required_types = {
        "digital_video": {"video"},
        "digital_pdf": {"pdf"},
        "digital_bundle": {"video", "pdf"},
    }.get(content_type)
    if not is_active or not required_types:
        return
    available_types = {
        row[0]
        for row in db.query(DigitalAsset.asset_type)
        .filter(DigitalAsset.product_id == product_id, DigitalAsset.is_active.is_(True))
        .distinct()
        .all()
    }
    missing = required_types - available_types
    if missing:
        missing_labels = " and ".join(sorted("video" if item == "video" else "PDF" for item in missing))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Upload at least one active {missing_labels} resource before publishing this digital product.",
        )


def _validate_supplier_readiness(db: Session, product_id: str, content_type: str, is_active: bool) -> None:
    """Physical listings require a verified supplier and type-appropriate regulatory evidence."""
    if not is_active or content_type.startswith("digital_"):
        return
    missing_artg_identifier = (
        db.query(SupplierProduct)
        .filter(
            SupplierProduct.marketplace_product_id == product_id,
            SupplierProduct.product_type == "complementary_medicine",
            SupplierProduct.regulatory_status == "verified_for_scope",
            or_(
                SupplierProduct.regulatory_identifier.is_(None),
                SupplierProduct.regulatory_identifier == "",
            ),
        )
        .first()
    )
    if missing_artg_identifier is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A complementary medicine requires a verified ARTG identifier before publication.",
        )

    approved_source = (
        db.query(SupplierProduct)
        .join(Supplier, Supplier.id == SupplierProduct.supplier_id)
        .join(SupplierOffer, SupplierOffer.supplier_product_id == SupplierProduct.id)
        .filter(
            SupplierProduct.marketplace_product_id == product_id,
            SupplierProduct.is_available.is_(True),
            SupplierProduct.regulatory_status.in_(["verified_for_scope", "not_applicable"]),
            or_(
                SupplierProduct.product_type != "complementary_medicine",
                and_(
                    SupplierProduct.regulatory_status == "verified_for_scope",
                    SupplierProduct.regulatory_identifier.is_not(None),
                    SupplierProduct.regulatory_identifier != "",
                ),
            ),
            Supplier.verification_status == "verified",
            Supplier.archived_at.is_(None),
            SupplierOffer.status == "confirmed",
            SupplierOffer.currency == "AUD",
            SupplierOffer.wholesale_price.is_not(None),
            SupplierOffer.last_confirmed_at.is_not(None),
            or_(SupplierOffer.valid_from.is_(None), SupplierOffer.valid_from <= datetime.utcnow()),
            or_(SupplierOffer.valid_until.is_(None), SupplierOffer.valid_until >= datetime.utcnow()),
        )
        .first()
    )
    if approved_source is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Before activating a physical product, map it to an available product from a verified supplier and complete its product review.",
        )


def resolve_text(i18n: dict, lang: str) -> str:
    """Pick the requested language, falling back to English, falling
    back to whatever's there if even English is missing."""
    if not i18n:
        return ""
    if lang in i18n and i18n[lang]:
        return i18n[lang]
    if i18n.get("en"):
        return i18n["en"]
    return next(iter(i18n.values()), "")


def to_product_out(product: Product, lang: str) -> ProductOut:
    return ProductOut(
        id=product.id,
        name=resolve_text(product.name_i18n, lang) or product.name,
        description=resolve_text(product.description_i18n, lang) or product.description,
        price=float(product.price),
        category=product.category,
        icon=product.icon,
        badges=product.badges or [],
        stripe_payment_link=product.stripe_payment_link,
        is_active=product.is_active,
        sort_order=product.sort_order,
        content_type=product.content_type,
    )


@router.get("/products", response_model=list[ProductOut])
def list_products(
    db: Session = Depends(get_db),
    lang: str = Query("en", description="en | zh | ja | ko"),
):
    """Public: active products only, for the marketplace page. Name and
    description come back already resolved to the requested language
    (falls back to English if that language's translation is missing)."""
    lang = lang if lang in SUPPORTED_LANGUAGES else "en"

    products = (
        db.query(Product)
        .filter(Product.is_active.is_(True))
        .order_by(Product.sort_order.asc(), Product.created_at.asc())
        .all()
    )
    return [to_product_out(p, lang) for p in products]


@router.get("/products/{product_id}/content")
def get_product_content(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the locked text content for a digital_text product — but
    only if the current user has a paid order that includes it. This is
    the only place `digital_content` is ever sent to a non-admin."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if product.content_type != "digital_text":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This product has no unlockable content.")

    paid_orders = (
        db.query(Order)
        .filter(Order.user_id == str(current_user.id), Order.status == "paid")
        .all()
    )
    owns_it = any(
        any((item or {}).get("id") == product_id for item in (order.items or []))
        for order in paid_orders
    )

    if not owns_it:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Purchase this product to unlock its content.",
        )

    return {"content": product.digital_content or ""}


@router.get("/admin/products", response_model=list[AdminProductOut])
def list_all_products(
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    """Admin: every product, including inactive ones, with every
    language's text so the dashboard can edit them all."""
    products = db.query(Product).order_by(Product.sort_order.asc(), Product.created_at.asc()).all()
    return products


@router.post("/admin/products", response_model=AdminProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    if db.query(Product).filter(Product.id == payload.id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A product with this ID already exists.")

    _validate_product_activation(payload.is_active, payload.stripe_price_id)
    _validate_supplier_readiness(db, payload.id, payload.content_type, payload.is_active)
    _validate_digital_asset_readiness(db, payload.id, payload.content_type, payload.is_active)

    data = payload.model_dump()
    # Keep the legacy plain-text columns populated too (English, for
    # backward compatibility / anything not yet using name_i18n).
    data["name"] = data["name_i18n"].get("en") or next(iter(data["name_i18n"].values()), "")
    data["description"] = data["description_i18n"].get("en") or next(iter(data["description_i18n"].values()), "")

    product = Product(**data)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.put("/admin/products/{product_id}", response_model=AdminProductOut)
def update_product(
    product_id: str,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    updates = payload.model_dump(exclude_unset=True)
    next_is_active = updates.get("is_active", product.is_active)
    next_stripe_price_id = updates.get("stripe_price_id", product.stripe_price_id)
    next_content_type = updates.get("content_type", product.content_type)
    _validate_product_activation(next_is_active, next_stripe_price_id)
    _validate_supplier_readiness(db, product.id, next_content_type, next_is_active)
    _validate_digital_asset_readiness(db, product.id, next_content_type, next_is_active)

    if "name_i18n" in updates:
        product.name = updates["name_i18n"].get("en") or product.name
    if "description_i18n" in updates:
        product.description = updates["description_i18n"].get("en") or product.description

    for field, value in updates.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product



def _stripe_account_identity(key: str) -> dict:
    stripe.api_key = key
    account = stripe.Account.retrieve()
    business_profile = account.get("business_profile") or {}
    return {
        "account_id": account.get("id"),
        "account_name": business_profile.get("name") or "",
        "mode": "live" if key.startswith("sk_live_") else "test",
    }

def _stripe_lookup_key(product: Product) -> str:
    return f"hm_catalog_{product.id}_aud_v1"


def _price_matches_catalog(price_obj, product: Product) -> bool:
    return (
        bool(price_obj.get("active"))
        and price_obj.get("type") == "one_time"
        and price_obj.get("currency") == "aud"
        and price_obj.get("unit_amount") == round(float(product.price) * 100)
    )


@router.get("/admin/products/stripe-prices/preview")
def preview_stripe_price_sync(
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("super_admin")),
):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=503, detail="Stripe secret key is not configured on the backend.")
    key = settings.STRIPE_SECRET_KEY
    if not (key.startswith("sk_test_") or key.startswith("sk_live_")):
        raise HTTPException(status_code=503, detail="The configured Stripe secret key has an unrecognised mode.")
    try:
        account_identity = _stripe_account_identity(key)
    except stripe.error.StripeError:
        raise HTTPException(status_code=503, detail="Unable to verify the Stripe account configured on the backend.")
    products = db.query(Product).order_by(Product.sort_order.asc(), Product.id.asc()).all()
    missing = [p for p in products if not p.stripe_price_id]
    return {
        **account_identity,
        "currency": "AUD",
        "total_products": len(products),
        "missing_price_ids": len(missing),
        "already_configured": len(products) - len(missing),
        "products_remain_hidden": True,
        "payment_links_required": False,
        "currency_confirmation_required": True,
        "products": [
            {"id": p.id, "name": p.name, "price": float(p.price), "has_price_id": bool(p.stripe_price_id)}
            for p in products
        ],
    }


@router.post("/admin/products/stripe-prices/sync")
def sync_stripe_prices(
    payload: StripePriceSyncRequest,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("super_admin")),
):
    """Create/reuse one-time AUD Prices for the catalogue; never publish products."""
    if not payload.confirm_catalogue_prices_are_aud:
        raise HTTPException(
            status_code=409,
            detail="Explicit confirmation is required that every catalogue price has been checked and is intended to be AUD.",
        )
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=503, detail="Stripe secret key is not configured on the backend.")
    key = settings.STRIPE_SECRET_KEY
    if not (key.startswith("sk_test_") or key.startswith("sk_live_")):
        raise HTTPException(status_code=503, detail="The configured Stripe secret key has an unrecognised mode.")

    try:
        account_identity = _stripe_account_identity(key)
    except stripe.error.StripeError:
        raise HTTPException(status_code=503, detail="Unable to verify the Stripe account configured on the backend.")
    products = db.query(Product).order_by(Product.sort_order.asc(), Product.id.asc()).all()
    created = 0
    reused = 0
    errors = []

    for product in products:
        # Do not create or attach Stripe Prices for catalogue entries that have
        # not passed the same supplier/product-readiness gate required for
        # publication. A hidden placeholder should not create a payable Stripe
        # object merely because an admin ran a bulk sync.
        try:
            _validate_supplier_readiness(db, product.id, product.content_type, True)
        except HTTPException as exc:
            errors.append({
                "product_id": product.id,
                "reason": f"Not eligible for Stripe price creation: {exc.detail}",
            })
            continue

        expected_amount = round(float(product.price) * 100)
        try:
            if product.stripe_price_id:
                price_obj = stripe.Price.retrieve(product.stripe_price_id)
                if not _price_matches_catalog(price_obj, product):
                    errors.append({"product_id": product.id, "reason": "Existing Stripe Price does not match the active one-time AUD catalogue price."})
                    continue
                reused += 1
                continue

            lookup_key = _stripe_lookup_key(product)
            matches = stripe.Price.list(lookup_keys=[lookup_key], limit=1).data
            if matches:
                price_obj = matches[0]
                if not _price_matches_catalog(price_obj, product):
                    errors.append({"product_id": product.id, "reason": "A Stripe Price with this catalogue lookup key exists but does not match the current price."})
                    continue
                reused += 1
            else:
                price_obj = stripe.Price.create(
                    currency="aud",
                    unit_amount=expected_amount,
                    product_data={
                        "name": product.name,
                        "active": True,
                        "metadata": {"catalog_product_id": product.id},
                    },
                    lookup_key=lookup_key,
                    metadata={"catalog_product_id": product.id, "catalog_currency": "aud"},
                    idempotency_key=f"health-management-price-{product.id}-aud-v1",
                )
                if not _price_matches_catalog(price_obj, product):
                    errors.append({"product_id": product.id, "reason": "Stripe returned a Price that did not match the catalogue."})
                    continue
                created += 1

            product.stripe_price_id = price_obj.id
            db.commit()
        except stripe.error.StripeError:
            db.rollback()
            errors.append({"product_id": product.id, "reason": "Stripe could not create or verify this Price. Check the Stripe account and API permissions."})

    return {
        **account_identity,
        "currency": "AUD",
        "created": created,
        "reused": reused,
        "errors": errors,
        "products_remain_hidden": True,
        "payment_links_required": False,
    }


@router.delete("/admin/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    db.delete(product)
    db.commit()
