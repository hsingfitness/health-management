-- Supplier product catalogue and supplier-specific commercial offers.
-- Browser roles have no direct table access; FastAPI remains the authorization layer.
CREATE TABLE IF NOT EXISTS public.supplier_products (
    id uuid PRIMARY KEY NOT NULL,
    supplier_id uuid NOT NULL REFERENCES public.suppliers(id),
    supplier_sku varchar(120),
    name varchar(240) NOT NULL,
    brand varchar(160),
    category varchar(120),
    description varchar(2000),
    pack_size varchar(160),
    barcode varchar(80),
    product_url varchar(1000),
    image_url varchar(1000),
    ingredients json NOT NULL DEFAULT '[]'::json,
    product_type varchar(40) NOT NULL DEFAULT 'unclassified',
    regulatory_identifier varchar(120),
    regulatory_status varchar(40) NOT NULL DEFAULT 'not_assessed',
    source_updated_at timestamp without time zone,
    is_available boolean NOT NULL DEFAULT true,
    marketplace_product_id varchar(80) REFERENCES public.products(id),
    notes varchar(2000),
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_supplier_products_supplier_id ON public.supplier_products(supplier_id);
CREATE INDEX IF NOT EXISTS ix_supplier_products_supplier_sku ON public.supplier_products(supplier_sku);
CREATE INDEX IF NOT EXISTS ix_supplier_products_category ON public.supplier_products(category);
CREATE INDEX IF NOT EXISTS ix_supplier_products_barcode ON public.supplier_products(barcode);
CREATE TABLE IF NOT EXISTS public.supplier_offers (
    id uuid PRIMARY KEY NOT NULL,
    supplier_product_id uuid NOT NULL REFERENCES public.supplier_products(id),
    currency varchar(3) NOT NULL DEFAULT 'AUD',
    wholesale_price numeric(12,4),
    price_includes_gst boolean,
    minimum_order_quantity numeric(12,3),
    minimum_order_value numeric(12,2),
    order_unit varchar(80),
    delivery_method varchar(500),
    delivery_regions json NOT NULL DEFAULT '[]'::json,
    lead_time_days integer,
    price_breaks json NOT NULL DEFAULT '[]'::json,
    valid_from timestamp without time zone,
    valid_until timestamp without time zone,
    last_confirmed_at timestamp without time zone,
    source varchar(500),
    status varchar(40) NOT NULL DEFAULT 'unconfirmed',
    notes varchar(2000),
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_supplier_offers_supplier_product_id ON public.supplier_offers(supplier_product_id);
CREATE INDEX IF NOT EXISTS ix_supplier_offers_status ON public.supplier_offers(status);
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.supplier_products, public.supplier_offers FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
