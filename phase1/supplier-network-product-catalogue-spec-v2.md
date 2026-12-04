# Supplier Network & Product Catalogue Specification v2

## Architecture

Health Management uses three distinct data layers:

1. Supplier — the business relationship, identity, public contacts, supply role, regulatory evidence status, account access and integration capability.
2. Supplier Product — the supplier's source catalogue record, SKU, barcode, brand, pack size, ingredients, product classification and regulatory identifier.
3. Supplier Offer — the commercial terms that supplier quotes for that catalogue item: wholesale price, currency, GST treatment, MOQ, minimum order value, volume breaks, delivery, lead time and validity.

A supplier may have many products. A supplier product may have multiple dated offers. A supplier product may optionally map to one Health Management marketplace product, but it is not automatically published.

## Data ownership

### suppliers
- id: generated UUID Supplier ID
- company_name, legal_entity, website, segment, country, state, location
- public_business_contact, supplier_portal_url, account_required
- product_categories, supplier_type
- api_available, csv_available, catalogue_access
- verification_status, regulatory_scope, source_url, source_checked_at
- contact_status, partnership_interest, last_contacted_at, next_follow_up_at
- fit_score, objection, notes, archived_at

### supplier_products
- id, supplier_id, supplier_sku, barcode
- name, brand, category, description, pack_size
- product_url, image_url, ingredients
- product_type, regulatory_identifier, regulatory_status
- source_updated_at, is_available, marketplace_product_id, notes

### supplier_offers
- id, supplier_product_id
- wholesale_price, currency, price_includes_gst
- minimum_order_quantity, minimum_order_value, order_unit
- price_breaks, delivery_method, delivery_regions, lead_time_days
- valid_from, valid_until, last_confirmed_at, source, status, notes

## Workflow

1. Add supplier as unverified / researching.
2. Record the official source, date checked, public contact and supplier role.
3. Request account access, full catalogue, current wholesale price list, MOQ and freight terms.
4. Import catalogue CSV using preview; invalid and duplicate SKU rows are rejected.
5. Create draft offers from supplied wholesale terms. CSV-imported offers default to unconfirmed.
6. Independently review product classification, regulatory identifiers, quality evidence and claims.
7. Confirm offer terms with the supplier and record confirmation date and validity period.
8. Map a supplier product to a marketplace product only after human review.
9. Marketplace publication and Stripe setup remain a separate approval workflow.

## API routes

- GET /api/admin/supplier-catalogue/products
- POST /api/admin/supplier-catalogue/products
- GET /api/admin/supplier-catalogue/offers
- POST /api/admin/supplier-catalogue/offers
- POST /api/admin/supplier-catalogue/import/preview
- POST /api/admin/supplier-catalogue/import

Supplier product and offer creation/import requires super_admin. Catalogue reading and CSV preview use the manage_suppliers permission.

## CSV import

Product catalogue CSV requires product_name. Supported optional fields include supplier SKU, barcode, brand, category, description, pack size, product URL, product type, ingredients, regulatory identifier, wholesale price, currency, GST treatment, MOQ, order unit, minimum order value, delivery method and lead time.

CSV imports are limited to 1 MB and 200 rows. Preview is mandatory before import. Imported prices and fulfilment terms are marked unconfirmed and do not publish the product.

## Security and regulatory controls

- supplier_products and supplier_offers have RLS enabled and direct anon / authenticated table access revoked.
- FastAPI authentication and role checks govern all catalogue endpoints.
- Supplier-supplied statements and product documents are evidence inputs, not automatic verification.
- Never expose wholesale prices or confidential supplier terms on the public storefront.
- Do not activate marketplace listings until product classification, applicable Australian regulatory evidence, claims, traceability, returns/recalls and fulfilment responsibilities have been reviewed.
- Store confidential price lists and compliance documents only in access-controlled storage, not the public GitHub repository.

## Known supplier onboarding status (4 December 2026)

- Unique Health Products — record created; unverified; researching; retailer account required; public wholesale pricing not verified; API/CSV feed availability unknown.
- Wholesale Health Food — record created; unverified; researching; wholesale account required for wholesale pricing; public site shows a catalogue; API/CSV feed availability unknown.

No supplier wholesale prices or MOQ values have been invented. Obtain current account-specific commercial terms directly from each supplier.