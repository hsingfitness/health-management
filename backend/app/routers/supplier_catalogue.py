from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission, require_role
from ..models import Supplier, SupplierProduct, SupplierOffer, User
from ..schemas import SupplierProductCreate, SupplierProductOut, SupplierOfferCreate, SupplierOfferOut

router = APIRouter(prefix="/admin/supplier-catalogue", tags=["admin-supplier-catalogue"])


@router.get("/products", response_model=list[SupplierProductOut])
def list_supplier_products(
    supplier_id: str | None = Query(default=None, max_length=36),
    search: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("manage_suppliers")),
):
    query = db.query(SupplierProduct)
    if supplier_id:
        query = query.filter(SupplierProduct.supplier_id == supplier_id)
    if search:
        query = query.filter(SupplierProduct.name.ilike(f"%{search.strip()}%"))
    return query.order_by(SupplierProduct.created_at.desc()).offset(offset).limit(limit).all()


@router.post("/products", response_model=SupplierProductOut, status_code=status.HTTP_201_CREATED)
def create_supplier_product(
    payload: SupplierProductCreate,
    db: Session = Depends(get_db),
    _user: User = Depends(require_role("super_admin")),
):
    supplier = db.query(Supplier).filter(
        Supplier.id == payload.supplier_id,
        Supplier.archived_at.is_(None),
    ).first()
    if supplier is None:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    if payload.supplier_sku:
        duplicate = db.query(SupplierProduct).filter(
            SupplierProduct.supplier_id == payload.supplier_id,
            SupplierProduct.supplier_sku == payload.supplier_sku,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="This supplier SKU already exists.")
    product = SupplierProduct(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/offers", response_model=list[SupplierOfferOut])
def list_supplier_offers(
    supplier_product_id: str | None = Query(default=None, max_length=36),
    status_filter: str | None = Query(default=None, max_length=40, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("manage_suppliers")),
):
    query = db.query(SupplierOffer)
    if supplier_product_id:
        query = query.filter(SupplierOffer.supplier_product_id == supplier_product_id)
    if status_filter:
        query = query.filter(SupplierOffer.status == status_filter)
    return query.order_by(SupplierOffer.created_at.desc()).offset(offset).limit(limit).all()


@router.post("/offers", response_model=SupplierOfferOut, status_code=status.HTTP_201_CREATED)
def create_supplier_offer(
    payload: SupplierOfferCreate,
    db: Session = Depends(get_db),
    _user: User = Depends(require_role("super_admin")),
):
    product = db.query(SupplierProduct).filter(SupplierProduct.id == payload.supplier_product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Supplier product not found.")
    if payload.valid_from and payload.valid_until and payload.valid_until < payload.valid_from:
        raise HTTPException(status_code=422, detail="Offer validity end must not precede its start.")
    offer = SupplierOffer(**payload.model_dump())
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer
