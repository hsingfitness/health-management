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
import stripe
from types import SimpleNamespace

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import DigitalAsset, Product, Supplier, SupplierOffer, SupplierProduct, User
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
            "content_type": "digital_text",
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
            "content_type": "digital_text",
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



def test_physical_product_requires_verified_supplier_and_product_review_before_activation(monkeypatch):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    headers = create_admin_headers()
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_test_placeholder")

    created = client.post(
        "/api/admin/products",
        headers=headers,
        json={
            "id": "physical-review-item",
            "name_i18n": {"en": "Physical Review Item"},
            "description_i18n": {"en": "Test physical item"},
            "price": 10.00,
            "stripe_price_id": "price_test_physical",
            "content_type": "physical",
        },
    )
    assert created.status_code == 201

    with SessionLocal() as db:
        supplier = Supplier(
            company_name="Pending Supplier",
            segment="wholesaler",
            country="Australia",
            verification_status="unverified",
            contact_status="researching",
        )
        db.add(supplier)
        db.commit()
        db.refresh(supplier)
        source = SupplierProduct(
            supplier_id=supplier.id,
            name="Supplier Physical Item",
            product_type="complementary_medicine",
            regulatory_status="not_assessed",
            marketplace_product_id="physical-review-item",
            is_available=True,
        )
        db.add(source)
        db.commit()
        db.refresh(source)
        offer = SupplierOffer(
            supplier_product_id=source.id,
            currency="AUD",
            wholesale_price=5.00,
            status="confirmed",
            last_confirmed_at=__import__("datetime").datetime.utcnow(),
        )
        db.add(offer)
        db.commit()
        source_id = source.id
        supplier_id = supplier.id

    blocked_supplier = client.put(
        "/api/admin/products/physical-review-item",
        headers=headers,
        json={"is_active": True},
    )
    assert blocked_supplier.status_code == 400
    assert "verified supplier" in blocked_supplier.json()["detail"]

    with SessionLocal() as db:
        db.query(Supplier).filter(Supplier.id == supplier_id).update({"verification_status": "verified"})
        db.commit()

    blocked_review = client.put(
        "/api/admin/products/physical-review-item",
        headers=headers,
        json={"is_active": True},
    )
    assert blocked_review.status_code == 400
    assert "product review" in blocked_review.json()["detail"]

    with SessionLocal() as db:
        db.query(SupplierProduct).filter(SupplierProduct.id == source_id).update({"regulatory_status": "verified_for_scope"})
        db.commit()

    blocked_artg = client.put(
        "/api/admin/products/physical-review-item",
        headers=headers,
        json={"is_active": True},
    )
    assert blocked_artg.status_code == 400
    assert "ARTG" in blocked_artg.json()["detail"]

    with SessionLocal() as db:
        db.query(SupplierProduct).filter(SupplierProduct.id == source_id).update(
            {"regulatory_identifier": "AUST L 123456"}
        )
        db.commit()

    activated = client.put(
        "/api/admin/products/physical-review-item",
        headers=headers,
        json={"is_active": True},
    )
    assert activated.status_code == 200
    assert activated.json()["is_active"] is True


def test_stripe_price_sync_skips_unreviewed_physical_products(monkeypatch):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    headers = create_admin_headers()
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_test_placeholder")
    monkeypatch.setattr(stripe.Account, "retrieve", lambda: {"id": "acct_test_hm", "livemode": False, "business_profile": {"name": "Health Management"}})

    created = client.post(
        "/api/admin/products",
        headers=headers,
        json={
            "id": "stripe-sync-item",
            "name_i18n": {"en": "Stripe Sync Item"},
            "description_i18n": {"en": "Test item"},
            "price": 12.34,
        },
    )
    assert created.status_code == 201

    fake_price = {"id": "price_test_created", "active": True, "type": "one_time", "currency": "aud", "unit_amount": 1234}
    def unexpected_price_create(**kwargs):
        raise AssertionError("Unreviewed catalogue products must not create Stripe Prices.")

    monkeypatch.setattr(stripe.Price, "list", lambda **kwargs: SimpleNamespace(data=[]))
    monkeypatch.setattr(stripe.Price, "create", unexpected_price_create)

    preview = client.get("/api/admin/products/stripe-prices/preview", headers=headers)
    assert preview.status_code == 200
    assert preview.json()["mode"] == "test"
    assert preview.json()["missing_price_ids"] == 1
    assert preview.json()["products_remain_hidden"] is True

    blocked = client.post("/api/admin/products/stripe-prices/sync", headers=headers, json={})
    assert blocked.status_code == 409
    assert "confirmation is required" in blocked.json()["detail"]

    response = client.post(
        "/api/admin/products/stripe-prices/sync",
        headers=headers,
        json={"confirm_catalogue_prices_are_aud": True},
    )
    assert response.status_code == 200
    assert response.json()["created"] == 0
    assert response.json()["reused"] == 0
    assert len(response.json()["errors"]) == 1
    assert "verified supplier" in response.json()["errors"][0]["reason"]

    with SessionLocal() as db:
        product = db.query(Product).filter(Product.id == "stripe-sync-item").first()
        assert product.stripe_price_id is None
        assert product.is_active is False
    assert client.get("/api/products").json() == []



def test_digital_video_and_pdf_products_can_be_published_without_supplier_records(monkeypatch):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    headers = create_admin_headers()
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_placeholder")
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_test_placeholder")

    for product_id, content_type in [
        ("hkw-handwashing-video", "digital_video"),
        ("hkw-handwashing-workbook", "digital_pdf"),
        ("hkw-complete-pack", "digital_bundle"),
    ]:
        created = client.post(
            "/api/admin/products",
            headers=headers,
            json={
                "id": product_id,
                "name_i18n": {"en": product_id.replace("-", " ").title()},
                "description_i18n": {"en": "Healthy Kids World digital learning resource."},
                "price": 12.00,
                "category": "healthy-kids-world",
                "content_type": content_type,
            },
        )
        assert created.status_code == 201
        blocked = client.put(
            f"/api/admin/products/{product_id}",
            headers=headers,
            json={"is_active": True, "stripe_price_id": f"price_test_{product_id}"},
        )
        assert blocked.status_code == 400
        assert "Upload at least one active" in blocked.json()["detail"]

        asset_types = {
            "digital_video": ["video"],
            "digital_pdf": ["pdf"],
            "digital_bundle": ["video", "pdf"],
        }[content_type]
        with SessionLocal() as db:
            for asset_type in asset_types:
                extension = "mp4" if asset_type == "video" else "pdf"
                db.add(DigitalAsset(
                    product_id=product_id,
                    asset_type=asset_type,
                    title=f"{product_id} {asset_type}",
                    storage_path=f"{product_id}/{asset_type}.{extension}",
                    file_name=f"{asset_type}.{extension}",
                ))
            db.commit()

        activated = client.put(
            f"/api/admin/products/{product_id}",
            headers=headers,
            json={"is_active": True, "stripe_price_id": f"price_test_{product_id}"},
        )
        assert activated.status_code == 200
        assert activated.json()["content_type"] == content_type

    public_products = client.get("/api/products").json()
    assert {product["id"] for product in public_products} == {
        "hkw-handwashing-video",
        "hkw-handwashing-workbook",
        "hkw-complete-pack",
    }
