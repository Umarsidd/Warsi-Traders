-- ============================================================================
-- Warsi Traders — Chicken Trading ERP
-- Migration 0001: Core Normalized PostgreSQL Schema (20 Required Tables)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared updated_at trigger function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. admins (maps to Supabase auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE public.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TRIGGER trg_admins_updated_at
  BEFORE UPDATE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. profiles
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL UNIQUE REFERENCES public.admins(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. business_settings (Table #20 in spec)
-- ----------------------------------------------------------------------------
CREATE TABLE public.business_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL DEFAULT 'Warsi Traders',
  tagline TEXT DEFAULT 'Poultry Purchase • Sales • Stock • Accounts',
  phone TEXT,
  email TEXT,
  address TEXT,
  gstin TEXT,
  logo_url TEXT,
  receipt_footer TEXT DEFAULT 'Thank you for your business with Warsi Traders.',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  allow_negative_stock_override BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_business_settings_updated_at
  BEFORE UPDATE ON public.business_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. customers (Table #3)
-- ----------------------------------------------------------------------------
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT,
  default_selling_pct NUMERIC(6,2) NOT NULL DEFAULT 0.00 CHECK (default_selling_pct >= 0),
  opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_customers_name ON public.customers(name);
CREATE INDEX idx_customers_mobile ON public.customers(mobile);
CREATE INDEX idx_customers_status ON public.customers(status);

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. suppliers (Table #4)
-- ----------------------------------------------------------------------------
CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_code TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  contact_person TEXT,
  mobile TEXT NOT NULL,
  address TEXT,
  gstin TEXT,
  opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_suppliers_company ON public.suppliers(company_name);
CREATE INDEX idx_suppliers_status ON public.suppliers(status);

CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. daily_rates (Table #5)
-- ----------------------------------------------------------------------------
CREATE TABLE public.daily_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_date DATE NOT NULL UNIQUE,
  purchase_rate_per_kg NUMERIC(14,2) NOT NULL CHECK (purchase_rate_per_kg > 0),
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_daily_rates_date ON public.daily_rates(rate_date DESC);

CREATE TRIGGER trg_daily_rates_updated_at
  BEFORE UPDATE ON public.daily_rates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. purchases (Table #6)
-- ----------------------------------------------------------------------------
CREATE TABLE public.purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_number TEXT NOT NULL UNIQUE,
  purchase_date DATE NOT NULL,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
  invoice_number TEXT,
  total_quantity_kg NUMERIC(12,3) NOT NULL CHECK (total_quantity_kg > 0),
  rate_per_kg NUMERIC(14,2) NOT NULL CHECK (rate_per_kg > 0),
  purchase_amount NUMERIC(14,2) NOT NULL CHECK (purchase_amount >= 0),
  transport_charges NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (transport_charges >= 0),
  loading_charges NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (loading_charges >= 0),
  other_charges NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (other_charges >= 0),
  grand_total NUMERIC(14,2) NOT NULL CHECK (grand_total >= 0),
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
  due_amount NUMERIC(14,2) GENERATED ALWAYS AS (grand_total - paid_amount) STORED,
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('paid', 'partial', 'unpaid')),
  invoice_file_path TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_purchases_date ON public.purchases(purchase_date DESC);
CREATE INDEX idx_purchases_supplier ON public.purchases(supplier_id);

CREATE TRIGGER trg_purchases_updated_at
  BEFORE UPDATE ON public.purchases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. purchase_items (Table #7)
-- ----------------------------------------------------------------------------
CREATE TABLE public.purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
  description TEXT NOT NULL DEFAULT 'Live Broiler Chicken',
  quantity_kg NUMERIC(12,3) NOT NULL CHECK (quantity_kg > 0),
  rate_per_kg NUMERIC(14,2) NOT NULL CHECK (rate_per_kg > 0),
  line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_purchase_items_purchase ON public.purchase_items(purchase_id);

-- ----------------------------------------------------------------------------
-- 9. purchase_returns (Table #8)
-- ----------------------------------------------------------------------------
CREATE TABLE public.purchase_returns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  return_number TEXT NOT NULL UNIQUE,
  return_date DATE NOT NULL,
  purchase_id UUID NOT NULL REFERENCES public.purchases(id),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
  quantity_kg NUMERIC(12,3) NOT NULL CHECK (quantity_kg > 0),
  rate_per_kg NUMERIC(14,2) NOT NULL CHECK (rate_per_kg > 0),
  return_amount NUMERIC(14,2) NOT NULL CHECK (return_amount >= 0),
  reason TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_purchase_returns_supplier ON public.purchase_returns(supplier_id);

CREATE TRIGGER trg_purchase_returns_updated_at
  BEFORE UPDATE ON public.purchase_returns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. sales (Table #9)
-- ----------------------------------------------------------------------------
CREATE TABLE public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL UNIQUE,
  sale_date DATE NOT NULL,
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  quantity_kg NUMERIC(12,3) NOT NULL CHECK (quantity_kg > 0),
  purchase_cost_per_kg NUMERIC(14,2) NOT NULL CHECK (purchase_cost_per_kg > 0),
  purchase_amount NUMERIC(14,2) NOT NULL CHECK (purchase_amount >= 0),
  selling_percentage NUMERIC(6,2) NOT NULL CHECK (selling_percentage >= 0),
  selling_rate_per_kg NUMERIC(14,2) NOT NULL CHECK (selling_rate_per_kg > 0),
  total_sale_amount NUMERIC(14,2) NOT NULL CHECK (total_sale_amount >= 0),
  fifo_cogs_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (fifo_cogs_amount >= 0),
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
  due_amount NUMERIC(14,2) GENERATED ALWAYS AS (total_sale_amount - paid_amount) STORED,
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('paid', 'partial', 'unpaid')),
  negative_stock_override BOOLEAN NOT NULL DEFAULT FALSE,
  override_reason TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_sales_date ON public.sales(sale_date DESC);
CREATE INDEX idx_sales_customer ON public.sales(customer_id);

CREATE TRIGGER trg_sales_updated_at
  BEFORE UPDATE ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. inventory_batches (Table #15)
-- ----------------------------------------------------------------------------
CREATE TABLE public.inventory_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  purchase_id UUID REFERENCES public.purchases(id),
  received_date DATE NOT NULL,
  initial_quantity_kg NUMERIC(12,3) NOT NULL CHECK (initial_quantity_kg >= 0),
  remaining_quantity_kg NUMERIC(12,3) NOT NULL CHECK (remaining_quantity_kg >= 0),
  base_rate_per_kg NUMERIC(14,2) NOT NULL CHECK (base_rate_per_kg >= 0),
  landed_cost_per_kg NUMERIC(14,4) NOT NULL CHECK (landed_cost_per_kg >= 0),
  is_exhausted BOOLEAN GENERATED ALWAYS AS (remaining_quantity_kg <= 0) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inventory_batches_fifo ON public.inventory_batches(received_date ASC, created_at ASC)
  WHERE remaining_quantity_kg > 0;

CREATE TRIGGER trg_inventory_batches_updated_at
  BEFORE UPDATE ON public.inventory_batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. sale_items (Table #10)
-- ----------------------------------------------------------------------------
CREATE TABLE public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  inventory_batch_id UUID REFERENCES public.inventory_batches(id),
  quantity_kg NUMERIC(12,3) NOT NULL CHECK (quantity_kg > 0),
  fifo_unit_cost NUMERIC(14,4) NOT NULL CHECK (fifo_unit_cost >= 0),
  fifo_total_cost NUMERIC(14,2) NOT NULL CHECK (fifo_total_cost >= 0),
  selling_rate_per_kg NUMERIC(14,2) NOT NULL CHECK (selling_rate_per_kg > 0),
  line_total NUMERIC(14,2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sale_items_sale ON public.sale_items(sale_id);

-- ----------------------------------------------------------------------------
-- 13. sale_returns (Table #11)
-- ----------------------------------------------------------------------------
CREATE TABLE public.sale_returns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  return_number TEXT NOT NULL UNIQUE,
  return_date DATE NOT NULL,
  sale_id UUID NOT NULL REFERENCES public.sales(id),
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  quantity_kg NUMERIC(12,3) NOT NULL CHECK (quantity_kg > 0),
  selling_rate_per_kg NUMERIC(14,2) NOT NULL CHECK (selling_rate_per_kg > 0),
  return_amount NUMERIC(14,2) NOT NULL CHECK (return_amount >= 0),
  restock_cost_per_kg NUMERIC(14,4) NOT NULL DEFAULT 0.0000,
  reason TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sale_returns_customer ON public.sale_returns(customer_id);

CREATE TRIGGER trg_sale_returns_updated_at
  BEFORE UPDATE ON public.sale_returns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. payments (Table #12)
-- ----------------------------------------------------------------------------
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_number TEXT NOT NULL UNIQUE,
  party_type TEXT NOT NULL CHECK (party_type IN ('customer', 'supplier')),
  customer_id UUID REFERENCES public.customers(id),
  supplier_id UUID REFERENCES public.suppliers(id),
  payment_date DATE NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer', 'other')),
  reference_number TEXT,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('pending_verification', 'verified', 'rejected')),
  is_reversed BOOLEAN NOT NULL DEFAULT FALSE,
  reversed_at TIMESTAMPTZ,
  reversal_reason TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_payment_party CHECK (
    (party_type = 'customer' AND customer_id IS NOT NULL AND supplier_id IS NULL) OR
    (party_type = 'supplier' AND supplier_id IS NOT NULL AND customer_id IS NULL)
  )
);

CREATE INDEX idx_payments_date ON public.payments(payment_date DESC);
CREATE INDEX idx_payments_customer ON public.payments(customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX idx_payments_supplier ON public.payments(supplier_id) WHERE supplier_id IS NOT NULL;
CREATE UNIQUE INDEX idx_payments_unique_ref
  ON public.payments(party_type, payment_mode, reference_number)
  WHERE reference_number IS NOT NULL AND reference_number <> '' AND is_reversed = FALSE;

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 15. payment_allocations (Table #13)
-- ----------------------------------------------------------------------------
CREATE TABLE public.payment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  sale_id UUID REFERENCES public.sales(id),
  purchase_id UUID REFERENCES public.purchases(id),
  allocated_amount NUMERIC(14,2) NOT NULL CHECK (allocated_amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_allocation_target CHECK (
    (sale_id IS NOT NULL AND purchase_id IS NULL) OR
    (purchase_id IS NOT NULL AND sale_id IS NULL)
  )
);

CREATE INDEX idx_payment_allocations_payment ON public.payment_allocations(payment_id);
CREATE INDEX idx_payment_allocations_sale ON public.payment_allocations(sale_id) WHERE sale_id IS NOT NULL;
CREATE INDEX idx_payment_allocations_purchase ON public.payment_allocations(purchase_id) WHERE purchase_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 16. payment_proofs (Table #14)
-- ----------------------------------------------------------------------------
CREATE TABLE public.payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/jpg', 'image/png', 'application/pdf')),
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'verified', 'rejected')),
  reviewed_by UUID REFERENCES public.admins(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_proofs_payment ON public.payment_proofs(payment_id);

CREATE TRIGGER trg_payment_proofs_updated_at
  BEFORE UPDATE ON public.payment_proofs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 17. stock_movements (Table #16)
-- ----------------------------------------------------------------------------
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  movement_date DATE NOT NULL,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('opening', 'purchase_in', 'sale_out', 'purchase_return', 'sale_return', 'wastage', 'damaged', 'adjustment')
  ),
  inventory_batch_id UUID REFERENCES public.inventory_batches(id),
  purchase_id UUID REFERENCES public.purchases(id),
  sale_id UUID REFERENCES public.sales(id),
  quantity_kg NUMERIC(12,3) NOT NULL, -- positive for stock in, negative for stock out
  unit_cost NUMERIC(14,4) NOT NULL DEFAULT 0.0000,
  total_cost NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stock_movements_date ON public.stock_movements(movement_date DESC);
CREATE INDEX idx_stock_movements_type ON public.stock_movements(movement_type);

-- ----------------------------------------------------------------------------
-- 18. expense_categories (Table #18)
-- ----------------------------------------------------------------------------
CREATE TABLE public.expense_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_expense_categories_updated_at
  BEFORE UPDATE ON public.expense_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 19. expenses (Table #17)
-- ----------------------------------------------------------------------------
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_number TEXT NOT NULL UNIQUE,
  expense_date DATE NOT NULL,
  category_id UUID NOT NULL REFERENCES public.expense_categories(id),
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer', 'other')),
  receipt_file_path TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.admins(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_expenses_date ON public.expenses(expense_date DESC);
CREATE INDEX idx_expenses_category ON public.expenses(category_id);

CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 20. audit_logs (Table #19)
-- ----------------------------------------------------------------------------
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admins(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
