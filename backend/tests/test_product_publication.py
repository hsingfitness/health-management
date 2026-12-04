import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("product_publication_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.security import create_access_token, hash_password

client = TestClient(app)


def create_admin_headers():
    with SessionLocal() as db:
        admin = User(
            name="Product Admin",
            email="product-admin@example.com",
            password_hash=hash_password("password123"),
            role="super_admin",
            permissions={},
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        return {"Authorization": f"Bearer {create_access_token(admin.id)}"}


def test_new_product_is_hidden_until_admin_explicitly_activates_it():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    headers = create_admin_headers()

    response = client.post(
        "/api/admin/products",
        headers=headers,
        json={
            "id": "review-pending-item",
            "name_i18n": {"en": "Review Pending Item"},
            "description_i18n": {"en": "Awaiting product and supplier review."},
            "price": 10.00,
        },
    )
    assert response.status_code == 201
    assert response.json()["is_active"] is False
    assert client.get("/api/products").json() == []


def test_product_cannot_be_activated_until_stripe_is_configured(monkeypatch):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    headers = create_admin_headers()

    blocked_create = client.post(
        "/api/admin/products",
        headers=headers,
        json={
            "id": "blocked-active-item",
            "name_i18n": {"en": "Blocked Active Item"},
            "price": 10.00,
            "is_active": True,
        },
    )
    assert blocked_create.status_code == 400
    assert "Stripe Price ID" in blocked_create.json()["detail"]

    created = client.post(
        "/api/admin/products",
        headers=headers,
        json={
            "id": "reviewed-item",
            "name_i18n": {"en": "Reviewed Item"},
            "price": 10.00,
        },
    )
    assert created.status_code == 201
    product_id = created.json()["id"]

    blocked_update = client.put(
        f"/api/admin/products/{product_id}",
        headers=headers,
        json={"is_active": True},
    )
    assert blocked_update.status_code == 400

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_test_placeholder")
    activated = client.put(
        f"/api/admin/products/{product_id}",
        headers=headers,
        json={"is_active": True, "stripe_price_id": "price_test_placeholder"},
    )
    assert activated.status_code == 200
    assert activated.json()["is_active"] is True
    assert len(client.get("/api/products").json()) == 1
