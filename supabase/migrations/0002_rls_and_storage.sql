-- ============================================================================
-- Warsi Traders — Chicken Trading ERP
-- Migration 0002: Row Level Security (RLS) & Private Storage Buckets
-- ============================================================================

-- Helper function: checks if current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.admins
    WHERE user_id = auth.uid()
      AND is_active = TRUE
      AND deleted_at IS NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function: checks if current authenticated user is an owner
CREATE OR REPLACE FUNCTION public.is_owner_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.admins
    WHERE user_id = auth.uid()
      AND role = 'owner'
      AND is_active = TRUE
      AND deleted_at IS NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Enable RLS on all 20 tables
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies: Active admins can access ERP data; only owners can manage admins/settings
CREATE POLICY "Admins can view active admins" ON public.admins
  FOR SELECT USING (public.is_active_admin());
CREATE POLICY "Owners can manage admins" ON public.admins
  FOR ALL USING (public.is_owner_admin()) WITH CHECK (public.is_owner_admin());

CREATE POLICY "Admins can view profiles" ON public.profiles
  FOR SELECT USING (public.is_active_admin());
CREATE POLICY "Admins can update own profile" ON public.profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.admins a WHERE a.id = admin_id AND a.user_id = auth.uid())
  );

CREATE POLICY "Admins can view business settings" ON public.business_settings
  FOR SELECT USING (public.is_active_admin());
CREATE POLICY "Owners can update business settings" ON public.business_settings
  FOR ALL USING (public.is_owner_admin()) WITH CHECK (public.is_owner_admin());

-- Core ERP operational tables: full CRUD for active admins
CREATE POLICY "Active admins access customers" ON public.customers
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access suppliers" ON public.suppliers
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access daily_rates" ON public.daily_rates
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access purchases" ON public.purchases
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access purchase_items" ON public.purchase_items
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access purchase_returns" ON public.purchase_returns
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access sales" ON public.sales
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access sale_items" ON public.sale_items
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access sale_returns" ON public.sale_returns
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access payments" ON public.payments
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access payment_allocations" ON public.payment_allocations
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access payment_proofs" ON public.payment_proofs
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access inventory_batches" ON public.inventory_batches
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access stock_movements" ON public.stock_movements
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access expense_categories" ON public.expense_categories
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
CREATE POLICY "Active admins access expenses" ON public.expenses
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- Audit logs: insert & select only for active admins (immutable)
CREATE POLICY "Active admins read audit_logs" ON public.audit_logs
  FOR SELECT USING (public.is_active_admin());
CREATE POLICY "Active admins insert audit_logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_active_admin());

-- Private Storage Buckets for payment proofs, supplier invoices, and expense receipts
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('payment-proofs', 'payment-proofs', FALSE),
  ('purchase-invoices', 'purchase-invoices', FALSE),
  ('expense-receipts', 'expense-receipts', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins can manage private erp files" ON storage.objects
  FOR ALL
  USING (
    bucket_id IN ('payment-proofs', 'purchase-invoices', 'expense-receipts')
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id IN ('payment-proofs', 'purchase-invoices', 'expense-receipts')
    AND public.is_active_admin()
  );
