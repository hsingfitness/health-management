-- Healthy Kids World private digital asset catalogue.
-- Customer access is granted only by the backend after checking a paid order.
CREATE TABLE IF NOT EXISTS public.digital_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id varchar(80) NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  asset_type varchar(10) NOT NULL CHECK (asset_type IN ('pdf', 'video')),
  title varchar(200) NOT NULL,
  description varchar(1000) NOT NULL DEFAULT '',
  storage_path varchar(700) NOT NULL UNIQUE,
  file_name varchar(255) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_digital_assets_product_active
  ON public.digital_assets(product_id, is_active, sort_order);

ALTER TABLE public.digital_assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.digital_assets FROM PUBLIC, anon, authenticated;

-- A private bucket: public object URLs must never expose paid learning resources.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hkw-private',
  'hkw-private',
  false,
  524288000,
  ARRAY['application/pdf', 'video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Deliberately no anon/authenticated storage.objects policies for this bucket.
-- The backend signs short-lived URLs only after verifying paid-order ownership.


-- Add the dedicated catalogue category used by Healthy Kids World products.
INSERT INTO public.categories (id, name, icon, sort_order)
VALUES ('healthy-kids-world', 'Healthy Kids World', '🧒', 10)
ON CONFLICT (id) DO NOTHING;
