import csv
import io
from datetime import datetime
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission, require_role
from ..models import Product, Supplier, SupplierProduct, SupplierOffer, User
from ..schemas import SupplierProductCreate, SupplierProductMappingUpdate, SupplierProductOut, SupplierOfferCreate, SupplierOfferOut, SupplierCatalogueCSVImportRequest

router = APIRouter(prefix="/admin/supplier-catalogue", tags=["admin-supplier-catalogue"])


MAX_CATALOGUE_CSV_ROWS = 200

def _valid_product_url(value: str) -> bool:
    if not value or any(ch.isspace() or ord(ch) < 32 for ch in value):
        return False
    try:
        parsed = urlsplit(value)
        return (
            parsed.scheme.lower() in {"http", "https"}
            and bool(parsed.hostname)
            and parsed.username is None
            and parsed.password is None
        )
    except ValueError:
        return False




def _catalogue_csv_preview(payload: SupplierCatalogueCSVImportRequest, db: Session):
    if len(payload.csv_text.encode("utf-8")) > 1_000_000:
        raise HTTPException(status_code=413, detail="CSV file must be 1 MB or smaller.")
    supplier = db.query(Supplier).filter(
        Supplier.id == payload.supplier_id,
        Supplier.archived_at.is_(None),
    ).first()
    if supplier is None:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    try:
        reader = csv.DictReader(io.StringIO(payload.csv_text.lstrip("\ufeff")))
        headers = [str(h or "").strip().lower() for h in (reader.fieldnames or [])]
        if not headers or "product_name" not in headers:
            raise HTTPException(status_code=422, detail="CSV must contain a product_name column.")
        if len(headers) != len(set(headers)):
            raise HTTPException(status_code=422, detail="CSV contains duplicate column names.")
        raw_rows = list(reader)
    except csv.Error as exc:
        raise HTTPException(status_code=422, detail="CSV parsing failed.") from exc
    if len(raw_rows) > MAX_CATALOGUE_CSV_ROWS:
        raise HTTPException(status_code=422, detail=f"CSV is limited to {MAX_CATALOGUE_CSV_ROWS} data rows.")

    existing_skus = {
        (p.supplier_sku or "").casefold()
        for p in db.query(SupplierProduct).filter(SupplierProduct.supplier_id == payload.supplier_id).all()
        if p.supplier_sku
    }
    seen_skus = set()
    rows = []
    for number, raw in enumerate(raw_rows, start=2):
        row = {str(k or "").strip().lower(): (v or "").strip() for k, v in raw.items() if k is not None}
        name = row.get("product_name", "").strip()
        sku = row.get("supplier_sku") or None
        errors = []
        warnings = []
        if not name:
            errors.append("Product name is required.")
        if len(name) > 240:
            errors.append("Product name exceeds 240 characters.")
        if sku and len(sku) > 120:
            errors.append("Supplier SKU exceeds 120 characters.")
        if sku and (sku.casefold() in existing_skus or sku.casefold() in seen_skus):
            errors.append("Duplicate supplier SKU.")
        if sku:
            seen_skus.add(sku.casefold())

        field_limits = {
            "brand": 160,
            "category": 120,
            "description": 2000,
            "pack_size": 160,
            "barcode": 80,
            "regulatory_identifier": 120,
        }
        for field, max_length in field_limits.items():
            if len(row.get(field, "")) > max_length:
                errors.append(f"{field.replace('_', ' ').capitalize()} exceeds {max_length} characters.")
        product_url = row.get("product_url") or None
        if product_url and (len(product_url) > 1000 or not _valid_product_url(product_url)):
            errors.append("Product URL must be a valid HTTP or HTTPS URL without embedded credentials.")

        price = None
        if row.get("wholesale_price"):
            try:
                price = Decimal(row["wholesale_price"])
                if price < 0 or price > Decimal("99999999"):
                    raise InvalidOperation()
            except (InvalidOperation, ValueError):
                errors.append("Wholesale price must be a non-negative number.")
                price = None
        moq = None
        if row.get("minimum_order_quantity"):
            try:
                moq = Decimal(row["minimum_order_quantity"])
                if moq < 0:
                    raise InvalidOperation()
            except (InvalidOperation, ValueError):
                errors.append("Minimum order quantity must be a non-negative number.")
                moq = None

        min_value = None
        if row.get("minimum_order_value"):
            try:
                min_value = Decimal(row["minimum_order_value"])
                if min_value < 0:
                    raise InvalidOperation()
            except (InvalidOperation, ValueError):
                errors.append("Minimum order value must be a non-negative number.")
                min_value = None
        currency = (row.get("currency") or "AUD").upper()
        if len(currency) != 3 or not currency.isalpha():
            errors.append("Currency must be a three-letter code.")
        lead_time_days = None
        if row.get("lead_time_days"):
            try:
                lead_time_days = int(row["lead_time_days"])
                if lead_time_days < 0 or lead_time_days > 365:
                    raise ValueError()
            except ValueError:
                errors.append("Lead time must be a whole number from 0 to 365.")
                lead_time_days = None
        gst_value = (row.get("price_includes_gst") or "").strip().casefold()
        if gst_value in {"yes", "true", "1"}:
            price_includes_gst = True
        elif gst_value in {"no", "false", "0"}:
            price_includes_gst = False
        else:
            price_includes_gst = None

        if len(row.get("order_unit", "")) > 80:
            errors.append("Order unit exceeds 80 characters.")
        if len(row.get("delivery_method", "")) > 500:
            errors.append("Delivery method exceeds 500 characters.")

        product_type = row.get("product_type") or "unclassified"
        if product_type not in {"food", "complementary_medicine", "cosmetic", "medical_device", "other", "unclassified"}:
            warnings.append("Unknown product type; defaulted to unclassified.")
            product_type = "unclassified"
        rows.append({
            "row_number": number,
            "product_name": name,
            "supplier_sku": sku,
            "errors": errors,
            "warnings": warnings,
            "will_import": not errors,
            "has_offer": price is not None or moq is not None or min_value is not None or bool(row.get("delivery_method")) or lead_time_days is not None,
            "payload": {
                "supplier_id": payload.supplier_id,
                "supplier_sku": sku,
                "name": name,
                "brand": row.get("brand") or None,
                "category": row.get("category") or None,
                "description": row.get("description") or None,
                "pack_size": row.get("pack_size") or None,
                "barcode": row.get("barcode") or None,
                "product_url": product_url,
                "ingredients": [item.strip() for item in (row.get("ingredients") or "").split(";") if item.strip()],
                "product_type": product_type,
                "regulatory_identifier": row.get("regulatory_identifier") or None,
                "regulatory_status": "not_assessed",
                "notes": "Imported from supplier catalogue CSV; regulatory claims not independently verified.",
            },
            "offer": {
                "wholesale_price": price,
                "minimum_order_quantity": moq,
                "order_unit": row.get("order_unit") or None,
                "minimum_order_value": min_value,
                "delivery_method": row.get("delivery_method") or None,
                "currency": currency,
                "price_includes_gst": price_includes_gst,
                "lead_time_days": lead_time_days,
                "status": "unconfirmed",
                "source": "Supplier catalogue CSV import",
                "notes": "Imported terms require supplier confirmation.",
            },
        })
    return {
        "supplier_id": payload.supplier_id,
        "supplier_name": supplier.company_name,
        "total_rows": len(rows),
        "ready_count": sum(1 for row in rows if row["will_import"]),
        "error_count": sum(1 for row in rows if row["errors"]),
        "offer_count": sum(1 for row in rows if row["will_import"] and row["has_offer"]),
        "rows": rows,
    }


@router.post("/import/preview")
def preview_supplier_catalogue_csv(
    payload: SupplierCatalogueCSVImportRequest,
    db: Session = Depends(get_db),
    _user: User = Depends(require_permission("manage_suppliers")),
):
    return _catalogue_csv_preview(payload, db)


@router.post("/import")
def import_supplier_catalogue_csv(
    payload: SupplierCatalogueCSVImportRequest,
    db: Session = Depends(get_db),
    _user: User = Depends(require_role("super_admin")),
):
    preview = _catalogue_csv_preview(payload, db)
    imported_products = 0
    imported_offers = 0
    for row in preview["rows"]:
        if not row["will_import"]:
            continue
        product = SupplierProduct(**row["payload"])
        db.add(product)
        db.flush()
        imported_products += 1
        if row["has_offer"]:
            offer_data = dict(row["offer"])
            offer = SupplierOffer(supplier_product_id=product.id, **offer_data)
            db.add(offer)
            imported_offers += 1
    db.commit()
    return {
        "supplier_name": preview["supplier_name"],
        "imported_products": imported_products,
        "imported_offers": imported_offers,
        "skipped_rows": preview["error_count"],
    }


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
    for candidate_url in (payload.product_url, payload.image_url):
        if candidate_url and not _valid_product_url(candidate_url):
            raise HTTPException(status_code=422, detail="Product and image URLs must be absolute HTTP or HTTPS URLs without embedded credentials.")
    if payload.supplier_sku:
        duplicate = db.query(SupplierProduct).filter(
            SupplierProduct.supplier_id == payload.supplier_id,
            func.lower(func.trim(SupplierProduct.supplier_sku)) == payload.supplier_sku.strip().lower(),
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


@router.patch("/products/{supplier_product_id}/mapping", response_model=SupplierProductOut)
def update_supplier_product_mapping(
    supplier_product_id: str,
    payload: SupplierProductMappingUpdate,
    db: Session = Depends(get_db),
    _user: User = Depends(require_role("super_admin")),
):
    product = db.query(SupplierProduct).filter(SupplierProduct.id == supplier_product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Supplier catalogue product not found.")
    if "marketplace_product_id" in payload.model_fields_set:
        if payload.marketplace_product_id:
            marketplace_product = db.query(Product).filter(Product.id == payload.marketplace_product_id).first()
            if marketplace_product is None:
                raise HTTPException(status_code=404, detail="Marketplace product not found.")
        product.marketplace_product_id = payload.marketplace_product_id
    if "regulatory_identifier" in payload.model_fields_set:
        product.regulatory_identifier = payload.regulatory_identifier
    if "regulatory_status" in payload.model_fields_set and payload.regulatory_status is not None:
        product.regulatory_status = payload.regulatory_status
    db.commit()
    db.refresh(product)
    return product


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
    if offer.status == "confirmed":
        # The confirmation timestamp is server-generated, never client-supplied.
        offer.last_confirmed_at = datetime.utcnow()
    else:
        offer.last_confirmed_at = None
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer
