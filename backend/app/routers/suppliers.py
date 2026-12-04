import csv
import io
import re
import unicodedata
from datetime import datetime
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_permission, require_role
from ..models import Supplier, User
from ..schemas import SupplierCreate, SupplierOut, SupplierUpdate, SupplierCSVImportRequest

router = APIRouter(prefix="/admin/suppliers", tags=["admin-suppliers"])

MAX_CSV_ROWS = 200
ALLOWED_STATES = {"NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"}
SEGMENT_MAP = {
    "contract manufacturer": "manufacturer",
    "manufacturer": "manufacturer",
    "manufacturer / brand group": "brand_owner",
    "brand owner": "brand_owner",
    "brand owner / manufacturer": "brand_owner",
    "brand portfolio": "brand_owner",
    "practitioner brand owner": "brand_owner",
    "importer": "importer_distributor",
    "distributor": "importer_distributor",
    "importer / distributor": "importer_distributor",
    "wholesaler": "wholesaler",
    "retailer": "retailer",
    "service provider": "service_provider",
}


def _normalise_company(value: str) -> str:
    value = unicodedata.normalize("NFKD", value or "").casefold()
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return " ".join(value.split())


def _optional_bool(value: str | None):
    raw = (value or "").strip().casefold()
    if raw in {"yes", "true", "1", "available"}:
        return True
    if raw in {"no", "false", "0", "unavailable"}:
        return False
    return None


def _safe_http_url(value: str | None) -> str | None:
    value = (value or "").strip()
    if not value:
        return None
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return None
    return value[:500]


def _find_supplier_duplicate(db: Session, company_name: str, website: str | None = None, exclude_id: str | None = None):
    candidates = db.query(Supplier).filter(Supplier.archived_at.is_(None))
    if exclude_id:
        candidates = candidates.filter(Supplier.id != exclude_id)
    name_key = _normalise_company(company_name)
    domain = None
    safe_website = _safe_http_url(website)
    if safe_website:
        domain = urlparse(safe_website).netloc.lower().removeprefix("www.")
    for candidate in candidates.all():
        if name_key and _normalise_company(candidate.company_name) == name_key:
            return candidate
        candidate_url = _safe_http_url(candidate.website)
        if domain and candidate_url:
            candidate_domain = urlparse(candidate_url).netloc.lower().removeprefix("www.")
            if domain == candidate_domain:
                return candidate
    return None


def _map_supplier_csv(csv_text: str, db: Session) -> dict:
    if len(csv_text.encode("utf-8")) > 1_000_000:
        raise HTTPException(status_code=413, detail="CSV file must be 1 MB or smaller.")
    try:
        reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
        headers = [str(h or "").strip().lower() for h in (reader.fieldnames or [])]
        if not headers or "company_name" not in headers:
            raise HTTPException(
                status_code=422,
                detail="CSV must contain a company_name column.",
            )
        if len(headers) != len(set(headers)):
            raise HTTPException(status_code=422, detail="CSV contains duplicate column names.")
        raw_rows = list(reader)
    except csv.Error as exc:
        raise HTTPException(status_code=422, detail=f"CSV parsing failed: {exc}") from exc

    if len(raw_rows) > MAX_CSV_ROWS:
        raise HTTPException(status_code=422, detail=f"CSV is limited to {MAX_CSV_ROWS} data rows.")

    existing = db.query(Supplier).filter(Supplier.archived_at.is_(None)).all()
    existing_by_name = {_normalise_company(s.company_name): s for s in existing}
    existing_domains = {}
    for supplier in existing:
        url = _safe_http_url(supplier.website)
        if url:
            existing_domains[urlparse(url).netloc.lower().removeprefix("www.")] = supplier

    preview_rows = []
    seen_in_file = set()
    seen_domains_in_file = {}
    for row_number, raw in enumerate(raw_rows, start=2):
        row = {str(k or "").strip().lower(): (v or "").strip() for k, v in raw.items() if k is not None}
        company = row.get("company_name", "").strip()
        errors = []
        warnings = []
        if not company:
            errors.append("Company name is required.")
        if len(company) > 200:
            errors.append("Company name exceeds 200 characters.")

        name_key = _normalise_company(company)
        website = _safe_http_url(row.get("website"))
        source_url = _safe_http_url(row.get("source_url"))
        # Do not treat a search-results URL as a supplier's official website.
        if source_url and "google.com/search" not in source_url.lower() and not website:
            website = source_url
        domain = urlparse(website).netloc.lower().removeprefix("www.") if website else None

        duplicate = None
        if name_key and name_key in existing_by_name:
            duplicate = existing_by_name[name_key].company_name
        elif domain and domain in existing_domains:
            duplicate = existing_domains[domain].company_name
        elif name_key and name_key in seen_in_file:
            duplicate = "Another row in this CSV"
        elif domain and domain in seen_domains_in_file:
            duplicate = seen_domains_in_file[domain]
        if name_key:
            seen_in_file.add(name_key)
        if domain and not duplicate:
            seen_domains_in_file[domain] = company

        raw_segment = row.get("segment", "").strip().casefold()
        segment = SEGMENT_MAP.get(raw_segment, "brand_owner")
        if raw_segment and raw_segment not in SEGMENT_MAP:
            warnings.append("Unrecognised segment; defaulted to brand_owner.")

        state_raw = row.get("state", "").strip().upper()
        state = state_raw if state_raw in ALLOWED_STATES else None
        if state_raw and state is None and state_raw != "AUSTRALIA":
            warnings.append("State value was not recognised; left blank.")

        contact_route = row.get("public_business_contact") or row.get("public_contact_route") or ""
        if contact_route and ("@" in contact_route or _safe_http_url(contact_route)):
            public_contact = contact_route[:255]
        else:
            public_contact = None
            if contact_route:
                warnings.append("Contact route retained in notes; it is not a verified email or contact URL.")

        notes_parts = []
        if row.get("fit_reason"):
            notes_parts.append("Fit rationale: " + row["fit_reason"])
        if row.get("verification_status"):
            notes_parts.append("Source verification note (not a verified status): " + row["verification_status"])
        if contact_route and not public_contact:
            notes_parts.append("Public contact route: " + contact_route)
        if row.get("notes"):
            notes_parts.append(row["notes"])
        notes = "\\n".join(notes_parts)[:4000] or None

        payload = {
            "company_name": company,
            "website": website,
            "segment": segment,
            "country": row.get("country") or "Australia",
            "state": state,
            "location": row.get("location") or None,
            "public_business_contact": public_contact,
            "supplier_portal_url": _safe_http_url(row.get("supplier_portal_url")),
            "account_required": _optional_bool(row.get("account_required")),
            "api_available": _optional_bool(row.get("api_available")),
            "csv_available": _optional_bool(row.get("csv_available")),
            "catalogue_access": row.get("catalogue_access") if row.get("catalogue_access") in {"unknown", "public", "account_required", "provided_on_request", "not_available"} else "unknown",
            "source_url": source_url,
            "product_categories": [x.strip() for x in (row.get("product_categories") or "").split(";") if x.strip()],
            "fit_score": 0,
            # Import never grants a verified/rejected state.
            "verification_status": "unverified",
            "contact_status": "researching",
            "notes": notes,
        }
        preview_rows.append({
            "row_number": row_number,
            "company_name": company,
            "duplicate_of": duplicate,
            "errors": errors,
            "warnings": warnings,
            "will_import": not errors and not duplicate,
            "payload": payload,
        })

    return {
        "total_rows": len(preview_rows),
        "ready_count": sum(1 for row in preview_rows if row["will_import"]),
        "duplicate_count": sum(1 for row in preview_rows if row["duplicate_of"]),
        "error_count": sum(1 for row in preview_rows if row["errors"]),
        "rows": preview_rows,
    }


@router.post("/import/preview")
def preview_supplier_csv(
    payload: SupplierCSVImportRequest,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_suppliers")),
):
    return _map_supplier_csv(payload.csv_text, db)


@router.post("/import")
def import_supplier_csv(
    payload: SupplierCSVImportRequest,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("super_admin")),
):
    preview = _map_supplier_csv(payload.csv_text, db)
    created = []
    skipped = []
    for row in preview["rows"]:
        if row["errors"] or row["duplicate_of"]:
            skipped.append({
                "row_number": row["row_number"],
                "company_name": row["company_name"],
                "reason": row["errors"] or ["Duplicate of " + row["duplicate_of"]],
            })
            continue
        supplier = Supplier(**row["payload"])
        db.add(supplier)
        created.append(row["company_name"])
    db.commit()
    return {
        "imported_count": len(created),
        "skipped_count": len(skipped),
        "imported_companies": created,
        "skipped_rows": skipped,
    }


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
    duplicate = _find_supplier_duplicate(db, payload.company_name, payload.website)
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A supplier with a matching name or website already exists: {duplicate.company_name}.",
        )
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
