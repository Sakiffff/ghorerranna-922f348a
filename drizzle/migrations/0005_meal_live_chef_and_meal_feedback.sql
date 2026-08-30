-- 1) Live chef name + feedback prompt bookkeeping on meal_signups
ALTER TABLE public.meal_signups
  ADD COLUMN IF NOT EXISTS live_chef_name text,
  ADD COLUMN IF NOT EXISTS breakfast_prompt_date date,
  ADD COLUMN IF NOT EXISTS lunch_prompt_date date,
  ADD COLUMN IF NOT EXISTS dinner_prompt_date date;

-- 2) Daily meal feedback from subscribers
CREATE TABLE IF NOT EXISTS public.meal_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  signup_id uuid REFERENCES public.meal_signups(id) ON DELETE SET NULL,
  meal text NOT NULL CHECK (meal IN ('breakfast','lunch','dinner')),
  service_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Dhaka')::date,
  rating text NOT NULL CHECK (rating IN ('good','bad')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, meal, service_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_feedback TO authenticated;
GRANT ALL ON public.meal_feedback TO service_role;

ALTER TABLE public.meal_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own meal feedback" ON public.meal_feedback;
CREATE POLICY "Users manage own meal feedback"
ON public.meal_feedback
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins read meal feedback" ON public.meal_feedback;
CREATE POLICY "Admins read meal feedback"
ON public.meal_feedback
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS meal_feedback_user_date_idx ON public.meal_feedback (user_id, service_date DESC);
