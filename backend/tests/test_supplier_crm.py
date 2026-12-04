import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("supplier_crm_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Supplier, User
from app.security import create_access_token, hash_password

client = TestClient(app)


def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def auth_headers(user_id):
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def create_user(role="super_admin", permissions=None):
    with SessionLocal() as db:
        user = User(
            name="CRM Test User",
            email=f"{role}-{len(db.query(User).all())}@example.com",
            password_hash=hash_password("password123"),
            role=role,
            permissions=permissions or {},
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return str(user.id)


def test_supplier_crud_filter_and_archive_permissions():
    reset_db()
    admin_id = create_user()
    operator_id = create_user("operator", {"manage_suppliers": True})
    no_permission_id = create_user("operator", {"manage_reports": True})

    assert client.get("/api/admin/suppliers").status_code == 401
    assert client.get("/api/admin/suppliers", headers=auth_headers(no_permission_id)).status_code == 403

    headers = auth_headers(admin_id)
    create_response = client.post(
        "/api/admin/suppliers",
        headers=headers,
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
    supplier = create_response.json()
    supplier_id = supplier["id"]
    assert supplier["company_name"] == "Example Nutraceuticals"
    assert supplier["verification_status"] == "unverified"

    operator_headers = auth_headers(operator_id)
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

    # Archiving is intentionally restricted to super admins.
    assert client.post(
        f"/api/admin/suppliers/{supplier_id}/archive",
        headers=operator_headers,
    ).status_code == 403

    archive_response = client.post(
        f"/api/admin/suppliers/{supplier_id}/archive",
        headers=headers,
    )
    assert archive_response.status_code == 200
    assert archive_response.json()["archived_at"] is not None

    assert client.get(
        f"/api/admin/suppliers/{supplier_id}",
        headers=headers,
    ).status_code == 404
    assert client.get("/api/admin/suppliers", headers=headers).json() == []
    archived_response = client.get(
        "/api/admin/suppliers?include_archived=true",
        headers=headers,
    )
    assert archived_response.status_code == 200
    assert len(archived_response.json()) == 1

    with SessionLocal() as db:
        assert db.query(Supplier).count() == 1
