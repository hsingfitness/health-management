from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_role
from ..models import Order, Supplier, SupplierOffer, SupplierProduct, SupplierPurchaseOrder, User
from ..schemas import SupplierPurchaseOrderCreate, SupplierPurchaseOrderOut, SupplierPurchaseOrderStatusUpdate

router = APIRouter(prefix="/admin/purchase-orders", tags=["supplier-purchase-orders"])


def _serialize(po: SupplierPurchaseOrder, supplier: Supplier) -> dict:
    return {
        "id": po.id,
        "order_id": po.order_id,
        "supplier_id": po.supplier_id,
        "supplier_name": supplier.company_name,
        "items": po.items or [],
        "currency": po.currency,
        "amount_total": float(po.amount_total or 0),
        "status": po.status,
        "supplier_reference": po.supplier_reference,
        "submitted_at": po.submitted_at,
        "acknowledged_at": po.acknowledged_at,
        "fulfilled_at": po.fulfilled_at,
        "notes": po.notes,
        "created_at": po.created_at,
        "updated_at": po.updated_at,
    }


@router.get("", response_model=list[SupplierPurchaseOrderOut])
def list_purchase_orders(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_role("super_admin")),
):
    rows = (
        db.query(SupplierPurchaseOrder, Supplier)
        .join(Supplier, Supplier.id == SupplierPurchaseOrder.supplier_id)
        .order_by(SupplierPurchaseOrder.created_at.desc())
        .all()
    )
    return [_serialize(po, supplier) for po, supplier in rows]


@router.post("", response_model=SupplierPurchaseOrderOut, status_code=status.HTTP_201_CREATED)
def create_purchase_order(
    payload: SupplierPurchaseOrderCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_role("super_admin")),
):
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Customer order not found.")
    if order.status != "paid":
        raise HTTPException(status_code=409, detail="Supplier purchase orders can only be created for paid customer orders.")
    supplier = db.query(Supplier).filter(Supplier.id == payload.supplier_id, Supplier.archived_at.is_(None)).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Active supplier not found.")

    existing = db.query(SupplierPurchaseOrder).filter(
        SupplierPurchaseOrder.order_id == order.id,
        SupplierPurchaseOrder.supplier_id == supplier.id,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="A purchase order already exists for this customer order and supplier.")

    product_ids = [line.supplier_product_id for line in payload.lines]
    if len(set(product_ids)) != len(product_ids):
        raise HTTPException(status_code=422, detail="Duplicate supplier products are not allowed; combine their quantities.")
    products = db.query(SupplierProduct).filter(
        SupplierProduct.id.in_(product_ids),
        SupplierProduct.supplier_id == supplier.id,
        SupplierProduct.is_available.is_(True),
    ).all()
    by_id = {product.id: product for product in products}
    if len(by_id) != len(product_ids):
        raise HTTPException(status_code=422, detail="Every line must reference an available product belonging to the selected supplier.")

    customer_quantities = {}
    for order_item in (order.items or []):
        marketplace_id = order_item.get("product_id") or order_item.get("id")
        quantity = order_item.get("quantity", order_item.get("qty", 0))
        if marketplace_id:
            customer_quantities[marketplace_id] = customer_quantities.get(marketplace_id, 0) + float(quantity or 0)

    already_allocated = {}
    prior_pos = db.query(SupplierPurchaseOrder).filter(
        SupplierPurchaseOrder.order_id == order.id
    ).all()
    for prior_po in prior_pos:
        for prior_item in (prior_po.items or []):
            marketplace_id = prior_item.get("marketplace_product_id")
            if marketplace_id and prior_po.status != "cancelled":
                already_allocated[marketplace_id] = already_allocated.get(marketplace_id, 0) + float(prior_item.get("quantity", 0))

    items = []
    total = 0.0
    minimum_order_values = []
    for line in payload.lines:
        product = by_id[line.supplier_product_id]
        marketplace_id = product.marketplace_product_id
        if not marketplace_id or marketplace_id not in customer_quantities:
            raise HTTPException(status_code=409, detail=f"{product.name} is not mapped to a product in this paid customer order.")
        remaining_quantity = customer_quantities[marketplace_id] - already_allocated.get(marketplace_id, 0)
        if line.quantity > remaining_quantity:
            raise HTTPException(status_code=422, detail=f"Requested quantity for {product.name} exceeds the unallocated customer order quantity ({max(remaining_quantity, 0):g}).")
        already_allocated[marketplace_id] = already_allocated.get(marketplace_id, 0) + line.quantity
        offer = (
            db.query(SupplierOffer)
            .filter(
                SupplierOffer.supplier_product_id == product.id,
                SupplierOffer.status == "confirmed",
                SupplierOffer.currency == "AUD",
                SupplierOffer.wholesale_price.is_not(None),
                SupplierOffer.last_confirmed_at.is_not(None),
            )
            .order_by(SupplierOffer.last_confirmed_at.desc().nullslast(), SupplierOffer.updated_at.desc())
            .first()
        )
        if not offer:
            raise HTTPException(status_code=409, detail=f"No confirmed AUD wholesale offer is available for {product.name}.")
        if offer.valid_until and offer.valid_until < datetime.utcnow():
            raise HTTPException(status_code=409, detail=f"The confirmed wholesale offer has expired for {product.name}.")
        if offer.valid_from and offer.valid_from > datetime.utcnow():
            raise HTTPException(status_code=409, detail=f"The wholesale offer is not yet valid for {product.name}.")
        if offer.minimum_order_quantity and line.quantity < float(offer.minimum_order_quantity):
            raise HTTPException(status_code=422, detail=f"Quantity is below the supplier minimum for {product.name}.")
        unit_price = float(offer.wholesale_price)
        line_total = unit_price * line.quantity
        if offer.minimum_order_value:
            minimum_order_values.append(float(offer.minimum_order_value))
        items.append({
            "supplier_product_id": product.id,
            "marketplace_product_id": marketplace_id,
            "supplier_sku": product.supplier_sku,
            "name": product.name,
            "brand": product.brand,
            "pack_size": product.pack_size,
            "quantity": line.quantity,
            "order_unit": offer.order_unit,
            "unit_price": unit_price,
            "line_total": round(line_total, 4),
            "price_includes_gst": offer.price_includes_gst,
            "offer_id": offer.id,
        })
        total += line_total

    required_minimum_order_value = max(minimum_order_values, default=0)
    if total < required_minimum_order_value:
        raise HTTPException(status_code=422, detail=f"Purchase order total is below the supplier minimum order value ({required_minimum_order_value:.2f} AUD).")

    po = SupplierPurchaseOrder(
        order_id=order.id,
        supplier_id=supplier.id,
        items=items,
        currency="AUD",
        amount_total=round(total, 4),
        status="draft",
        notes=payload.notes,
    )
    db.add(po)
    db.commit()
    db.refresh(po)
    return _serialize(po, supplier)


@router.patch("/{purchase_order_id}/status", response_model=SupplierPurchaseOrderOut)
def update_purchase_order_status(
    purchase_order_id: str,
    payload: SupplierPurchaseOrderStatusUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_role("super_admin")),
):
    po = db.query(SupplierPurchaseOrder).filter(SupplierPurchaseOrder.id == purchase_order_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Supplier purchase order not found.")
    allowed = {
        "draft": {"submitted", "cancelled"},
        "submitted": {"acknowledged", "cancelled"},
        "acknowledged": {"fulfilled", "cancelled"},
        "fulfilled": set(),
        "cancelled": set(),
    }
    if payload.status != po.status and payload.status not in allowed.get(po.status, set()):
        raise HTTPException(status_code=409, detail=f"Invalid purchase-order transition: {po.status} to {payload.status}.")
    if payload.status != po.status:
        if payload.status == "submitted":
            supplier = db.query(Supplier).filter(
                Supplier.id == po.supplier_id,
                Supplier.archived_at.is_(None),
            ).first()
            if not supplier or supplier.verification_status != "verified":
                raise HTTPException(status_code=409, detail="An active, verified supplier is required before submitting a purchase order.")

            now = datetime.utcnow()
            recalculated_total = 0.0
            minimum_order_values = []
            for item in (po.items or []):
                offer = db.query(SupplierOffer).filter(SupplierOffer.id == item.get("offer_id")).first()
                product = db.query(SupplierProduct).filter(
                    SupplierProduct.id == item.get("supplier_product_id"),
                    SupplierProduct.supplier_id == po.supplier_id,
                    SupplierProduct.is_available.is_(True),
                ).first()
                if not product or product.marketplace_product_id != item.get("marketplace_product_id"):
                    raise HTTPException(status_code=409, detail="A purchase-order product is no longer available or its marketplace mapping has changed.")
                if (
                    not offer
                    or offer.supplier_product_id != product.id
                    or offer.status != "confirmed"
                    or offer.currency != "AUD"
                    or offer.wholesale_price is None
                    or offer.last_confirmed_at is None
                ):
                    raise HTTPException(status_code=409, detail="Every purchase-order line must still have a recently confirmed AUD wholesale offer.")
                if (offer.valid_from and offer.valid_from > now) or (offer.valid_until and offer.valid_until < now):
                    raise HTTPException(status_code=409, detail="A supplier offer is outside its validity period; refresh the purchase order before submitting.")
                if offer.minimum_order_quantity and float(item.get("quantity", 0)) < float(offer.minimum_order_quantity):
                    raise HTTPException(status_code=409, detail="A supplier minimum order quantity has changed; refresh the purchase order before submitting.")
                if float(offer.wholesale_price) != float(item.get("unit_price", -1)):
                    raise HTTPException(status_code=409, detail="A supplier wholesale price has changed; refresh the purchase order before submitting.")
                if offer.order_unit != item.get("order_unit") or offer.price_includes_gst != item.get("price_includes_gst"):
                    raise HTTPException(status_code=409, detail="Supplier order-unit or GST terms have changed; refresh the purchase order before submitting.")
                quantity = float(item.get("quantity", 0))
                recalculated_total += float(offer.wholesale_price) * quantity
                if offer.minimum_order_value:
                    minimum_order_values.append(float(offer.minimum_order_value))

            required_minimum = max(minimum_order_values, default=0)
            if recalculated_total < required_minimum:
                raise HTTPException(status_code=409, detail="The supplier minimum order value has changed; refresh the purchase order before submitting.")
            if round(recalculated_total, 4) != round(float(po.amount_total), 4):
                raise HTTPException(status_code=409, detail="The purchase-order total no longer matches current supplier terms; refresh it before submitting.")
        now = datetime.utcnow()
        po.status = payload.status
        if payload.status == "submitted":
            po.submitted_at = now
        elif payload.status == "acknowledged":
            po.acknowledged_at = now
        elif payload.status == "fulfilled":
            po.fulfilled_at = now
    if "supplier_reference" in payload.model_fields_set:
        po.supplier_reference = payload.supplier_reference
    if "notes" in payload.model_fields_set:
        po.notes = payload.notes
    db.commit()
    db.refresh(po)
    supplier = db.query(Supplier).filter(Supplier.id == po.supplier_id).first()
    return _serialize(po, supplier)
