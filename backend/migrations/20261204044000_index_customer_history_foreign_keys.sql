-- Applied to Supabase project health-management on 2026-12-04.
-- Supports common per-customer order and report history lookups.
CREATE INDEX IF NOT EXISTS ix_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS ix_reports_user_id ON public.reports (user_id);
