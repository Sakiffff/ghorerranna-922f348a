ALTER TABLE public.meal_signups
  ADD COLUMN IF NOT EXISTS contact_address text,
  ADD COLUMN IF NOT EXISTS cancel_requested_at timestamptz;