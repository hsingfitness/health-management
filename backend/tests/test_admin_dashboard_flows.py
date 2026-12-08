import os
import sys
from datetime import datetime
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("admin_dashboard_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.config import settings
from app.routers import reports as reports_router
from sqlalchemy import inspect

from app.models import Order, Product, Supplier, SupplierProduct, SupplierOffer, SupplierPurchaseOrder, User
from app.security import create_access_token, hash_password
from app.schemas import DeliveryStatusUpdate

client = TestClient(app)


def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def auth_headers(user_id):
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def create_admin(db, **kwargs):
    admin = User(
        name=kwargs.get("name", "Admin User"),
        email=kwargs.get("email", "admin@example.com"),
        password_hash=hash_password("password123"),
        role=kwargs.get("role", "super_admin"),
        permissions=kwargs.get("permissions", {}),
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


def test_categories_crud_and_delete_guard_use_real_rows():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db)
        db.add(
            Product(
                id="existing-device",
                name="Existing Device",
                description="Already assigned to devices.",
                name_i18n={"en": "Existing Device"},
                description_i18n={"en": "Already assigned to devices."},
                price=29.99,
                category="devices",
                icon="⌚",
            )
        )
        db.commit()
        headers = auth_headers(admin.id)

    create_response = client.post(
        "/api/admin/categories",
        json={"id": "devices", "name": "Devices", "icon": "⌚", "sort_order": 10},
        headers=headers,
    )
    assert create_response.status_code == 201
    assert create_response.json()["name"] == "Devices"

    list_response = client.get("/api/categories")
    assert list_response.status_code == 200
    assert any(category["id"] == "devices" for category in list_response.json())

    update_response = client.put(
        "/api/admin/categories/devices",
        json={"name": "Smart Devices", "icon": "📟", "sort_order": 3},
        headers=headers,
    )
    assert update_response.status_code == 200
    assert update_response.json() == {
        "id": "devices",
        "name": "Smart Devices",
        "icon": "📟",
        "sort_order": 3,
    }

    blocked_delete = client.delete("/api/admin/categories/devices", headers=headers)
    assert blocked_delete.status_code == 400
    assert "product(s) still use it" in blocked_delete.json()["detail"]

    with SessionLocal() as db:
        db.query(Product).filter(Product.id == "existing-device").delete()
        db.commit()

    delete_response = client.delete("/api/admin/categories/devices", headers=headers)
    assert delete_response.status_code == 204
    assert all(category["id"] != "devices" for category in client.get("/api/categories").json())


def test_orders_tab_lists_real_orders_and_updates_delivery_status():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, role="operator", permissions={"manage_orders": True})
        customer = User(
            name="Customer One",
            email="customer@example.com",
            password_hash=hash_password("password123"),
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)
        order = Order(
            user_id=customer.id,
            items=[{"id": "omega-3", "name": "Omega 3", "qty": 2, "price": 19.99}],
            amount_total=39.98,
            currency="usd",
            status="paid",
            delivery_status="pending",
        )
        db.add(order)
        db.commit()
        db.refresh(order)
        headers = auth_headers(admin.id)
        order_id = order.id

    list_response = client.get("/api/admin/orders", headers=headers)
    assert list_response.status_code == 200
    assert list_response.json()[0]["customer_email"] == "customer@example.com"
    assert list_response.json()[0]["items"][0]["name"] == "Omega 3"

    update_response = client.patch(
        f"/api/admin/orders/{order_id}/delivery",
        json={"delivery_status": "shipped"},
        headers=headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["delivery_status"] == "shipped"
    assert update_response.json()["shipped_at"] is not None

    tracking_response = client.patch(
        f"/api/admin/orders/{order_id}/delivery",
        json={
            "delivery_status": "shipped",
            "shipping_carrier": "Australia Post",
            "tracking_number": "TRACK123",
            "tracking_url": "https://auspost.com.au/mypost/track/#/details/TRACK123",
        },
        headers=headers,
    )
    assert tracking_response.status_code == 200
    assert tracking_response.json()["shipping_carrier"] == "Australia Post"
    assert tracking_response.json()["tracking_number"] == "TRACK123"

    delivered_response = client.patch(
        f"/api/admin/orders/{order_id}/delivery",
        json={"delivery_status": "delivered"},
        headers=headers,
    )
    assert delivered_response.status_code == 200
    assert delivered_response.json()["delivered_at"] is not None

    blocked_regression = client.patch(
        f"/api/admin/orders/{order_id}/delivery",
        json={"delivery_status": "shipped"},
        headers=headers,
    )
    assert blocked_regression.status_code == 409


def test_unpaid_order_cannot_be_shipped_and_paid_order_cannot_be_canceled():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, role="operator", permissions={"manage_orders": True})
        unpaid = Order(
            items=[{"id": "physical-item", "name": "Physical item", "qty": 1, "price": 10}],
            amount_total=10,
            currency="aud",
            status="pending",
            delivery_status="pending",
        )
        paid = Order(
            items=[{"id": "physical-item", "name": "Physical item", "qty": 1, "price": 10}],
            amount_total=10,
            currency="aud",
            status="paid",
            delivery_status="pending",
        )
        db.add_all([unpaid, paid])
        db.commit()
        db.refresh(unpaid)
        db.refresh(paid)
        headers = auth_headers(admin.id)
        unpaid_id, paid_id = unpaid.id, paid.id

    blocked_ship = client.patch(
        f"/api/admin/orders/{unpaid_id}/delivery",
        json={"delivery_status": "shipped"},
        headers=headers,
    )
    assert blocked_ship.status_code == 409

    blocked_cancel = client.patch(
        f"/api/admin/orders/{paid_id}/delivery",
        json={"delivery_status": "canceled"},
        headers=headers,
    )
    assert blocked_cancel.status_code == 409


def test_health_reports_are_one_off_and_never_persisted(monkeypatch):
    reset_db()
    with SessionLocal() as db:
        user = User(
            name="Assessment User",
            email="assessment@example.com",
            password_hash=hash_password("password123"),
        )
        admin = create_admin(db, email="assessment-admin@example.com")
        db.add(user)
        db.commit()
        db.refresh(user)
        user_headers = auth_headers(user.id)
        admin_headers = auth_headers(admin.id)

    async def accept_in_memory(*args, **kwargs):
        return None

    monkeypatch.setattr(reports_router, "_deliver_to_local_receiver", accept_in_memory)

    payload = {
        "symptom_details": "Tired after lunch",
        "breakfast": "Oats",
        "lunch": "Salad",
        "dinner": "Soup",
        "sleep": "7 hours",
        "consent": True,
        "consent_version": "health-review-2026-12-06-v1",
    }
    response = client.post("/api/reports/generate", json=payload, headers=user_headers)
    assert response.status_code == 200
    assert response.json()["summary"]
    with SessionLocal() as db:
        assert not inspect(engine).has_table("reports")

    history_response = client.get("/api/reports", headers=user_headers)
    assert history_response.status_code == 410
    admin_response = client.get("/api/admin/reports", headers=admin_headers)
    assert admin_response.status_code == 410

def test_supplier_crud_filter_and_archive_permissions():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-admin@example.com")
        operator = create_admin(
            db,
            name="Supplier Operator",
            email="supplier-operator@example.com",
            role="operator",
            permissions={"manage_suppliers": True},
        )
        restricted = create_admin(
            db,
            name="Restricted Operator",
            email="restricted-operator@example.com",
            role="operator",
            permissions={"manage_reports": True},
        )
        admin_headers = auth_headers(admin.id)
        operator_headers = auth_headers(operator.id)
        restricted_headers = auth_headers(restricted.id)

    assert client.get("/api/admin/suppliers").status_code == 401
    assert client.get("/api/admin/suppliers", headers=restricted_headers).status_code == 403

    create_response = client.post(
        "/api/admin/suppliers",
        headers=admin_headers,
        json={
            "company_name": "Example Nutraceuticals",
            "website": "https://example.com",
            "segment": "manufacturer",
            "country": "Australia",
            "state": "NSW",
            "location": "Sydney",
            "public_business_contact": "info@example.com",
            "source_url": "https://example.com/contact",
            "product_categories": ["vitamins", "minerals"],
            "fit_score": 70,
            "contact_status": "ready_to_contact",
        },
    )
    assert create_response.status_code == 201
    supplier_id = create_response.json()["id"]
    assert create_response.json()["verification_status"] == "unverified"

    list_response = client.get(
        "/api/admin/suppliers?contact_status=ready_to_contact&search=Example",
        headers=operator_headers,
    )
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    update_response = client.patch(
        f"/api/admin/suppliers/{supplier_id}",
        headers=operator_headers,
        json={"company_name": "Example Health Group", "contact_status": "contacted"},
    )
    assert update_response.status_code == 200
    assert update_response.json()["company_name"] == "Example Health Group"
    assert update_response.json()["contact_status"] == "contacted"

    verification_response = client.patch(
        f"/api/admin/suppliers/{supplier_id}",
        headers=operator_headers,
        json={"verification_status": "verified"},
    )
    assert verification_response.status_code == 403

    assert client.post(
        f"/api/admin/suppliers/{supplier_id}/archive",
        headers=operator_headers,
    ).status_code == 403

    archive_response = client.post(
        f"/api/admin/suppliers/{supplier_id}/archive",
        headers=admin_headers,
    )
    assert archive_response.status_code == 200
    assert archive_response.json()["archived_at"] is not None

    assert client.get(
        f"/api/admin/suppliers/{supplier_id}",
        headers=admin_headers,
    ).status_code == 404
    assert client.get("/api/admin/suppliers", headers=admin_headers).json() == []
    archived_response = client.get(
        "/api/admin/suppliers?include_archived=true",
        headers=admin_headers,
    )
    assert archived_response.status_code == 200
    assert len(archived_response.json()) == 1

    with SessionLocal() as db:
        assert db.query(Supplier).count() == 1


def test_supplier_csv_preview_and_import_skip_duplicates_and_unsafe_status_claims():
    reset_db()
    csv_text = "\ufeff" + """company_name,segment,state,location,public_contact_route,source_url,fit_reason,verification_status,contact_status
Example Nutraceuticals,Contract manufacturer,NSW,Sydney,Official company website,https://example.com,Potential contract manufacturing partner,Verify official site and capabilities,Not contacted
Example Nutraceuticals,Contract manufacturer,NSW,Sydney,Official company website,https://example.com,Duplicate row,Verified,Not contacted
,Brand owner,VIC,Melbourne,https://example.org/contact,https://example.org,Missing company,Verified,Not contacted
"""
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-import-admin@example.com")
        operator = create_admin(
            db,
            name="Supplier Import Operator",
            email="supplier-import-operator@example.com",
            role="operator",
            permissions={"manage_suppliers": True},
        )
        admin_headers = auth_headers(admin.id)
        operator_headers = auth_headers(operator.id)

    preview = client.post(
        "/api/admin/suppliers/import/preview",
        headers=operator_headers,
        json={"csv_text": csv_text},
    )
    assert preview.status_code == 200
    preview_data = preview.json()
    assert preview_data["total_rows"] == 3
    assert preview_data["ready_count"] == 1
    assert preview_data["duplicate_count"] == 1
    assert preview_data["error_count"] == 1
    first = preview_data["rows"][0]["payload"]
    assert first["verification_status"] == "unverified"
    assert first["contact_status"] == "researching"
    assert "Fit rationale:" in first["notes"]
    assert "Public contact route:" in first["notes"]
    assert "\\n" not in first["notes"]
    assert "\n" in first["notes"]

    assert client.post(
        "/api/admin/suppliers/import",
        headers=operator_headers,
        json={"csv_text": csv_text},
    ).status_code == 403

    imported = client.post(
        "/api/admin/suppliers/import",
        headers=admin_headers,
        json={"csv_text": csv_text},
    )
    assert imported.status_code == 200
    assert imported.json()["imported_count"] == 1
    assert imported.json()["skipped_count"] == 2

    rows = client.get("/api/admin/suppliers", headers=admin_headers).json()
    assert len(rows) == 1
    assert rows[0]["company_name"] == "Example Nutraceuticals"
    assert rows[0]["verification_status"] == "unverified"

    imported_again = client.post(
        "/api/admin/suppliers/import",
        headers=admin_headers,
        json={"csv_text": csv_text},
    )
    assert imported_again.status_code == 200
    assert imported_again.json()["imported_count"] == 0
    assert imported_again.json()["skipped_count"] == 3


def test_supplier_csv_import_rejects_missing_required_header_and_oversized_input():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-csv-validation@example.com")
        headers = auth_headers(admin.id)

    missing_header = client.post(
        "/api/admin/suppliers/import/preview",
        headers=headers,
        json={"csv_text": "name,website\nExample,https://example.com"},
    )
    assert missing_header.status_code == 422

    oversized = client.post(
        "/api/admin/suppliers/import/preview",
        headers=headers,
        json={"csv_text": "x" * 1_000_001},
    )
    assert oversized.status_code == 422


def test_manual_supplier_create_rejects_duplicate_company_or_website():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-duplicate-admin@example.com")
        headers = auth_headers(admin.id)

    payload = {
        "company_name": "Example Health Pty Ltd",
        "website": "https://www.example-health.com.au",
        "segment": "brand_owner",
    }
    first = client.post("/api/admin/suppliers", headers=headers, json=payload)
    assert first.status_code == 201

    same_name = client.post(
        "/api/admin/suppliers",
        headers=headers,
        json={**payload, "company_name": "  EXAMPLE Health Pty Ltd  ", "website": "https://another-domain.com"},
    )
    assert same_name.status_code == 409

    same_domain = client.post(
        "/api/admin/suppliers",
        headers=headers,
        json={**payload, "company_name": "Different Trading Name", "website": "https://example-health.com.au/contact"},
    )
    assert same_domain.status_code == 409

def test_supplier_csv_preview_detects_duplicate_domains_with_different_company_names():
    reset_db()
    csv_text = """company_name,website,segment
Example Brand One,https://shared-domain.com,brand_owner
Example Brand Two,https://www.shared-domain.com/contact,manufacturer
"""
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-domain-dedupe@example.com")
        headers = auth_headers(admin.id)

    preview = client.post(
        "/api/admin/suppliers/import/preview",
        headers=headers,
        json={"csv_text": csv_text},
    )
    assert preview.status_code == 200
    data = preview.json()
    assert data["ready_count"] == 1
    assert data["duplicate_count"] == 1
    assert data["rows"][1]["duplicate_of"] == "Example Brand One"

    imported = client.post(
        "/api/admin/suppliers/import",
        headers=headers,
        json={"csv_text": csv_text},
    )
    assert imported.status_code == 200
    assert imported.json()["imported_count"] == 1
    assert imported.json()["skipped_count"] == 1

def test_cors_preflight_does_not_enable_cross_origin_credentials():
    response = client.options(
        "/",
        headers={
            "Origin": "https://example-client.invalid",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "*"
    assert response.headers.get("access-control-allow-credentials") is None


def test_database_health_endpoint_checks_live_database():
    reset_db()
    assert client.head("/").status_code == 200
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}



def test_integration_status_is_super_admin_only_and_does_not_disclose_secret_details():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="status-admin@example.com")
        user = User(
            name="Regular User",
            email="status-user@example.com",
            password_hash=hash_password("password123"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        admin_headers = auth_headers(admin.id)
        user_headers = auth_headers(user.id)

    assert client.get("/api/status").status_code == 401
    assert client.get("/api/status", headers=user_headers).status_code == 403

    response = client.get("/api/status", headers=admin_headers)
    assert response.status_code == 200
    payload = response.json()
    assert set(payload) == {
        "app_environment",
        "database",
        "stripe_configured",
        "stripe_webhook_configured",
        "gmail_configured",
        "rate_limit_configured",
        "private_digital_storage_configured",
    }
    assert isinstance(payload["app_environment"], str)
    assert isinstance(payload["private_digital_storage_configured"], bool)
    assert payload["rate_limit_configured"] is False
    assert "gmail_address_value_preview" not in payload
    assert "gmail_app_password_length" not in payload



def test_contact_form_does_not_disclose_smtp_exception_details(monkeypatch):
    reset_db()

    from app.routers import contact as contact_router

    def fail_smtp(*args, **kwargs):
        raise RuntimeError("smtp.internal.example password=secret-value")

    monkeypatch.setattr(contact_router.smtplib, "SMTP_SSL", fail_smtp)
    monkeypatch.setattr(contact_router.settings, "GMAIL_ADDRESS", "contact@example.com")
    monkeypatch.setattr(contact_router.settings, "GMAIL_APP_PASSWORD", "test-app-password")

    response = client.post(
        "/api/contact",
        json={
            "name": "Test Visitor",
            "email": "visitor@example.com",
            "subject": "Test",
            "message": "Hello",
        },
    )
    assert response.status_code == 502
    assert response.json()["detail"] == "Couldn't send the message right now. Please try again later."
    assert "smtp.internal.example" not in response.text
    assert "secret-value" not in response.text


def test_checkout_does_not_disclose_stripe_exception_details(monkeypatch):
    reset_db()

    from app.routers import payments as payments_router
    from app.config import settings

    with SessionLocal() as db:
        db.add(Product(
            id="test-marketplace-item",
            name="Test Item",
            description="Test item",
            name_i18n={"en": "Test Item"},
            description_i18n={"en": "Test item"},
            price=12.50,
            category="wellness",
            icon="item",
            stripe_price_id="price_test_123",
            is_active=True,
        ))
        db.commit()

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(
        payments_router.stripe.Price,
        "retrieve",
        lambda price_id: {
            "active": True,
            "type": "one_time",
            "currency": "aud",
            "unit_amount": 1250,
        },
    )

    def fail_checkout_session(*args, **kwargs):
        raise payments_router.stripe.error.APIConnectionError(
            "stripe.internal.example secret_key=sk_live_sensitive"
        )

    monkeypatch.setattr(
        payments_router.stripe.checkout.Session,
        "create",
        fail_checkout_session,
    )

    response = client.post(
        "/api/payments/create-checkout-session",
        json={
            "type": "marketplace",
            "items": [{"product_id": "test-marketplace-item", "quantity": 1}],
        },
    )
    assert response.status_code == 502
    assert response.json()["detail"] == "Payment provider error. Please try again later."
    assert "stripe.internal.example" not in response.text
    assert "sk_live_sensitive" not in response.text



class FakeCheckoutSession(dict):
    def __getattr__(self, name):
        return self.get(name)


def _seed_checkout_product(product_id):
    with SessionLocal() as db:
        db.add(Product(
            id=product_id,
            name="Test Item",
            description="Test item",
            name_i18n={"en": "Test Item"},
            description_i18n={"en": "Test item"},
            price=12.50,
            category="wellness",
            icon="item",
            stripe_price_id="price_test_123",
            is_active=True,
        ))
        db.commit()


def _mock_marketplace_price(monkeypatch):
    from app.routers import payments as payments_router
    from app.config import settings
    from app import rate_limit as rate_limit_module

    monkeypatch.setattr(rate_limit_module, "_local_counters", {})
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(
        payments_router.stripe.Price,
        "retrieve",
        lambda _price_id: {
            "active": True,
            "type": "one_time",
            "currency": "aud",
            "unit_amount": 1250,
        },
    )
    return payments_router


def test_repeated_checkout_request_reuses_existing_order_and_session(monkeypatch):
    reset_db()
    _seed_checkout_product("idempotent-item")
    payments_router = _mock_marketplace_price(monkeypatch)
    calls = {"create": 0, "retrieve": 0}

    def create_session(**kwargs):
        calls["create"] += 1
        assert kwargs["idempotency_key"].startswith("hm-checkout-order-")
        return FakeCheckoutSession(id="cs_test_reused", url="https://checkout.stripe.test/reused")

    def retrieve_session(session_id):
        calls["retrieve"] += 1
        assert session_id == "cs_test_reused"
        return FakeCheckoutSession(status="open", url="https://checkout.stripe.test/reused")

    monkeypatch.setattr(payments_router.stripe.checkout.Session, "create", create_session)
    monkeypatch.setattr(payments_router.stripe.checkout.Session, "retrieve", retrieve_session)

    headers = {"Idempotency-Key": "same-cart-attempt-123"}
    payload = {
        "type": "marketplace",
        "items": [{"product_id": "idempotent-item", "quantity": 1}],
    }
    first = client.post("/api/payments/create-checkout-session", json=payload, headers=headers)
    second = client.post("/api/payments/create-checkout-session", json=payload, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["order_id"] == first.json()["order_id"]
    assert second.json()["order_access_token"] == first.json()["order_access_token"]
    assert second.json()["checkout_url"] == first.json()["checkout_url"]
    assert calls == {"create": 1, "retrieve": 1}
    with SessionLocal() as db:
        assert db.query(Order).count() == 1


def test_checkout_idempotency_key_cannot_be_reused_for_a_different_cart(monkeypatch):
    reset_db()
    _seed_checkout_product("first-item")
    _seed_checkout_product("second-item")
    payments_router = _mock_marketplace_price(monkeypatch)
    calls = {"create": 0}

    def create_session(**kwargs):
        calls["create"] += 1
        return FakeCheckoutSession(id="cs_test_one", url="https://checkout.stripe.test/one")

    monkeypatch.setattr(payments_router.stripe.checkout.Session, "create", create_session)
    headers = {"Idempotency-Key": "same-cart-attempt-456"}

    first = client.post(
        "/api/payments/create-checkout-session",
        json={"type": "marketplace", "items": [{"product_id": "first-item", "quantity": 1}]},
        headers=headers,
    )
    second = client.post(
        "/api/payments/create-checkout-session",
        json={"type": "marketplace", "items": [{"product_id": "second-item", "quantity": 1}]},
        headers=headers,
    )

    assert first.status_code == 200
    assert second.status_code == 409
    assert "different cart or account" in second.json()["detail"]
    assert calls["create"] == 1
    with SessionLocal() as db:
        assert db.query(Order).count() == 1


def test_checkout_retry_after_provider_timeout_keeps_order_and_stripe_key(monkeypatch):
    reset_db()
    _seed_checkout_product("retry-item")
    payments_router = _mock_marketplace_price(monkeypatch)
    attempts = []

    def create_session(**kwargs):
        attempts.append(kwargs["idempotency_key"])
        if len(attempts) == 1:
            raise payments_router.stripe.error.APIConnectionError("temporary network failure")
        return FakeCheckoutSession(id="cs_test_after_retry", url="https://checkout.stripe.test/retry")

    monkeypatch.setattr(payments_router.stripe.checkout.Session, "create", create_session)
    headers = {"Idempotency-Key": "same-cart-attempt-789"}
    payload = {
        "type": "marketplace",
        "items": [{"product_id": "retry-item", "quantity": 1}],
    }

    failed = client.post("/api/payments/create-checkout-session", json=payload, headers=headers)
    with SessionLocal() as db:
        order_after_failure = db.query(Order).one()
        first_order_id = str(order_after_failure.id)
        assert order_after_failure.status == "pending"
        assert order_after_failure.stripe_session_id is None

    retried = client.post("/api/payments/create-checkout-session", json=payload, headers=headers)

    assert failed.status_code == 502
    assert retried.status_code == 200
    assert retried.json()["order_id"] == first_order_id
    assert attempts[0] == attempts[1]
    with SessionLocal() as db:
        assert db.query(Order).count() == 1
        assert db.query(Order).one().stripe_session_id == "cs_test_after_retry"


def test_stripe_webhook_only_marks_settled_payments_as_paid(monkeypatch):
    reset_db()

    from app.routers import payments as payments_router
    from app.config import settings

    with SessionLocal() as db:
        unpaid_order = Order(
            items=[{"id": "test-item", "name": "Test Item", "qty": 1, "price": 12.50}],
            amount_total=12.50,
            currency="usd",
            status="pending",
            stripe_session_id="cs_test_delayed",
        )
        paid_order = Order(
            items=[{"id": "test-item", "name": "Test Item", "qty": 1, "price": 12.50}],
            amount_total=12.50,
            currency="usd",
            status="pending",
            stripe_session_id="cs_test_paid",
        )
        db.add_all([unpaid_order, paid_order])
        db.commit()
        unpaid_id, paid_id = unpaid_order.id, paid_order.id

    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_test_placeholder")
    event_holder = {"event": None}
    monkeypatch.setattr(
        payments_router.stripe.Webhook,
        "construct_event",
        lambda *args, **kwargs: event_holder["event"],
    )

    event_holder["event"] = {
        "type": "checkout.session.completed",
        "data": {"object": {"id": "cs_test_delayed", "payment_status": "unpaid"}},
    }
    unpaid_response = client.post(
        "/api/payments/webhook",
        content=b"{}",
        headers={"stripe-signature": "test-signature"},
    )
    assert unpaid_response.status_code == 200

    with SessionLocal() as db:
        assert db.query(Order).filter(Order.id == unpaid_id).one().status == "pending"

    event_holder["event"] = {
        "type": "checkout.session.async_payment_succeeded",
        "data": {"object": {
            "id": "cs_test_paid",
            "payment_status": "paid",
            "amount_total": 1250,
            "currency": "usd",
            "metadata": {"order_id": str(paid_id), "purchase_type": "marketplace"},
            "shipping_details": {
                "name": "Test Recipient",
                "address": {"line1": "1 Test Street", "city": "Sydney", "state": "NSW", "postal_code": "2000", "country": "AU"},
            },
            "customer_details": {"phone": "+61400000000"},
        }},
    }
    # A signed event with the wrong amount must not settle the order.
    event_holder["event"]["data"]["object"]["amount_total"] = 1
    mismatched_response = client.post(
        "/api/payments/webhook",
        content=b"{}",
        headers={"stripe-signature": "test-signature"},
    )
    assert mismatched_response.status_code == 200
    with SessionLocal() as db:
        assert db.query(Order).filter(Order.id == paid_id).one().status == "pending"

    # The matching amount, currency and order metadata may then settle it.
    event_holder["event"]["data"]["object"]["amount_total"] = 1250
    paid_response = client.post(
        "/api/payments/webhook",
        content=b"{}",
        headers={"stripe-signature": "test-signature"},
    )
    assert paid_response.status_code == 200

    with SessionLocal() as db:
        paid = db.query(Order).filter(Order.id == paid_id).one()
        assert paid.status == "paid"
        assert paid.shipping_details["name"] == "Test Recipient"
        assert paid.shipping_details["address"]["city"] == "Sydney"
        assert paid.shipping_details["phone"] == "+61400000000"



def test_marketplace_checkout_records_aud_and_uses_matching_stripe_price(monkeypatch):
    from types import SimpleNamespace
    from app.routers import payments as payments_router
    from app.config import settings

    reset_db()
    with SessionLocal() as db:
        db.add(Product(
            id="aud-marketplace-item",
            name="AUD Marketplace Item",
            description="Test item",
            name_i18n={"en": "AUD Marketplace Item"},
            description_i18n={"en": "Test item"},
            price=12.50,
            category="wellness",
            icon="item",
            stripe_price_id="price_aud_123",
            is_active=True,
        ))
        db.commit()

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(
        payments_router.stripe.Price,
        "retrieve",
        lambda price_id: {
            "active": True,
            "type": "one_time",
            "currency": "aud",
            "unit_amount": 1250,
        },
    )
    checkout_args = {}
    def fake_checkout_create(**kwargs):
        checkout_args.update(kwargs)
        return SimpleNamespace(id="cs_test_aud", url="https://checkout.stripe.com/test")
    monkeypatch.setattr(payments_router.stripe.checkout.Session, "create", fake_checkout_create)

    response = client.post(
        "/api/payments/create-checkout-session",
        json={
            "type": "marketplace",
            "items": [{"product_id": "aud-marketplace-item", "quantity": 1}],
        },
    )
    assert response.status_code == 200
    assert checkout_args["shipping_address_collection"] == {"allowed_countries": ["AU"]}
    assert checkout_args["phone_number_collection"] == {"enabled": True}

    with SessionLocal() as db:
        order = db.query(Order).filter(Order.stripe_session_id == "cs_test_aud").first()
        assert order is not None
        assert order.currency == "aud"
        assert float(order.amount_total) == 12.50


def test_marketplace_checkout_rejects_non_aud_stripe_price(monkeypatch):
    from app.routers import payments as payments_router
    from app.config import settings

    reset_db()
    with SessionLocal() as db:
        db.add(Product(
            id="usd-marketplace-item",
            name="Wrong Currency Item",
            description="Test item",
            name_i18n={"en": "Wrong Currency Item"},
            description_i18n={"en": "Test item"},
            price=12.50,
            category="wellness",
            icon="item",
            stripe_price_id="price_usd_123",
            is_active=True,
        ))
        db.commit()

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(
        payments_router.stripe.Price,
        "retrieve",
        lambda price_id: {
            "active": True,
            "type": "one_time",
            "currency": "usd",
            "unit_amount": 1250,
        },
    )

    response = client.post(
        "/api/payments/create-checkout-session",
        json={
            "type": "marketplace",
            "items": [{"product_id": "usd-marketplace-item", "quantity": 1}],
        },
    )
    assert response.status_code == 503
    assert "does not match the AUD catalogue" in response.json()["detail"]


def test_marketplace_checkout_rejects_stripe_amount_mismatch(monkeypatch):
    from app.routers import payments as payments_router
    from app.config import settings

    reset_db()
    with SessionLocal() as db:
        db.add(Product(
            id="wrong-amount-item",
            name="Wrong Amount Item",
            description="Test item",
            name_i18n={"en": "Wrong Amount Item"},
            description_i18n={"en": "Test item"},
            price=12.50,
            category="wellness",
            icon="item",
            stripe_price_id="price_wrong_amount",
            is_active=True,
        ))
        db.commit()

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(
        payments_router.stripe.Price,
        "retrieve",
        lambda price_id: {
            "active": True,
            "type": "one_time",
            "currency": "aud",
            "unit_amount": 999,
        },
    )

    response = client.post(
        "/api/payments/create-checkout-session",
        json={
            "type": "marketplace",
            "items": [{"product_id": "wrong-amount-item", "quantity": 1}],
        },
    )
    assert response.status_code == 503
    assert "does not match the AUD catalogue" in response.json()["detail"]


def test_manual_supplier_product_rejects_non_http_or_credentialed_urls():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-manual-url-validation@example.com")
        supplier = Supplier(
            company_name="Manual URL Validation Supplier",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        headers = auth_headers(admin.id)
        supplier_id = supplier.id

    base = {
        "supplier_id": supplier_id,
        "name": "Example Supplier Product",
        "product_type": "food",
    }
    unsafe = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={**base, "product_url": "javascript:alert(1)"},
    )
    assert unsafe.status_code == 422

    credentialed = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={**base, "product_url": "https://user:password@supplier.example/product"},
    )
    assert credentialed.status_code == 422

    valid = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={**base, "product_url": "https://supplier.example/products/item"},
    )
    assert valid.status_code == 201



def test_supplier_catalogue_csv_import_handles_utf8_bom_and_keeps_offer_unconfirmed():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-catalogue-csv-admin@example.com")
        supplier = Supplier(
            company_name="BOM Catalogue Supplier",
            website="https://bom-supplier.example",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        headers = auth_headers(admin.id)
        supplier_id = supplier.id

    csv_text = "\ufeff" + (
        "product_name,supplier_sku,product_type,wholesale_price,price_includes_gst,minimum_order_quantity,order_unit\n"
        "Organic Oat Flour,OAT-001,food,12.50,yes,5,1 kg bag"
    )
    preview = client.post(
        "/api/admin/supplier-catalogue/import/preview",
        headers=headers,
        json={"supplier_id": supplier_id, "csv_text": csv_text},
    )
    assert preview.status_code == 200
    assert preview.json()["ready_count"] == 1
    assert preview.json()["offer_count"] == 1

    imported = client.post(
        "/api/admin/supplier-catalogue/import",
        headers=headers,
        json={"supplier_id": supplier_id, "csv_text": csv_text},
    )
    assert imported.status_code == 200
    assert imported.json()["imported_products"] == 1
    assert imported.json()["imported_offers"] == 1

    products = client.get(
        "/api/admin/supplier-catalogue/products?supplier_id=" + supplier_id,
        headers=headers,
    )
    assert products.status_code == 200
    assert len(products.json()) == 1
    assert products.json()[0]["name"] == "Organic Oat Flour"
    assert products.json()[0]["regulatory_status"] == "not_assessed"

    offers = client.get(
        "/api/admin/supplier-catalogue/offers",
        headers=headers,
    )
    assert offers.status_code == 200
    assert len(offers.json()) == 1
    assert offers.json()[0]["status"] == "unconfirmed"
    assert offers.json()[0]["price_includes_gst"] is True


def test_supplier_catalogue_product_and_offer_workflow():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db)
        supplier = Supplier(
            company_name="Catalogue Test Supplier",
            website="https://supplier.example",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
            verification_status="unverified",
            contact_status="researching",
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        headers = auth_headers(admin.id)
        supplier_id = supplier.id

    product_response = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={
            "supplier_id": supplier_id,
            "supplier_sku": "TEST-001",
            "name": "Organic Oat Powder",
            "category": "food ingredients",
            "product_type": "food",
        },
    )
    assert product_response.status_code == 201
    supplier_product_id = product_response.json()["id"]

    duplicate_sku = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={
            "supplier_id": supplier_id,
            "supplier_sku": "test-001",
            "name": "Duplicate SKU Product",
            "product_type": "food",
        },
    )
    assert duplicate_sku.status_code == 409

    offer_response = client.post(
        "/api/admin/supplier-catalogue/offers",
        headers=headers,
        json={
            "supplier_product_id": supplier_product_id,
            "currency": "AUD",
            "wholesale_price": 18.5,
            "minimum_order_quantity": 5,
            "order_unit": "1 kg bag",
            "delivery_method": "Courier",
            "status": "unconfirmed",
        },
    )
    assert offer_response.status_code == 201
    assert offer_response.json()["wholesale_price"] == 18.5
    assert offer_response.json()["minimum_order_quantity"] == 5

    confirmed_offer = client.post(
        "/api/admin/supplier-catalogue/offers",
        headers=headers,
        json={
            "supplier_product_id": supplier_product_id,
            "currency": "AUD",
            "wholesale_price": 18.5,
            "status": "confirmed",
            "last_confirmed_at": "2099-01-01T00:00:00",
        },
    )
    assert confirmed_offer.status_code == 201
    assert datetime.fromisoformat(confirmed_offer.json()["last_confirmed_at"]).year < 2099

    listed_products = client.get(
        "/api/admin/supplier-catalogue/products?supplier_id=" + supplier_id,
        headers=headers,
    )
    assert listed_products.status_code == 200
    assert len(listed_products.json()) == 1

    listed_offers = client.get(
        "/api/admin/supplier-catalogue/offers?supplier_product_id=" + supplier_product_id,
        headers=headers,
    )
    assert listed_offers.status_code == 200
    assert len(listed_offers.json()) == 2


def test_supplier_purchase_order_requires_paid_order_confirmed_offer_and_safe_status_flow():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db)
        supplier = Supplier(
            company_name="PO Test Supplier",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
            verification_status="verified",
            contact_status="researching",
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        marketplace_product = Product(
            id="po-marketplace-product",
            name="PO Marketplace Product",
            description="Test product",
            name_i18n={"en": "PO Marketplace Product"},
            description_i18n={"en": "Test product"},
            price=20,
            category="food",
            icon="item",
            is_active=False,
        )
        product = SupplierProduct(
            supplier_id=supplier.id,
            supplier_sku="PO-001",
            name="Test Oat Flour",
            product_type="food",
            regulatory_status="not_assessed",
            is_available=True,
            marketplace_product_id="po-marketplace-product",
        )
        paid_order = Order(
            items=[{"id": "po-marketplace-product", "product_id": "po-marketplace-product", "name": "Marketplace Item", "qty": 3, "quantity": 3, "price": 20}],
            amount_total=20,
            currency="aud",
            status="paid",
            delivery_status="pending",
        )
        db.add_all([product, paid_order])
        db.commit()
        db.refresh(product)
        db.refresh(paid_order)
        offer = SupplierOffer(
            supplier_product_id=product.id,
            currency="AUD",
            wholesale_price=8.25,
            minimum_order_quantity=2,
            status="confirmed",
            last_confirmed_at=__import__("datetime").datetime.utcnow(),
        )
        db.add(offer)
        db.commit()
        offer_id = offer.id
        headers = auth_headers(admin.id)
        supplier_id, product_id, order_id = supplier.id, product.id, paid_order.id

    response = client.post(
        "/api/admin/purchase-orders",
        headers=headers,
        json={
            "order_id": order_id,
            "supplier_id": supplier_id,
            "lines": [{"supplier_product_id": product_id, "quantity": 3}],
        },
    )
    assert response.status_code == 201
    po = response.json()
    assert po["currency"] == "AUD"
    assert po["amount_total"] == 24.75
    assert po["items"][0]["quantity"] == 3
    po_id = po["id"]

    duplicate = client.post(
        "/api/admin/purchase-orders",
        headers=headers,
        json={
            "order_id": order_id,
            "supplier_id": supplier_id,
            "lines": [{"supplier_product_id": product_id, "quantity": 3}],
        },
    )
    assert duplicate.status_code == 409

    # A supplier price change after draft creation must block submission.
    with SessionLocal() as db:
        current_offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id).first()
        current_offer.wholesale_price = 9.00
        db.commit()

    stale_price = client.patch(
        f"/api/admin/purchase-orders/{po_id}/status",
        headers=headers,
        json={"status": "submitted"},
    )
    assert stale_price.status_code == 409
    assert "price has changed" in stale_price.json()["detail"]

    with SessionLocal() as db:
        current_offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id).first()
        current_offer.wholesale_price = 8.25
        db.commit()

    submitted = client.patch(
        f"/api/admin/purchase-orders/{po_id}/status",
        headers=headers,
        json={"status": "submitted", "supplier_reference": "SUP-PO-001"},
    )
    assert submitted.status_code == 200
    assert submitted.json()["submitted_at"] is not None

    acknowledged = client.patch(
        f"/api/admin/purchase-orders/{po_id}/status",
        headers=headers,
        json={"status": "acknowledged"},
    )
    assert acknowledged.status_code == 200

    fulfilled = client.patch(
        f"/api/admin/purchase-orders/{po_id}/status",
        headers=headers,
        json={"status": "fulfilled"},
    )
    assert fulfilled.status_code == 200
    assert fulfilled.json()["fulfilled_at"] is not None

    invalid_regression = client.patch(
        f"/api/admin/purchase-orders/{po_id}/status",
        headers=headers,
        json={"status": "submitted"},
    )
    assert invalid_regression.status_code == 409

    listed = client.get("/api/admin/purchase-orders", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1


def test_supplier_product_marketplace_mapping_is_super_admin_only():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db)
        operator = create_admin(db, email="mapping-operator@example.com", role="operator", permissions={"manage_suppliers": True})
        supplier = Supplier(
            company_name="Mapping Supplier",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
        )
        marketplace_product = Product(
            id="mapping-marketplace-item",
            name="Mapped Marketplace Item",
            description="Test",
            name_i18n={"en": "Mapped Marketplace Item"},
            description_i18n={"en": "Test"},
            price=15,
            category="food",
            icon="item",
            is_active=False,
        )
        db.add_all([supplier, marketplace_product])
        db.commit()
        db.refresh(supplier)
        supplier_product = SupplierProduct(
            supplier_id=supplier.id,
            name="Supplier Source Item",
            product_type="food",
            marketplace_product_id=None,
        )
        db.add(supplier_product)
        db.commit()
        db.refresh(supplier_product)
        supplier_product_id = supplier_product.id
        admin_headers = auth_headers(admin.id)
        operator_headers = auth_headers(operator.id)

    blocked = client.patch(
        f"/api/admin/supplier-catalogue/products/{supplier_product_id}/mapping",
        headers=operator_headers,
        json={"marketplace_product_id": "mapping-marketplace-item"},
    )
    assert blocked.status_code == 403

    mapped = client.patch(
        f"/api/admin/supplier-catalogue/products/{supplier_product_id}/mapping",
        headers=admin_headers,
        json={
            "marketplace_product_id": "mapping-marketplace-item",
            "regulatory_identifier": "AUST L 123456",
            "regulatory_status": "verified_for_scope",
        },
    )
    assert mapped.status_code == 200
    assert mapped.json()["marketplace_product_id"] == "mapping-marketplace-item"
    assert mapped.json()["regulatory_identifier"] == "AUST L 123456"
    assert mapped.json()["regulatory_status"] == "verified_for_scope"

    unmapped = client.patch(
        f"/api/admin/supplier-catalogue/products/{supplier_product_id}/mapping",
        headers=admin_headers,
        json={"marketplace_product_id": None},
    )
    assert unmapped.status_code == 200
    assert unmapped.json()["marketplace_product_id"] is None


def test_supplier_catalogue_creation_requires_super_admin():
    reset_db()
    with SessionLocal() as db:
        operator = create_admin(db, email="operator@example.com", role="operator", permissions={"manage_suppliers": True})
        headers = auth_headers(operator.id)
    response = client.post(
        "/api/admin/supplier-catalogue/products",
        headers=headers,
        json={"supplier_id": "00000000-0000-0000-0000-000000000000", "name": "Blocked Item"},
    )
    assert response.status_code == 403


def test_supplier_catalogue_csv_rejects_unsafe_product_urls_and_oversized_fields():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db, email="supplier-url-validation@example.com")
        supplier = Supplier(
            company_name="URL Validation Supplier",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        headers = auth_headers(admin.id)
        supplier_id = supplier.id

    csv_text = (
        "product_name,supplier_sku,product_url,brand\n"
        "Unsafe Script URL,URL-001,javascript:alert(1),Safe Brand\n"
        "Unsafe FTP URL,URL-002,ftp://supplier.example/item,Safe Brand\n"
        "Valid Product,URL-003,https://supplier.example/products/item,Safe Brand\n"
        "Oversized Brand,URL-004,https://supplier.example/products/other," + ("B" * 161) + "\n"
    )
    preview = client.post(
        "/api/admin/supplier-catalogue/import/preview",
        headers=headers,
        json={"supplier_id": supplier_id, "csv_text": csv_text},
    )
    assert preview.status_code == 200
    data = preview.json()
    assert data["total_rows"] == 4
    assert data["ready_count"] == 1
    assert data["error_count"] == 3
    assert "HTTP or HTTPS" in " ".join(data["rows"][0]["errors"])
    assert "HTTP or HTTPS" in " ".join(data["rows"][1]["errors"])
    assert "Brand exceeds 160" in " ".join(data["rows"][3]["errors"])


def test_supplier_catalogue_csv_preview_and_import_creates_unconfirmed_offer():
    reset_db()
    with SessionLocal() as db:
        admin = create_admin(db)
        supplier = Supplier(
            company_name="CSV Catalogue Supplier",
            segment="wholesaler",
            country="Australia",
            product_categories=["food"],
            verification_status="unverified",
            contact_status="researching",
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        headers = auth_headers(admin.id)
        supplier_id = supplier.id

    csv_text = (
        "product_name,supplier_sku,brand,category,pack_size,product_type,"
        "wholesale_price,minimum_order_quantity,order_unit,delivery_method\n"
        "Organic Oat Powder,OAT-001,Example Brand,food ingredients,1 kg,food,18.50,5,bag,courier\n"
    )
    preview = client.post(
        "/api/admin/supplier-catalogue/import/preview",
        headers=headers,
        json={"supplier_id": supplier_id, "csv_text": csv_text},
    )
    assert preview.status_code == 200
    assert preview.json()["ready_count"] == 1
    assert preview.json()["offer_count"] == 1

    imported = client.post(
        "/api/admin/supplier-catalogue/import",
        headers=headers,
        json={"supplier_id": supplier_id, "csv_text": csv_text},
    )
    assert imported.status_code == 200
    assert imported.json()["imported_products"] == 1
    assert imported.json()["imported_offers"] == 1

    with SessionLocal() as db:
        product = db.query(SupplierProduct).filter(SupplierProduct.supplier_id == supplier_id).first()
        offer = db.query(SupplierOffer).filter(SupplierOffer.supplier_product_id == product.id).first()
        assert product.name == "Organic Oat Powder"
        assert float(offer.wholesale_price) == 18.5
        assert float(offer.minimum_order_quantity) == 5
        assert offer.status == "unconfirmed"

def test_customer_order_history_is_scoped_and_returns_tracking_without_shipping_address():
    reset_db()
    with SessionLocal() as db:
        customer = User(
            name="Order Customer",
            email="order-customer@example.com",
            password_hash=hash_password("password123"),
        )
        other_customer = User(
            name="Other Customer",
            email="other-customer@example.com",
            password_hash=hash_password("password123"),
        )
        db.add_all([customer, other_customer])
        db.commit()
        db.refresh(customer)
        db.refresh(other_customer)
        own_order = Order(
            user_id=customer.id,
            items=[{"id": "item-a", "name": "Item A", "qty": 2, "price": 12.5}],
            amount_total=25,
            currency="aud",
            status="paid",
            delivery_status="shipped",
            shipping_carrier="Australia Post",
            tracking_number="TRACK-123",
            tracking_url="https://auspost.com.au/mypost/track/#/details/TRACK-123",
            shipping_details={"name": "Private Name", "address": {"line1": "Private Street"}},
        )
        db.add_all([
            own_order,
            Order(
                user_id=other_customer.id,
                items=[{"id": "secret", "name": "Other Customer Item", "qty": 1}],
                amount_total=99,
                currency="aud",
                status="paid",
            ),
            Order(
                user_id=None,
                items=[{"id": "guest", "name": "Guest Item", "qty": 1}],
                amount_total=10,
                currency="aud",
                status="paid",
            ),
        ])
        db.commit()
        headers = auth_headers(customer.id)

    unauthenticated = client.get("/api/payments/orders")
    assert unauthenticated.status_code == 401

    response = client.get("/api/payments/orders", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["items"][0]["name"] == "Item A"
    assert data[0]["shipping_carrier"] == "Australia Post"
    assert data[0]["tracking_number"] == "TRACK-123"
    assert data[0]["tracking_url"].startswith("https://")
    assert data[0]["delivery_status"] == "shipped"
    assert "shipping_details" not in data[0]
    assert "Private Name" not in response.text
    assert "Other Customer Item" not in response.text
    assert "Guest Item" not in response.text

def test_guest_order_verification_requires_header_token_and_returns_tracking_only():
    reset_db()
    token = "guest-order-access-token-for-test"
    with SessionLocal() as db:
        order = Order(
            user_id=None,
            items=[{"id": "guest-item", "name": "Guest Item", "qty": 1}],
            amount_total=18.5,
            currency="aud",
            status="paid",
            delivery_status="shipped",
            shipping_carrier="Australia Post",
            tracking_number="GUEST-TRACK-456",
            tracking_url="https://auspost.com.au/mypost/track/#/details/GUEST-TRACK-456",
            shipping_details={"name": "Private Guest", "address": {"line1": "Private Road"}},
            access_token=token,
        )
        db.add(order)
        db.commit()
        order_id = str(order.id)

    # Query-string credentials are deliberately rejected to prevent URL leakage.
    query_response = client.post(f"/api/payments/orders/{order_id}/verify?token={token}")
    assert query_response.status_code == 404

    missing_response = client.post(f"/api/payments/orders/{order_id}/verify")
    assert missing_response.status_code == 404

    response = client.post(
        f"/api/payments/orders/{order_id}/verify",
        headers={"X-Order-Access-Token": token},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == order_id
    assert data["status"] == "paid"
    assert data["delivery_status"] == "shipped"
    assert data["shipping_carrier"] == "Australia Post"
    assert data["tracking_number"] == "GUEST-TRACK-456"
    assert data["tracking_url"].startswith("https://")
    assert "shipping_details" not in data
    assert "Private Guest" not in response.text
    assert "Private Road" not in response.text

def test_order_fulfillment_requires_manage_orders_not_manage_reports():
    reset_db()
    with SessionLocal() as db:
        reports_operator = create_admin(
            db,
            email="reports-only@example.com",
            role="operator",
            permissions={"manage_reports": True},
        )
        orders_operator = create_admin(
            db,
            email="orders-only@example.com",
            role="operator",
            permissions={"manage_orders": True},
        )
        reports_headers = auth_headers(reports_operator.id)
        orders_headers = auth_headers(orders_operator.id)

    assert client.get("/api/admin/orders", headers=reports_headers).status_code == 403
    assert client.get("/api/admin/orders", headers=orders_headers).status_code == 200




def test_delivery_tracking_url_requires_absolute_https_without_credentials():
    valid = DeliveryStatusUpdate(
        delivery_status="shipped",
        tracking_url="https://auspost.com.au/mypost/track/#/details/TRACK123",
    )
    assert valid.tracking_url.startswith("https://auspost.com.au/")

    for invalid_url in [
        "http://auspost.com.au/track/TRACK123",
        "javascript:alert(1)",
        "https://",
        "https://user:password@auspost.com.au/track/TRACK123",
        "https://auspost.com.au/track with spaces",
        "https://auspost.com.au:99999/track/TRACK123",
    ]:
        try:
            DeliveryStatusUpdate(delivery_status="shipped", tracking_url=invalid_url)
        except ValueError:
            continue
        raise AssertionError(f"Invalid tracking URL was accepted: {invalid_url}")


def test_integration_status_reports_effective_environment_only_to_super_admin(monkeypatch):
    reset_db()
    monkeypatch.setattr(settings, "APP_ENV", "development")
    with SessionLocal() as db:
        admin = create_admin(db, email="environment-admin@example.com")
        operator = create_admin(
            db,
            name="Environment Operator",
            email="environment-operator@example.com",
            role="operator",
            permissions={"manage_orders": True},
        )
        admin_headers = auth_headers(admin.id)
        operator_headers = auth_headers(operator.id)

    response = client.get("/api/status", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["app_environment"] == "development"
    assert set(response.json()) == {
        "app_environment",
        "database",
        "stripe_configured",
        "stripe_webhook_configured",
        "gmail_configured",
        "rate_limit_configured",
        "private_digital_storage_configured",
    }
    assert client.get("/api/status", headers=operator_headers).status_code == 403
