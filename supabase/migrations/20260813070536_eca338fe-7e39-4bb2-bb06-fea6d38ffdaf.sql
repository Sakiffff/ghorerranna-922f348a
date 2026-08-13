-- 1) Remove redundant public-role INSERT policy on private rider-docs bucket.
-- An identical policy restricted to `authenticated` ("Rider docs: owner uploads") already exists.
DROP POLICY IF EXISTS "Riders upload own docs" ON storage.objects;

-- 2) Harden public.chefs policies: restrict to authenticated role only.
-- Public storefront reads must go through the public.chefs_public view (no bkash_number / user_id).
DROP POLICY IF EXISTS "Chefs viewable by owner or admin" ON public.chefs;
CREATE POLICY "Chefs viewable by owner or admin"
ON public.chefs FOR SELECT TO authenticated
USING ((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Chefs can update own profile" ON public.chefs;
CREATE POLICY "Chefs can update own profile"
ON public.chefs FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Chefs can delete own profile" ON public.chefs;
CREATE POLICY "Chefs can delete own profile"
ON public.chefs FOR DELETE TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update any chef" ON public.chefs;
CREATE POLICY "Admins can update any chef"
ON public.chefs FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can delete any chef" ON public.chefs;
CREATE POLICY "Admins can delete any chef"
ON public.chefs FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Users can create own chef profile" ON public.chefs;
CREATE POLICY "Users can create own chef profile"
ON public.chefs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

REVOKE SELECT ON public.chefs FROM anon;