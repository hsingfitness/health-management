from datetime import datetime
from urllib.parse import urlsplit

from pydantic import BaseModel, EmailStr, Field, field_validator


def _validate_bcrypt_password_bytes(value: str) -> str:
    # bcrypt processes at most 72 UTF-8 bytes; character count is not equivalent
    # for Unicode passwords. Reject instead of silently truncating or crashing.
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Password must be no more than 72 UTF-8 bytes.")
    return value


class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, value: str) -> str:
        return _validate_bcrypt_password_bytes(value)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, value: str) -> str:
        return _validate_bcrypt_password_bytes(value)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str = "user"
    plan: str = "free"
    permissions: dict = Field(default_factory=dict)

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class CheckoutItem(BaseModel):
    # Backward compatible Member/VIP fields: id/name/price/qty.
    # Marketplace should send only product_id and quantity; server decides price and Stripe Price ID.
    id: str | None = None
    product_id: str | None = None
    name: str | None = None
    price: float | None = Field(default=None, gt=0)
    qty: int | None = Field(default=None, gt=0, le=99)
    quantity: int | None = Field(default=None, gt=0, le=99)


class CheckoutRequest(BaseModel):
    type: str | None = None
    items: list[CheckoutItem] = Field(min_length=1)
    # Where to send the browser after Stripe Checkout. Defaults to the cart
    # page (marketplace orders); the assessment paywall passes its own.
    success_path: str = "/marketplace.html?checkout=success"
    cancel_path: str = "/marketplace.html?checkout=canceled"


class CheckoutResponse(BaseModel):
    checkout_url: str
    order_id: str | None = None
    order_access_token: str | None = None


class OrderOut(BaseModel):
    id: str
    items: list[dict]
    amount_total: float
    currency: str
    status: str
    delivery_status: str = "pending"
    shipping_carrier: str | None = None
    tracking_number: str | None = None
    tracking_url: str | None = None
    shipped_at: datetime | None = None
    delivered_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ReportRequest(BaseModel):
    # Optional structured context is relayed to the operator's local browser only.
    age: int | None = Field(default=None, ge=0, le=120)
    height_cm: float | None = Field(default=None, gt=0, le=300)
    weight_kg: float | None = Field(default=None, gt=0, le=500)
    symptom_details: str = Field(min_length=1, max_length=4000)
    medical_history: str = Field(default="", max_length=4000)
    surgery_history: str = Field(default="", max_length=2000)
    allergies: str = Field(default="", max_length=2000)
    medications: str = Field(default="", max_length=2000)
    breakfast: str = Field(default="", max_length=300)
    lunch: str = Field(default="", max_length=300)
    dinner: str = Field(default="", max_length=300)
    sleep: str = Field(default="", max_length=300)
    exercise: str = Field(default="", max_length=1000)
    stress: str = Field(default="", max_length=1000)
    measurements: str = Field(default="", max_length=1500)
    health_goals: str = Field(default="", max_length=1000)
    consent: bool = False
    consent_version: str = Field(default="", max_length=60)


class ReportOut(BaseModel):
    id: str
    summary: str
    risk_level: str
    recommendations: list[str]
    information_coverage: list[str] = Field(default_factory=list)
    disclaimer: str
    tier: str = "free"
    created_at: datetime


# ---------- Marketplace products ----------

class ProductOut(BaseModel):
    """Public shape: name/description already resolved to one language
    (with English fallback) by the endpoint, not read directly off the
    ORM object. Note: digital_content is deliberately NOT included here —
    it's only ever returned by the unlock endpoint, and only to a buyer
    who has a paid order for this product."""
    id: str
    name: str
    description: str
    price: float
    category: str
    icon: str
    badges: list[str]
    stripe_payment_link: str | None = None
    is_active: bool
    sort_order: int
    content_type: str = "physical"


class AdminProductOut(BaseModel):
    """Admin shape: every language's text, for editing in the dashboard.
    Includes the digital_content text itself since admins need to edit it,
    and internal_notes — an admin-only field that must never appear in
    ProductOut (the public shape) above."""
    id: str
    name_i18n: dict[str, str]
    description_i18n: dict[str, str]
    price: float
    category: str
    icon: str
    badges: list[str]
    stripe_payment_link: str | None = None
    stripe_price_id: str | None = None
    is_active: bool
    sort_order: int
    content_type: str = "physical"
    digital_content: str | None = None
    internal_notes: str | None = None

    class Config:
        from_attributes = True


class StripePriceSyncRequest(BaseModel):
    confirm_catalogue_prices_are_aud: bool = False


class ProductCreate(BaseModel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")
    name_i18n: dict[str, str] = Field(min_length=1)  # must have at least one language, ideally "en"
    description_i18n: dict[str, str] = Field(default_factory=dict)
    price: float = Field(gt=0)
    category: str = Field(default="heart-health", max_length=40)
    icon: str = Field(default="💊", max_length=10)
    badges: list[str] = Field(default_factory=list)
    stripe_payment_link: str | None = None
    stripe_price_id: str | None = None
    is_active: bool = False
    sort_order: int = 0
    content_type: str = Field(default="physical", pattern=r"^(physical|digital_text|digital_video|digital_pdf|digital_bundle)$")
    digital_content: str | None = Field(default=None, max_length=20000)
    internal_notes: str | None = Field(default=None, max_length=2000)


class ProductUpdate(BaseModel):
    name_i18n: dict[str, str] | None = None
    description_i18n: dict[str, str] | None = None
    price: float | None = Field(default=None, gt=0)
    category: str | None = Field(default=None, max_length=40)
    icon: str | None = Field(default=None, max_length=10)
    badges: list[str] | None = None
    stripe_payment_link: str | None = None
    stripe_price_id: str | None = None
    is_active: bool | None = None
    sort_order: int | None = None
    content_type: str | None = Field(default=None, pattern=r"^(physical|digital_text|digital_video|digital_pdf|digital_bundle)$")
    digital_content: str | None = Field(default=None, max_length=20000)
    internal_notes: str | None = Field(default=None, max_length=2000)
\n

class DigitalAssetCreate(BaseModel):
    product_id: str = Field(min_length=1, max_length=80)
    asset_type: str = Field(pattern=r"^(pdf|video)$")
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    storage_path: str = Field(min_length=3, max_length=700)
    file_name: str = Field(min_length=1, max_length=255)
    sort_order: int = 0


class DigitalAssetUploadUrlRequest(BaseModel):
    product_id: str = Field(min_length=1, max_length=80)
    asset_type: str = Field(pattern=r"^(pdf|video)$")
    file_name: str = Field(min_length=1, max_length=255)


# ---------- Categories ----------

class CategoryOut(BaseModel):
    id: str
    name: str
    icon: str
    sort_order: int

    class Config:
        from_attributes = True


class CategoryCreate(BaseModel):
    id: str = Field(min_length=1, max_length=40, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")
    name: str = Field(min_length=1, max_length=80)
    icon: str = Field(default="🏷", max_length=10)
    sort_order: int = 0


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    icon: str | None = Field(default=None, max_length=10)
    sort_order: int | None = None


# ---------- Admin: operator management ----------

ALLOWED_PERMISSIONS = ["manage_products", "manage_orders", "manage_reports", "manage_suppliers"]


class OperatorOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    permissions: dict
    created_at: datetime

    class Config:
        from_attributes = True


class OperatorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    permissions: dict[str, bool] = Field(default_factory=dict)

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, value: str) -> str:
        return _validate_bcrypt_password_bytes(value)


class OperatorPermissionsUpdate(BaseModel):
    permissions: dict[str, bool]


# ---------- Admin: order fulfillment ----------

class AdminOrderOut(BaseModel):
    id: str
    customer_name: str | None = None
    customer_email: str | None = None
    items: list[dict]
    amount_total: float
    currency: str
    status: str
    delivery_status: str
    shipping_carrier: str | None = None
    tracking_number: str | None = None
    tracking_url: str | None = None
    shipped_at: datetime | None = None
    delivered_at: datetime | None = None
    shipping_details: dict | None = None
    created_at: datetime


ALLOWED_DELIVERY_STATUSES = ["pending", "shipped", "delivered", "canceled"]


class DeliveryStatusUpdate(BaseModel):
    delivery_status: str = Field(pattern="^(pending|shipped|delivered|canceled)$")
    shipping_carrier: str | None = Field(default=None, max_length=120)
    tracking_number: str | None = Field(default=None, max_length=160)
    tracking_url: str | None = Field(default=None, max_length=1000)

    @field_validator("tracking_url")
    @classmethod
    def validate_tracking_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return value
        if any(ch.isspace() or ord(ch) < 32 for ch in value):
            raise ValueError("Tracking URL must not contain whitespace or control characters.")
        try:
            parsed = urlsplit(value)
            hostname = parsed.hostname
            # Accessing .port also validates that a supplied port is numeric and in range.
            parsed.port
        except ValueError as exc:
            raise ValueError("Tracking URL must be a valid HTTPS URL.") from exc
        if (
            parsed.scheme.lower() != "https"
            or not hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError("Tracking URL must be an absolute HTTPS URL without embedded credentials.")
        return value


# ---------- Admin: report review ----------

# ---------- Admin: supplier CRM ----------

SUPPLIER_CONTACT_STATUSES = [
    "researching", "ready_to_contact", "contacted", "replied",
    "meeting", "pilot_discussion", "onboarded", "declined", "dormant",
]
SUPPLIER_VERIFICATION_STATUSES = ["unverified", "in_review", "verified", "rejected"]


class SupplierCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=200)
    legal_entity: str | None = Field(default=None, max_length=200)
    website: str | None = Field(default=None, max_length=500)
    segment: str = Field(default="brand_owner", max_length=80)
    country: str = Field(default="Australia", max_length=80)
    state: str | None = Field(default=None, max_length=40)
    location: str | None = Field(default=None, max_length=160)
    public_business_contact: str | None = Field(default=None, max_length=255)
    supplier_portal_url: str | None = Field(default=None, max_length=500)
    account_required: bool | None = None
    api_available: bool | None = None
    csv_available: bool | None = None
    catalogue_access: str = Field(default="unknown", pattern="^(unknown|public|account_required|provided_on_request|not_available)$")
    source_url: str | None = Field(default=None, max_length=500)
    source_checked_at: datetime | None = None
    product_categories: list[str] = Field(default_factory=list)
    supplier_type: str | None = Field(default=None, max_length=80)
    fit_score: int = Field(default=0, ge=0, le=100)
    regulatory_scope: str | None = Field(default=None, max_length=120)
    verification_status: str = Field(default="unverified", pattern="^(unverified|in_review|verified|rejected)$")
    contact_status: str = Field(default="researching", pattern="^(researching|ready_to_contact|contacted|replied|meeting|pilot_discussion|onboarded|declined|dormant)$")
    last_contacted_at: datetime | None = None
    next_follow_up_at: datetime | None = None
    objection: str | None = Field(default=None, max_length=1000)
    partnership_interest: str | None = Field(default=None, max_length=80)
    notes: str | None = Field(default=None, max_length=4000)


class SupplierUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=200)
    legal_entity: str | None = Field(default=None, max_length=200)
    website: str | None = Field(default=None, max_length=500)
    segment: str | None = Field(default=None, max_length=80)
    country: str | None = Field(default=None, max_length=80)
    state: str | None = Field(default=None, max_length=40)
    location: str | None = Field(default=None, max_length=160)
    public_business_contact: str | None = Field(default=None, max_length=255)
    source_url: str | None = Field(default=None, max_length=500)
    source_checked_at: datetime | None = None
    product_categories: list[str] | None = None
    supplier_type: str | None = Field(default=None, max_length=80)
    fit_score: int | None = Field(default=None, ge=0, le=100)
    regulatory_scope: str | None = Field(default=None, max_length=120)
    verification_status: str | None = Field(default=None, pattern="^(unverified|in_review|verified|rejected)$")
    contact_status: str | None = Field(default=None, pattern="^(researching|ready_to_contact|contacted|replied|meeting|pilot_discussion|onboarded|declined|dormant)$")
    last_contacted_at: datetime | None = None
    next_follow_up_at: datetime | None = None
    objection: str | None = Field(default=None, max_length=1000)
    partnership_interest: str | None = Field(default=None, max_length=80)
    notes: str | None = Field(default=None, max_length=4000)


class SupplierOut(BaseModel):
    id: str
    company_name: str
    legal_entity: str | None = None
    website: str | None = None
    segment: str
    country: str
    state: str | None = None
    location: str | None = None
    public_business_contact: str | None = None
    source_url: str | None = None
    source_checked_at: datetime | None = None
    product_categories: list[str]
    supplier_type: str | None = None
    fit_score: int
    regulatory_scope: str | None = None
    verification_status: str
    contact_status: str
    last_contacted_at: datetime | None = None
    next_follow_up_at: datetime | None = None
    objection: str | None = None
    partnership_interest: str | None = None
    notes: str | None = None
    archived_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SupplierCSVImportRequest(BaseModel):
    csv_text: str = Field(min_length=1, max_length=1_000_000)


class SupplierProductCreate(BaseModel):
    supplier_id: str = Field(min_length=36, max_length=36)
    supplier_sku: str | None = Field(default=None, max_length=120)
    name: str = Field(min_length=1, max_length=240)
    brand: str | None = Field(default=None, max_length=160)
    category: str | None = Field(default=None, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    pack_size: str | None = Field(default=None, max_length=160)
    barcode: str | None = Field(default=None, max_length=80)
    product_url: str | None = Field(default=None, max_length=1000)
    image_url: str | None = Field(default=None, max_length=1000)
    ingredients: list[str] = Field(default_factory=list)
    product_type: str = Field(default="unclassified", pattern="^(food|complementary_medicine|cosmetic|medical_device|other|unclassified)$")
    regulatory_identifier: str | None = Field(default=None, max_length=120)
    regulatory_status: str = Field(default="not_assessed", pattern="^(not_assessed|evidence_requested|partially_checked|verified_for_scope|not_applicable)$")
    is_available: bool = True
    marketplace_product_id: str | None = Field(default=None, max_length=80)
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("product_url", "image_url")
    @classmethod
    def validate_http_urls(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return value
        if any(ch.isspace() or ord(ch) < 32 for ch in value):
            raise ValueError("URL must not contain whitespace or control characters.")
        try:
            parsed = urlsplit(value)
        except ValueError as exc:
            raise ValueError("URL must be a valid HTTP or HTTPS URL.") from exc
        if (
            parsed.scheme.lower() not in {"http", "https"}
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError("URL must be an absolute HTTP or HTTPS URL without embedded credentials.")
        return value


class SupplierProductMappingUpdate(BaseModel):
    marketplace_product_id: str | None = Field(default=None, max_length=80)
    regulatory_identifier: str | None = Field(default=None, max_length=120)
    regulatory_status: str | None = Field(default=None, pattern="^(not_assessed|evidence_requested|partially_checked|verified_for_scope|not_applicable)$")


class SupplierProductOut(SupplierProductCreate):
    id: str
    source_updated_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SupplierOfferCreate(BaseModel):
    supplier_product_id: str = Field(min_length=36, max_length=36)
    currency: str = Field(default="AUD", pattern="^[A-Z]{3}$")
    wholesale_price: float | None = Field(default=None, ge=0)
    price_includes_gst: bool | None = None
    minimum_order_quantity: float | None = Field(default=None, ge=0)
    minimum_order_value: float | None = Field(default=None, ge=0)
    order_unit: str | None = Field(default=None, max_length=80)
    delivery_method: str | None = Field(default=None, max_length=500)
    delivery_regions: list[str] = Field(default_factory=list)
    lead_time_days: int | None = Field(default=None, ge=0, le=365)
    price_breaks: list[dict] = Field(default_factory=list)
    valid_from: datetime | None = None
    valid_until: datetime | None = None
    last_confirmed_at: datetime | None = None
    source: str | None = Field(default=None, max_length=500)
    status: str = Field(default="unconfirmed", pattern="^(unconfirmed|confirmed|expired|withdrawn)$")
    notes: str | None = Field(default=None, max_length=2000)


class SupplierOfferOut(SupplierOfferCreate):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SupplierCatalogueCSVImportRequest(BaseModel):
    supplier_id: str = Field(min_length=36, max_length=36)
    csv_text: str = Field(min_length=1, max_length=1_000_000)



class SupplierPurchaseOrderLineInput(BaseModel):
    supplier_product_id: str = Field(min_length=36, max_length=36)
    quantity: float = Field(gt=0, le=100000)


class SupplierPurchaseOrderCreate(BaseModel):
    order_id: str = Field(min_length=36, max_length=36)
    supplier_id: str = Field(min_length=36, max_length=36)
    lines: list[SupplierPurchaseOrderLineInput] = Field(min_length=1, max_length=100)
    notes: str | None = Field(default=None, max_length=2000)


class SupplierPurchaseOrderStatusUpdate(BaseModel):
    status: str = Field(pattern="^(submitted|acknowledged|fulfilled|cancelled)$")
    supplier_reference: str | None = Field(default=None, max_length=160)
    notes: str | None = Field(default=None, max_length=2000)


class SupplierPurchaseOrderOut(BaseModel):
    id: str
    order_id: str
    supplier_id: str
    supplier_name: str
    items: list[dict]
    currency: str
    amount_total: float
    status: str
    supplier_reference: str | None = None
    submitted_at: datetime | None = None
    acknowledged_at: datetime | None = None
    fulfilled_at: datetime | None = None
    notes: str | None = None
    created_at: datetime
    updated_at: datetime
