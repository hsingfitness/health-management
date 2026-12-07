import re
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, require_permission
from ..models import DigitalAsset, Order, Product, User
from ..rate_limit import rate_limit_dependency
from ..schemas import DigitalAssetCreate, DigitalAssetUploadUrlRequest

router = APIRouter(prefix="/digital", tags=["digital learning"])

STORAGE_BUCKET = "hkw-private"
SIGNED_URL_SECONDS = {"pdf": 300, "video": 1800}
SAFE_FILENAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._ -]{0,180}$")


def _purchased_product_ids(db: Session, user_id: str) -> set[str]:
    orders = (
        db.query(Order)
        .filter(Order.user_id == str(user_id), Order.status == "paid")
        .all()
    )
    product_ids: set[str] = set()
    for order in orders:
        for item in order.items or []:
            product_id = (item or {}).get("product_id") or (item or {}).get("id")
            if isinstance(product_id, str) and product_id:
                product_ids.add(product_id)
    return product_ids


def _storage_credentials() -> tuple[str, str]:
    base_url = settings.SUPABASE_URL.rstrip("/")
    secret = settings.SUPABASE_SECRET_KEY
    if not base_url or not secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Private learning storage is not configured on the backend.",
        )
    return base_url, secret


def _create_signed_url(storage_path: str, expires_in: int) -> str:
    base_url, secret = _storage_credentials()
    encoded_path = "/".join(quote(part, safe="") for part in storage_path.split("/"))
    endpoint = f"{base_url}/storage/v1/object/sign/{STORAGE_BUCKET}/{encoded_path}"
    headers = {
        "apikey": secret,
        "Authorization": f"Bearer {secret}",
        "Content-Type": "application/json",
    }
    try:
        with httpx.Client(timeout=12.0) as client:
            response = client.post(endpoint, headers=headers, json={"expiresIn": expires_in})
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The private learning file could not be prepared. Please try again later.",
        )

    signed_path = payload.get("signedURL") or payload.get("signedUrl")
    if not isinstance(signed_path, str) or not signed_path:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The private storage service returned an invalid access link.",
        )
    if signed_path.startswith("https://"):
        return signed_path
    if signed_path.startswith("/storage/v1/"):
        return base_url + signed_path
    if signed_path.startswith("/"):
        return base_url + "/storage/v1" + signed_path
    return base_url + "/storage/v1/" + signed_path.lstrip("/")


@router.get("/library")
def my_learning_library(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List only digital learning resources attached to the user's paid orders."""
    purchased_ids = _purchased_product_ids(db, str(current_user.id))
    if not purchased_ids:
        return {"items": []}

    products = (
        db.query(Product)
        .filter(
            Product.id.in_(purchased_ids),
            Product.content_type.in_(["digital_video", "digital_pdf", "digital_bundle"]),
        )
        .all()
    )
    result = []
    for product in products:
        assets = (
            db.query(DigitalAsset)
            .filter(
                DigitalAsset.product_id == product.id,
                DigitalAsset.is_active.is_(True),
            )
            .order_by(DigitalAsset.sort_order.asc(), DigitalAsset.created_at.asc())
            .all()
        )
        result.append({
            "product_id": product.id,
            "name": product.name,
            "description": product.description,
            "assets": [
                {
                    "id": str(asset.id),
                    "title": asset.title,
                    "description": asset.description,
                    "asset_type": asset.asset_type,
                    "file_name": asset.file_name,
                }
                for asset in assets
            ],
        })
    return {"items": result}


@router.post("/assets/{asset_id}/access")
def get_learning_asset_access(
    asset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _rate_limit: None = Depends(rate_limit_dependency("digital-asset-access", 60, 3600)),
):
    asset = (
        db.query(DigitalAsset)
        .filter(DigitalAsset.id == asset_id, DigitalAsset.is_active.is_(True))
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning resource not found.")

    purchased_ids = _purchased_product_ids(db, str(current_user.id))
    if asset.product_id not in purchased_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Purchase this learning resource to unlock it.",
        )

    product = db.query(Product).filter(Product.id == asset.product_id).first()
    if not product or product.content_type not in {"digital_video", "digital_pdf", "digital_bundle"}:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning resource not found.")

    expires_in = SIGNED_URL_SECONDS[asset.asset_type]
    signed_url = _create_signed_url(asset.storage_path, expires_in)
    return {
        "asset_id": str(asset.id),
        "title": asset.title,
        "asset_type": asset.asset_type,
        "file_name": asset.file_name,
        "signed_url": signed_url,
        "expires_at": (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat(),
        "expires_in": expires_in,
    }


def _create_signed_upload_url(storage_path: str) -> str:
    base_url, secret = _storage_credentials()
    encoded_path = "/".join(quote(part, safe="") for part in storage_path.split("/"))
    endpoint = f"{base_url}/storage/v1/object/upload/sign/{STORAGE_BUCKET}/{encoded_path}"
    headers = {
        "apikey": secret,
        "Authorization": f"Bearer {secret}",
        "Content-Type": "application/json",
        "x-upsert": "false",
    }
    try:
        with httpx.Client(timeout=12.0) as client:
            response = client.post(endpoint, headers=headers, json={})
            response.raise_for_status()
            payload = response.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="A secure upload link could not be prepared. Please try again later.",
        )

    signed_path = payload.get("signedURL") or payload.get("signedUrl") or payload.get("url")
    if not isinstance(signed_path, str) or not signed_path:
        raise HTTPException(status_code=503, detail="The private storage service returned an invalid upload link.")
    if signed_path.startswith("https://"):
        return signed_path
    if signed_path.startswith("/storage/v1/"):
        return base_url + signed_path
    if signed_path.startswith("/"):
        return base_url + "/storage/v1" + signed_path
    return base_url + "/storage/v1/" + signed_path.lstrip("/")


@router.post("/admin/upload-url")
def create_learning_upload_url(
    payload: DigitalAssetUploadUrlRequest,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
    _rate_limit: None = Depends(rate_limit_dependency("digital-upload-url", 20, 3600)),
):
    """Issue a two-hour, one-file upload URL to an authorised catalogue manager."""
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product or product.content_type not in {"digital_video", "digital_pdf", "digital_bundle"}:
        raise HTTPException(status_code=400, detail="Choose an existing video, PDF or bundle product first.")
    if not SAFE_FILENAME.fullmatch(payload.file_name):
        raise HTTPException(status_code=422, detail="Use a simple file name without path separators.")

    extension = payload.file_name.rsplit(".", 1)[-1].lower() if "." in payload.file_name else ""
    allowed = {"pdf": {"pdf"}, "video": {"mp4", "webm", "mov"}}
    if extension not in allowed[payload.asset_type]:
        raise HTTPException(status_code=422, detail="The file extension does not match the selected resource type.")
    if product.content_type == "digital_pdf" and payload.asset_type != "pdf":
        raise HTTPException(status_code=400, detail="This product accepts PDF resources only.")
    if product.content_type == "digital_video" and payload.asset_type != "video":
        raise HTTPException(status_code=400, detail="This product accepts video resources only.")

    storage_path = f"{product.id}/{uuid.uuid4().hex}-{payload.file_name}"
    return {
        "upload_url": _create_signed_upload_url(storage_path),
        "storage_path": storage_path,
        "expires_in": 7200,
        "method": "PUT",
    }


@router.post("/admin/assets", status_code=status.HTTP_201_CREATED)
def register_learning_asset(
    payload: DigitalAssetCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    """Register metadata after an administrator uploads the file to the private bucket."""
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product or product.content_type not in {"digital_video", "digital_pdf", "digital_bundle"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Choose an existing video, PDF or bundle product first.")

    expected_prefix = payload.product_id + "/"
    if (
        not payload.storage_path.startswith(expected_prefix)
        or payload.storage_path.startswith("/")
        or "\\" in payload.storage_path
        or any(part in {"", ".", ".."} for part in payload.storage_path.split("/"))
    ):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Storage path must be inside the product's folder.")

    if not SAFE_FILENAME.fullmatch(payload.file_name):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Use a simple file name without path separators.")

    extension = payload.file_name.rsplit(".", 1)[-1].lower() if "." in payload.file_name else ""
    allowed = {"pdf": {"pdf"}, "video": {"mp4", "webm", "mov"}}
    if extension not in allowed[payload.asset_type]:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="The file extension does not match the selected resource type.")

    if product.content_type == "digital_pdf" and payload.asset_type != "pdf":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This product accepts PDF resources only.")
    if product.content_type == "digital_video" and payload.asset_type != "video":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This product accepts video resources only.")

    asset = DigitalAsset(**payload.model_dump())
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {
        "id": str(asset.id),
        "product_id": asset.product_id,
        "title": asset.title,
        "asset_type": asset.asset_type,
        "storage_path": asset.storage_path,
        "file_name": asset.file_name,
        "is_active": asset.is_active,
    }


@router.delete("/admin/assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_learning_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_permission("manage_products")),
):
    asset = db.query(DigitalAsset).filter(DigitalAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning resource not found.")
    asset.is_active = False
    db.commit()
