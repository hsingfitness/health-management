import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB = Path(__file__).with_name("seed_safety_test.sqlite")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
os.environ.setdefault("JWT_SECRET", "test-secret")

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Product
from app.seed import seed_products


def test_seed_catalogue_items_are_not_public_until_approved():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        seed_products(db)
        products = db.query(Product).all()
        assert products
        assert all(product.is_active is False for product in products)
        assert all(product.stripe_price_id is None for product in products)
