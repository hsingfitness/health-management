-- Applied to Supabase project health-management on 2026-12-04.
-- Existing FastAPI authentication remains authoritative. Browser roles
-- anon/authenticated have no direct table privileges; FastAPI connects with
-- its private PostgreSQL connection string and performs application checks.

CREATE TABLE IF NOT EXISTS public.suppliers (
    id uuid PRIMARY KEY NOT NULL,
    company_name varchar(200) NOT NULL,
    legal_entity varchar(200),
    website varchar(500),
    segment varchar(80) NOT NULL DEFAULT 'brand_owner',
    country varchar(80) NOT NULL DEFAULT 'Australia',
    state varchar(40),
    location varchar(160),
    public_business_contact varchar(255),
    source_url varchar(500),
    source_checked_at timestamp without time zone,
    product_categories json NOT NULL DEFAULT '[]'::json,
    supplier_type varchar(80),
    fit_score integer NOT NULL DEFAULT 0,
    regulatory_scope varchar(120),
    verification_status varchar(40) NOT NULL DEFAULT 'unverified',
    contact_status varchar(40) NOT NULL DEFAULT 'researching',
    last_contacted_at timestamp without time zone,
    next_follow_up_at timestamp without time zone,
    objection varchar(1000),
    partnership_interest varchar(80),
    notes varchar(4000),
    archived_at timestamp without time zone,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_suppliers_company_name
    ON public.suppliers USING btree (company_name);

CREATE INDEX IF NOT EXISTS ix_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS ix_reports_user_id ON public.reports (user_id);

REVOKE ALL PRIVILEGES ON TABLE
    public.users,
    public.products,
    public.categories,
    public.orders,
    public.reports,
    public.suppliers
FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON TABLES FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
    FROM PUBLIC, anon, authenticated;
