-- Prevent duplicate supplier SKUs regardless of letter case or surrounding whitespace.
-- Blank and NULL SKUs remain allowed for products that do not have a supplier code.
CREATE UNIQUE INDEX IF NOT EXISTS uq_supplier_products_supplier_sku_normalized
    ON public.supplier_products (supplier_id, lower(trim(supplier_sku)))
    WHERE supplier_sku IS NOT NULL AND trim(supplier_sku) <> '';
