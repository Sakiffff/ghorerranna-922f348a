-- Strengthen the update guard: also protect cancelled_at and allow a secure bypass for the mark-received RPC.
CREATE OR REPLACE FUNCTION public.discover_orders_guard_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Privileged bypass for security-definer RPCs (e.g. customer mark-received).
  IF current_setting('app.allow_discover_update', true) = 'on' THEN RETURN NEW; END IF;
  IF current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role' THEN RETURN NEW; END IF;
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN RETURN NEW; END IF;

  -- Customers may only move their own request to Cancelled; nothing else changes.
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'Cancelled' THEN
    RAISE EXCEPTION 'Customers can only cancel a discover request';
  END IF;
  IF NEW.food_total IS DISTINCT FROM OLD.food_total
     OR NEW.delivery_charge IS DISTINCT FROM OLD.delivery_charge
     OR NEW.unit_price IS DISTINCT FROM OLD.unit_price
     OR NEW.eta_text IS DISTINCT FROM OLD.eta_text
     OR NEW.admin_note IS DISTINCT FROM OLD.admin_note
     OR NEW.chef_id IS DISTINCT FROM OLD.chef_id
     OR NEW.dish_id IS DISTINCT FROM OLD.dish_id
     OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
     OR NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at
     OR NEW.delivered_at IS DISTINCT FROM OLD.delivered_at
     OR NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Only admins can change pricing or fulfilment fields on a discover request';
  END IF;
  RETURN NEW;
END;
$$;

-- Ensure the guard triggers exist (they were defined in an earlier migration but missing in the live database).
DROP TRIGGER IF EXISTS discover_orders_guard_insert ON public.discover_orders;
CREATE TRIGGER discover_orders_guard_insert
  BEFORE INSERT ON public.discover_orders
  FOR EACH ROW EXECUTE FUNCTION public.discover_orders_guard_insert();

DROP TRIGGER IF EXISTS discover_orders_guard_update ON public.discover_orders;
CREATE TRIGGER discover_orders_guard_update
  BEFORE UPDATE ON public.discover_orders
  FOR EACH ROW EXECUTE FUNCTION public.discover_orders_guard_update();

DROP TRIGGER IF EXISTS discover_orders_touch ON public.discover_orders;
CREATE TRIGGER discover_orders_touch
  BEFORE UPDATE ON public.discover_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Update the mark-received RPC to use the secure bypass flag.
CREATE OR REPLACE FUNCTION public.discover_customer_mark_received(_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _owner uuid; _status text;
BEGIN
  SELECT customer_id, status::text INTO _owner, _status FROM public.discover_orders WHERE id = _id;
  IF _owner IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF _owner <> auth.uid() THEN RAISE EXCEPTION 'Not your request'; END IF;
  IF _status IN ('Requested','Cancelled') THEN RAISE EXCEPTION 'Request is not out for delivery yet'; END IF;
  PERFORM set_config('app.allow_discover_update', 'on', true);
  UPDATE public.discover_orders
    SET status = 'Delivered', delivered_at = COALESCE(delivered_at, now()), updated_at = now()
  WHERE id = _id;
  PERFORM set_config('app.allow_discover_update', 'off', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.discover_customer_mark_received(uuid) TO authenticated;