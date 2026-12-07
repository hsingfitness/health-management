import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Numeric, JSON, ForeignKey, Boolean, Integer, UniqueConstraint, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID

from .database import Base, engine


def _uuid_default():
    return str(uuid.uuid4())


# UUID type that also works on SQLite (used for local dev) by falling back to String.
def uuid_column():
    if engine.dialect.name == "postgresql":
        return Column(UUID(as_uuid=False), primary_key=True, default=_uuid_default)
    return Column(String(36), primary_key=True, default=_uuid_default)


def fk_user_column():
    if engine.dialect.name == "postgresql":
        return Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    return Column(String(36), ForeignKey("users.id"), nullable=True)


class User(Base):
    __tablename__ = "users"

    id = uuid_column()
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    # Admin role: "user" (default) | "operator" | "super_admin"
    role = Column(String(20), nullable=False, default="user")
    # Assessment tier, purchased one-off via Stripe: "free" | "member" | "vip"
    plan = Column(String(20), nullable=False, default="free")
    # Granular grants for operators, e.g. {"manage_products": true}.
    # super_admin ignores this and always has full access.
    permissions = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)


class Product(Base):
    __tablename__ = "products"

    id = Column(String(80), primary_key=True)  # human-readable slug, e.g. "omega-3-fish-oil"
    name = Column(String(200), nullable=False)  # legacy English-only column, kept for backward compat
    description = Column(String(500), nullable=False, default="")  # legacy English-only column
    # {"en": "...", "zh": "...", "ja": "...", "ko": "..."} -- missing languages fall back to "en"
    name_i18n = Column(JSON, nullable=False, default=dict)
    description_i18n = Column(JSON, nullable=False, default=dict)
    price = Column(Numeric(10, 2), nullable=False)
    category = Column(String(40), nullable=False, default="heart-health")
    icon = Column(String(10), nullable=False, default="💊")
    badges = Column(JSON, nullable=False, default=list)  # e.g. ["Best Seller", "Optional"]
    stripe_payment_link = Column(String(500), nullable=True)
    stripe_price_id = Column(String(255), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    sort_order = Column(Integer, nullable=False, default=0)
    # "physical" (default) or "digital_text". Digital-text products show a
    # locked preview on the marketplace; the actual `digital_content` text
    # is only served to a buyer once they have a paid order for this product.
    content_type = Column(String(20), nullable=False, default="physical")
    digital_content = Column(String(20000), nullable=True)
    # Internal admin-only notes (supplier info, restock reminders, etc.).
    # Never included in any public-facing schema — see AdminProductOut vs
    # ProductOut in schemas.py.
    internal_notes = Column(String(2000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Category(Base):
    __tablename__ = "categories"

    id = Column(String(40), primary_key=True)  # slug, e.g. "devices"
    name = Column(String(80), nullable=False)  # display name, e.g. "Devices"
    icon = Column(String(10), nullable=False, default="🏷")
    sort_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        Index("ix_orders_checkout_idempotency_key", "checkout_idempotency_key", unique=True),
    )

    id = uuid_column()
    user_id = fk_user_column()
    items = Column(JSON, nullable=False)  # [{id, name, price, qty}]
    amount_total = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(10), default="usd")
    stripe_session_id = Column(String(255), unique=True, nullable=True)
    checkout_idempotency_key = Column(String(128), nullable=True)
    checkout_request_hash = Column(String(64), nullable=True)
    stripe_payment_intent_id = Column(String(255), nullable=True)
    access_token = Column(String(255), unique=True, nullable=True, index=True)
    status = Column(String(20), default="pending")  # pending -> paid | canceled
    # Order fulfillment, separate from payment status: "pending" -> "shipped" -> "delivered"
    delivery_status = Column(String(20), nullable=False, default="pending")
    shipping_carrier = Column(String(120), nullable=True)
    tracking_number = Column(String(160), nullable=True)
    tracking_url = Column(String(1000), nullable=True)
    shipped_at = Column(DateTime, nullable=True)
    delivered_at = Column(DateTime, nullable=True)
    shipping_details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
\n

class DigitalAsset(Base):
    """A private PDF or video attached to a one-time digital product."""
    __tablename__ = "digital_assets"
    __table_args__ = (
        CheckConstraint("asset_type IN ('pdf', 'video')", name="ck_digital_assets_asset_type"),
        UniqueConstraint("storage_path", name="uq_digital_assets_storage_path"),
        Index("ix_digital_assets_product_active", "product_id", "is_active", "sort_order"),
    )

    id = uuid_column()
    product_id = Column(String(80), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    asset_type = Column(String(10), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(String(1000), nullable=False, default="")
    storage_path = Column(String(700), nullable=False)
    file_name = Column(String(255), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)



def fk_supplier_column(nullable=False):
    if engine.dialect.name == "postgresql":
        return Column(UUID(as_uuid=False), ForeignKey("suppliers.id"), nullable=nullable)
    return Column(String(36), ForeignKey("suppliers.id"), nullable=nullable)


class SupplierProduct(Base):
    """A supplier's source catalogue item, independent of marketplace publication."""
    __tablename__ = "supplier_products"

    id = uuid_column()
    supplier_id = fk_supplier_column(nullable=False)
    supplier_sku = Column(String(120), nullable=True, index=True)
    name = Column(String(240), nullable=False)
    brand = Column(String(160), nullable=True)
    category = Column(String(120), nullable=True, index=True)
    description = Column(String(2000), nullable=True)
    pack_size = Column(String(160), nullable=True)
    barcode = Column(String(80), nullable=True, index=True)
    product_url = Column(String(1000), nullable=True)
    image_url = Column(String(1000), nullable=True)
    ingredients = Column(JSON, nullable=False, default=list)
    product_type = Column(String(40), nullable=False, default="unclassified")
    regulatory_identifier = Column(String(120), nullable=True)
    regulatory_status = Column(String(40), nullable=False, default="not_assessed")
    source_updated_at = Column(DateTime, nullable=True)
    is_available = Column(Boolean, nullable=False, default=True)
    marketplace_product_id = Column(String(80), ForeignKey("products.id"), nullable=True)
    notes = Column(String(2000), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class SupplierOffer(Base):
    """Supplier-specific commercial terms; one catalogue product may have multiple offers."""
    __tablename__ = "supplier_offers"

    id = uuid_column()
    supplier_product_id = Column(UUID(as_uuid=False), ForeignKey("supplier_products.id"), nullable=False) if engine.dialect.name == "postgresql" else Column(String(36), ForeignKey("supplier_products.id"), nullable=False)
    currency = Column(String(3), nullable=False, default="AUD")
    wholesale_price = Column(Numeric(12, 4), nullable=True)
    price_includes_gst = Column(Boolean, nullable=True)
    minimum_order_quantity = Column(Numeric(12, 3), nullable=True)
    minimum_order_value = Column(Numeric(12, 2), nullable=True)
    order_unit = Column(String(80), nullable=True)
    delivery_method = Column(String(500), nullable=True)
    delivery_regions = Column(JSON, nullable=False, default=list)
    lead_time_days = Column(Integer, nullable=True)
    price_breaks = Column(JSON, nullable=False, default=list)
    valid_from = Column(DateTime, nullable=True)
    valid_until = Column(DateTime, nullable=True)
    last_confirmed_at = Column(DateTime, nullable=True)
    source = Column(String(500), nullable=True)
    status = Column(String(40), nullable=False, default="unconfirmed")
    notes = Column(String(2000), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class Supplier(Base):
    """Internal supplier CRM record; contains public business information only."""
    __tablename__ = "suppliers"

    id = uuid_column()
    company_name = Column(String(200), nullable=False, index=True)
    legal_entity = Column(String(200), nullable=True)
    website = Column(String(500), nullable=True)
    segment = Column(String(80), nullable=False, default="brand_owner")
    country = Column(String(80), nullable=False, default="Australia")
    state = Column(String(40), nullable=True)
    location = Column(String(160), nullable=True)
    public_business_contact = Column(String(255), nullable=True)
    supplier_portal_url = Column(String(500), nullable=True)
    account_required = Column(Boolean, nullable=True)
    api_available = Column(Boolean, nullable=True)
    csv_available = Column(Boolean, nullable=True)
    catalogue_access = Column(String(40), nullable=False, default="unknown")
    source_url = Column(String(500), nullable=True)
    source_checked_at = Column(DateTime, nullable=True)
    product_categories = Column(JSON, nullable=False, default=list)
    supplier_type = Column(String(80), nullable=True)
    fit_score = Column(Integer, nullable=False, default=0)
    regulatory_scope = Column(String(120), nullable=True)
    verification_status = Column(String(40), nullable=False, default="unverified")
    contact_status = Column(String(40), nullable=False, default="researching")
    last_contacted_at = Column(DateTime, nullable=True)
    next_follow_up_at = Column(DateTime, nullable=True)
    objection = Column(String(1000), nullable=True)
    partnership_interest = Column(String(80), nullable=True)
    notes = Column(String(4000), nullable=True)
    archived_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)



class SupplierPurchaseOrder(Base):
    """Internal purchase order linking a paid customer order to one supplier."""
    __tablename__ = "supplier_purchase_orders"
    __table_args__ = (UniqueConstraint("order_id", "supplier_id", name="uq_supplier_po_order_supplier"),)

    id = uuid_column()
    order_id = Column(UUID(as_uuid=False), ForeignKey("orders.id"), nullable=False, index=True) if engine.dialect.name == "postgresql" else Column(String(36), ForeignKey("orders.id"), nullable=False, index=True)
    supplier_id = fk_supplier_column(nullable=False)
    items = Column(JSON, nullable=False, default=list)
    currency = Column(String(3), nullable=False, default="AUD")
    amount_total = Column(Numeric(14, 4), nullable=False, default=0)
    status = Column(String(30), nullable=False, default="draft")
    supplier_reference = Column(String(160), nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    fulfilled_at = Column(DateTime, nullable=True)
    notes = Column(String(2000), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class EducationMembership(Base):
    """Recurring Education subscription; separate from one-off assessment plans."""
    __tablename__ = "education_memberships"

    id = uuid_column()
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), unique=True, nullable=False) if engine.dialect.name == "postgresql" else Column(String(36), ForeignKey("users.id"), unique=True, nullable=False)
    stripe_customer_id = Column(String(255), unique=True, nullable=True)
    stripe_subscription_id = Column(String(255), unique=True, nullable=True)
    status = Column(String(40), nullable=False, default="inactive")
    current_period_end = Column(DateTime(timezone=True), nullable=True)
    cancel_at_period_end = Column(Boolean, nullable=False, default=False)
    risk_flag = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
