-- ============================================================================
-- Warsi Traders — Chicken Trading ERP
-- Migration 0003: Admin First-Login Password Change & Auth Security
-- ============================================================================

ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Ensure an authenticated user can always read their own admin record
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'admins'
      AND policyname = 'Admins can view own admin record'
  ) THEN
    CREATE POLICY "Admins can view own admin record" ON public.admins
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END $$;
