-- Harden self-update RLS policies so users cannot mutate trust/reward/admin-controlled columns.
-- Existing BEFORE UPDATE triggers already block these changes; this migration adds explicit
-- WITH CHECK clauses to the policies so the database enforces the restriction at the policy
-- layer as well.

-- Chefs
DROP POLICY IF EXISTS "Chefs can update own profile" ON public.chefs;
CREATE POLICY "Chefs can update own profile"
  ON public.chefs FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.chefs old
      WHERE old.id = chefs.id
        AND (
          old.user_id IS DISTINCT FROM chefs.user_id
          OR old.verified IS DISTINCT FROM chefs.verified
          OR old.rating IS DISTINCT FROM chefs.rating
          OR old.rating_count IS DISTINCT FROM chefs.rating_count
          OR old.disabled IS DISTINCT FROM chefs.disabled
          OR old.founding_rank IS DISTINCT FROM chefs.founding_rank
          OR old.founding_unlocked IS DISTINCT FROM chefs.founding_unlocked
          OR old.founding_unlocked_at IS DISTINCT FROM chefs.founding_unlocked_at
          OR old.founding_share_code IS DISTINCT FROM chefs.founding_share_code
          OR old.founding_shared_at IS DISTINCT FROM chefs.founding_shared_at
          OR old.valid_referral_count IS DISTINCT FROM chefs.valid_referral_count
          OR old.reward_status IS DISTINCT FROM chefs.reward_status
          OR old.reward_marked_at IS DISTINCT FROM chefs.reward_marked_at
          OR old.reward_marked_by IS DISTINCT FROM chefs.reward_marked_by
          OR old.referred_by IS DISTINCT FROM chefs.referred_by
          OR old.referral_code IS DISTINCT FROM chefs.referral_code
          OR old.referral_code_used IS DISTINCT FROM chefs.referral_code_used
        )
    )
  );

-- Riders
DROP POLICY IF EXISTS "Riders update own profile" ON public.riders;
CREATE POLICY "Riders update own profile"
  ON public.riders FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.riders old
      WHERE old.id = riders.id
        AND (
          old.user_id IS DISTINCT FROM riders.user_id
          OR old.verified IS DISTINCT FROM riders.verified
          OR old.verified_at IS DISTINCT FROM riders.verified_at
          OR old.tier IS DISTINCT FROM riders.tier
          OR old.deliveries_done IS DISTINCT FROM riders.deliveries_done
          OR old.gear_fund_collected IS DISTINCT FROM riders.gear_fund_collected
          OR old.gear_unlocked IS DISTINCT FROM riders.gear_unlocked
          OR old.rating IS DISTINCT FROM riders.rating
        )
    )
  );
