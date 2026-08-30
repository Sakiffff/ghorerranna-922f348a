CREATE TABLE public.meal_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_name text,
  contact_phone text,
  adults integer NOT NULL DEFAULT 1,
  big_kids integer NOT NULL DEFAULT 0,
  little_kids integer NOT NULL DEFAULT 0,
  plates_per_day integer NOT NULL DEFAULT 1,
  duration_days integer NOT NULL DEFAULT 30,
  diet text NOT NULL DEFAULT 'regular',
  avoid text[] NOT NULL DEFAULT '{}',
  avoid_other text,
  breakfast_time time,
  lunch_time time,
  dinner_time time,
  price_total integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new',
  assigned_chef_id uuid REFERENCES public.chefs(id) ON DELETE SET NULL,
  is_live boolean NOT NULL DEFAULT false,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.meal_signups TO authenticated;
GRANT ALL ON public.meal_signups TO service_role;

ALTER TABLE public.meal_signups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own signups"
ON public.meal_signups FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users create own signups"
ON public.meal_signups FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own signups"
ON public.meal_signups FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins update signups"
ON public.meal_signups FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER meal_signups_touch
BEFORE UPDATE ON public.meal_signups
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX meal_signups_user_idx ON public.meal_signups(user_id);
CREATE INDEX meal_signups_created_idx ON public.meal_signups(created_at DESC);