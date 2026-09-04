ALTER TABLE public.meal_signups
  ADD COLUMN IF NOT EXISTS source_referrer text,
  ADD COLUMN IF NOT EXISTS source_utm text,
  ADD COLUMN IF NOT EXISTS source_platform text,
  ADD COLUMN IF NOT EXISTS source_user_agent text;