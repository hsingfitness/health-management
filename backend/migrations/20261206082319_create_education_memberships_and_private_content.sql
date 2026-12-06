-- Recurring Education entitlement is separate from one-off assessment plans.
CREATE TABLE IF NOT EXISTS public.education_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  stripe_customer_id varchar(255) UNIQUE,
  stripe_subscription_id varchar(255) UNIQUE,
  status varchar(40) NOT NULL DEFAULT 'inactive',
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  risk_flag boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_education_memberships_status ON public.education_memberships(status);
ALTER TABLE public.education_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.education_memberships FROM PUBLIC, anon, authenticated;

-- Full course HTML is held outside the public GitHub Pages repository.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon, authenticated;
CREATE TABLE IF NOT EXISTS private.education_content (
  slug varchar(80) PRIMARY KEY,
  title varchar(200) NOT NULL,
  content_html text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.education_content ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.education_content FROM PUBLIC, anon, authenticated;
