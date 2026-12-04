-- Index supplier foreign-key columns used by joins and parent-row updates/deletes.
-- This improves referential checks and avoids scanning the child tables as the catalogue grows.
CREATE INDEX IF NOT EXISTS ix_supplier_products_marketplace_product_id
    ON public.supplier_products (marketplace_product_id);

CREATE INDEX IF NOT EXISTS ix_supplier_purchase_orders_supplier_id
    ON public.supplier_purchase_orders (supplier_id);
