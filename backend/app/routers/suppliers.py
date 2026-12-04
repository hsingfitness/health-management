from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission, require_role
from ..models import Supplier, User
from ..schemas import SupplierCreate, SupplierOut, SupplierUpdate

router = APIRouter(prefix="/admin/suppliers", tags=["admin-suppliers"])


@router.get("", response_model=list[SupplierOut])
def list_suppliers(
    contact_status: str | None = Query(default=None, max_length=40),
    verification_status: str | None = Query(default=None, max_length=40),
    segment: str | None = Query(default=None, max_length=80),
    search: str | None = Query(default=None, max_length=120),
    include_archived: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_suppliers")),
):
    query = db.query(Supplier)
    if not include_archived:
        query = query.filter(Supplier.archived_at.is_(None))
    if contact_status:
        query = query.filter(Supplier.contact_status == contact_status)
    if verification_status:
        query = query.filter(Supplier.verification_status == verification_status)
    if segment:
        query = query.filter(Supplier.segment == segment)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(Supplier.company_name.ilike(term))
    return query.order_by(Supplier.created_at.desc()).offset(offset).limit(limit).all()


@router.post("", response_model=SupplierOut, status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_suppliers")),
):
    supplier = Supplier(**payload.model_dump())
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


@router.get("/{supplier_id}", response_model=SupplierOut)
def get_supplier(
    supplier_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_suppliers")),
):
    supplier = db.query(Supplier).filter(
        Supplier.id == supplier_id,
        Supplier.archived_at.is_(None),
    ).first()
    if supplier is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")
    return supplier


@router.patch("/{supplier_id}", response_model=SupplierOut)
def update_supplier(
    supplier_id: str,
    payload: SupplierUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_suppliers")),
):
    supplier = db.query(Supplier).filter(
        Supplier.id == supplier_id,
        Supplier.archived_at.is_(None),
    ).first()
    if supplier is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")

    changes = payload.model_dump(exclude_unset=True)
    # Verification is a governance decision, not an ordinary CRM edit.
    # Only a super admin may mark a supplier as verified or rejected.
    if changes.get("verification_status") in {"verified", "rejected"} and _current_user.role != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super admin can make a final supplier verification decision.",
        )
    for field, value in changes.items():
        setattr(supplier, field, value)
    supplier.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(supplier)
    return supplier


@router.post("/{supplier_id}/archive", response_model=SupplierOut)
def archive_supplier(
    supplier_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("super_admin")),
):
    supplier = db.query(Supplier).filter(
        Supplier.id == supplier_id,
        Supplier.archived_at.is_(None),
    ).first()
    if supplier is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")

    supplier.archived_at = datetime.utcnow()
    supplier.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(supplier)
    return supplier
