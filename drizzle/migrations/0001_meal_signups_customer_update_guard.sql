CREATE OR REPLACE FUNCTION public.meal_signups_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  NEW.status := OLD.status;
  NEW.assigned_chef_id := OLD.assigned_chef_id;
  NEW.is_live := OLD.is_live;
  NEW.admin_notes := OLD.admin_notes;
  RETURN NEW;
END;
$$;

CREATE TRIGGER meal_signups_guard
BEFORE UPDATE ON public.meal_signups
FOR EACH ROW EXECUTE FUNCTION public.meal_signups_guard_update();