CREATE TABLE public.discover_reviews (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES public.discover_orders(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL,
  chef_id uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id)
);

GRANT SELECT, INSERT ON public.discover_reviews TO authenticated;
GRANT SELECT ON public.discover_reviews TO anon;
GRANT ALL ON public.discover_reviews TO service_role;

ALTER TABLE public.discover_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read discover reviews"
ON public.discover_reviews FOR SELECT
USING (true);

CREATE POLICY "Customers can review their delivered discover requests"
ON public.discover_reviews FOR INSERT TO authenticated
WITH CHECK (
  customer_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.discover_orders o
    WHERE o.id = order_id
      AND o.customer_id = auth.uid()
      AND o.chef_id = discover_reviews.chef_id
      AND o.status = 'Delivered'
  )
);

CREATE POLICY "Admins manage discover reviews"
ON public.discover_reviews FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.refresh_chef_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare _avg numeric; _cnt integer;
begin
  select coalesce(avg(rating)::numeric(3,2), 0), count(*)
    into _avg, _cnt
  from (
    select rating from public.reviews where chef_id = new.chef_id
    union all
    select rating from public.discover_reviews where chef_id = new.chef_id
  ) all_reviews;

  PERFORM set_config('app.allow_protected_update', 'on', true);
  update public.chefs set rating = _avg, rating_count = _cnt where id = new.chef_id;
  PERFORM set_config('app.allow_protected_update', 'off', true);
  return new;
end;
$function$;

CREATE TRIGGER discover_reviews_refresh_rating
AFTER INSERT ON public.discover_reviews
FOR EACH ROW EXECUTE FUNCTION public.refresh_chef_rating();

CREATE OR REPLACE FUNCTION public.get_reviews_for_chef(_chef_id uuid)
RETURNS TABLE(id uuid, chef_id uuid, rating integer, comment text, created_at timestamp with time zone, display_name text, avatar_url text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT r.id, r.chef_id, r.rating, r.comment, r.created_at, p.display_name, p.avatar_url
  FROM public.reviews r
  LEFT JOIN public.profiles p ON p.id = r.customer_id
  WHERE r.chef_id = _chef_id
  UNION ALL
  SELECT d.id, d.chef_id, d.rating, d.comment, d.created_at, p.display_name, p.avatar_url
  FROM public.discover_reviews d
  LEFT JOIN public.profiles p ON p.id = d.customer_id
  WHERE d.chef_id = _chef_id
  ORDER BY created_at DESC
$function$;