-- 1) Strict column whitelist for customer-side updates on catering_requests
CREATE OR REPLACE FUNCTION public.restrict_customer_catering_request_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN RETURN NEW; END IF;
  IF OLD.assigned_chef_id IS NOT NULL AND public.owns_chef(OLD.assigned_chef_id, auth.uid()) THEN RETURN NEW; END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.customer_id THEN
    -- Whitelist: only status (to 'cancelled'), contact_phone, notes and updated_at may change.
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status <> 'cancelled'::catering_request_status THEN
      RAISE EXCEPTION 'Customers can only cancel their catering request';
    END IF;

    NEW.id                := OLD.id;
    NEW.customer_id       := OLD.customer_id;
    NEW.event_type        := OLD.event_type;
    NEW.guests_bucket     := OLD.guests_bucket;
    NEW.event_date        := OLD.event_date;
    NEW.location          := OLD.location;
    NEW.cuisine           := OLD.cuisine;
    NEW.budget_per_person := OLD.budget_per_person;
    NEW.assigned_chef_id  := OLD.assigned_chef_id;
    NEW.admin_notes       := OLD.admin_notes;
    NEW.created_at        := OLD.created_at;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

-- 2) Strict column whitelist for customer-side updates on meal_plan_requests
CREATE OR REPLACE FUNCTION public.restrict_customer_meal_plan_request_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN RETURN NEW; END IF;
  IF OLD.assigned_chef_id IS NOT NULL AND public.owns_chef(OLD.assigned_chef_id, auth.uid()) THEN RETURN NEW; END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.customer_id THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status <> 'cancelled'::meal_plan_request_status THEN
      RAISE EXCEPTION 'Customers can only cancel their meal plan request';
    END IF;

    NEW.id               := OLD.id;
    NEW.customer_id      := OLD.customer_id;
    NEW.people           := OLD.people;
    NEW.meal_type        := OLD.meal_type;
    NEW.days_per_week    := OLD.days_per_week;
    NEW.start_date       := OLD.start_date;
    NEW.delivery_address := OLD.delivery_address;
    NEW.cuisine          := OLD.cuisine;
    NEW.monthly_budget   := OLD.monthly_budget;
    NEW.assigned_chef_id := OLD.assigned_chef_id;
    NEW.admin_notes      := OLD.admin_notes;
    NEW.created_at       := OLD.created_at;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

-- 3) Pin search_path on the email queue helpers (pgmq is referenced schema-qualified)
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pgmq;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pgmq;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pgmq;