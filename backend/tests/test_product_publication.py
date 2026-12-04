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

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.security import create_access_token, hash_password

client = TestClient(app)


def test_new_product_is_hidden_until_admin_explicitly_activates_it():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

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
        headers = {"Authorization": f"Bearer {create_access_token(admin.id)}"}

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
