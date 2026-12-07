import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("digital_library_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import DigitalAsset, Order, Product, User
from app.security import create_access_token

client = TestClient(app)


def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def create_paid_customer_and_asset():
    with SessionLocal() as db:
        user = User(
            name="Learning Customer",
            email="learning-customer@example.com",
            password_hash="not-used-in-this-test",
            role="user",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        product = Product(
            id="hkw-test-workbook",
            name="Handwashing Workbook",
            description="A PDF learning resource.",
            name_i18n={"en": "Handwashing Workbook"},
            description_i18n={"en": "A PDF learning resource."},
            price=12.00,
            category="healthy-kids-world",
            icon="📘",
            badges=[],
            is_active=True,
            content_type="digital_pdf",
        )
        db.add(product)
        db.commit()

        order = Order(
            user_id=str(user.id),
            items=[{
                "id": product.id,
                "product_id": product.id,
                "content_type": "digital_pdf",
                "name": product.name,
                "qty": 1,
            }],
            amount_total=12.00,
            currency="aud",
            status="paid",
        )
        db.add(order)
        db.commit()

        asset = DigitalAsset(
            product_id=product.id,
            asset_type="pdf",
            title="Handwashing Workbook",
            description="Printable activities.",
            storage_path=f"{product.id}/workbook.pdf",
            file_name="workbook.pdf",
            sort_order=0,
            is_active=True,
        )
        db.add(asset)
        db.commit()
        db.refresh(asset)
        return str(user.id), str(asset.id)


def test_paid_customer_sees_owned_resources_and_gets_short_lived_access(monkeypatch):
    reset_database()
    user_id, asset_id = create_paid_customer_and_asset()
    monkeypatch.setattr(
        "app.routers.digital._create_signed_url",
        lambda storage_path, expires_in: "https://storage.example/signed/workbook.pdf",
    )
    headers = {"Authorization": f"Bearer {create_access_token(user_id)}"}

    library = client.get("/api/digital/library", headers=headers)
    assert library.status_code == 200
    assert library.json()["items"][0]["assets"][0]["id"] == asset_id
    assert "storage_path" not in library.json()["items"][0]["assets"][0]

    access = client.post(f"/api/digital/assets/{asset_id}/access", headers=headers)
    assert access.status_code == 200
    assert access.json()["signed_url"] == "https://storage.example/signed/workbook.pdf"
    assert access.json()["expires_in"] == 300


def test_customer_without_paid_order_cannot_open_learning_resource(monkeypatch):
    reset_database()
    _owner_id, asset_id = create_paid_customer_and_asset()
    with SessionLocal() as db:
        user = User(
            name="Unpaid Customer",
            email="unpaid-customer@example.com",
            password_hash="not-used-in-this-test",
            role="user",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = create_access_token(str(user.id))

    monkeypatch.setattr(
        "app.routers.digital._create_signed_url",
        lambda storage_path, expires_in: "https://storage.example/should-not-be-called",
    )
    response = client.post(
        f"/api/digital/assets/{asset_id}/access",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403
