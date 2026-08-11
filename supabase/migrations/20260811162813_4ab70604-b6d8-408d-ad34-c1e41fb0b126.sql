DROP POLICY IF EXISTS "Anyone can read discover reviews" ON public.discover_reviews;

REVOKE SELECT ON public.discover_reviews FROM anon;

CREATE POLICY "Customers read own discover reviews"
ON public.discover_reviews FOR SELECT TO authenticated
USING (customer_id = auth.uid());

CREATE POLICY "Chefs read reviews on their kitchen"
ON public.discover_reviews FOR SELECT TO authenticated
USING (public.owns_chef(chef_id, auth.uid()));