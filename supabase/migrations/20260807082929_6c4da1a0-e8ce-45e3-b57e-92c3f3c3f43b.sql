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
  UPDATE public.discover_orders
    SET status = 'Delivered', delivered_at = COALESCE(delivered_at, now()), updated_at = now()
  WHERE id = _id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.discover_customer_mark_received(uuid) TO authenticated;