-- Enforce server-side order pricing integrity.
-- order_items prices are already pinned to dishes.price by an existing trigger,
-- so validating orders.total against the items makes the total authoritative.
-- Runs as a DEFERRED constraint trigger so it fires at COMMIT, after the
-- order -> order_groups -> order_items rows have all been inserted.
CREATE OR REPLACE FUNCTION public.orders_validate_pricing_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_items_total integer;
  v_group_count integer;
  v_bad_group integer;
  v_needs_paid_delivery boolean;
BEGIN
  -- Service role and admins are trusted (admin tools, back-office fixes).
  IF current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO v_group_count
    FROM public.order_groups g
   WHERE g.order_id = NEW.id;

  -- No groups yet (order created by a flow that attaches items later): nothing
  -- to compare against, the other insert guards still apply.
  IF COALESCE(v_group_count, 0) = 0 THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(sum(i.price * i.qty), 0) INTO v_items_total
    FROM public.order_groups g
    JOIN public.order_items i ON i.group_id = g.id
   WHERE g.order_id = NEW.id;

  IF COALESCE(NEW.total, 0) <> v_items_total THEN
    RAISE EXCEPTION 'Order total (%) does not match the price of the ordered items (%)',
      COALESCE(NEW.total, 0), v_items_total;
  END IF;

  -- Each chef group subtotal must match its own items.
  SELECT count(*) INTO v_bad_group
    FROM public.order_groups g
   WHERE g.order_id = NEW.id
     AND g.subtotal <> (
       SELECT COALESCE(sum(i.price * i.qty), 0)
         FROM public.order_items i
        WHERE i.group_id = g.id
     );
  IF COALESCE(v_bad_group, 0) > 0 THEN
    RAISE EXCEPTION 'Chef group subtotal does not match the ordered items';
  END IF;

  -- Delivery fee cannot be zeroed out when a paid third-party delivery applies.
  -- Chef self-delivery may legitimately be free (own_free_delivery_above).
  SELECT EXISTS (
    SELECT 1
      FROM public.order_groups g
      JOIN public.chefs c ON c.id = g.chef_id
     WHERE g.order_id = NEW.id
       AND COALESCE(c.delivery_mode, 'pathao') <> 'own'
  ) INTO v_needs_paid_delivery;

  IF v_needs_paid_delivery
     AND NEW.address_lat IS NOT NULL
     AND NEW.address_lng IS NOT NULL
     AND COALESCE(NEW.delivery_fee, 0) <= 0 THEN
    RAISE EXCEPTION 'Delivery fee is required for this order';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS orders_validate_pricing_integrity ON public.orders;
CREATE CONSTRAINT TRIGGER orders_validate_pricing_integrity
  AFTER INSERT OR UPDATE OF total, delivery_fee, discount, platform_fee ON public.orders
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.orders_validate_pricing_integrity();