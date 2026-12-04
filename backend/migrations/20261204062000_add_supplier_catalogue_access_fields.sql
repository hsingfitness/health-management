ALTER TABLE public.suppliers
    ADD COLUMN IF NOT EXISTS supplier_portal_url varchar(500),
    ADD COLUMN IF NOT EXISTS account_required boolean,
    ADD COLUMN IF NOT EXISTS api_available boolean,
    ADD COLUMN IF NOT EXISTS csv_available boolean,
    ADD COLUMN IF NOT EXISTS catalogue_access varchar(40) NOT NULL DEFAULT 'unknown';
