-- ============================================================================
-- Warsi Traders — Chicken Trading ERP
-- Migration 0004: Extended Business Settings & Atomic Financial RPCs
-- ============================================================================

-- 1. Extend business_settings for all persisted Settings sections
ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS date_format TEXT NOT NULL DEFAULT 'dd MMM yyyy',
  ADD COLUMN IF NOT EXISTS weight_unit TEXT NOT NULL DEFAULT 'Kg',
  ADD COLUMN IF NOT EXISTS decimal_precision INTEGER NOT NULL DEFAULT 2 CHECK (decimal_precision BETWEEN 0 AND 4),
  ADD COLUMN IF NOT EXISTS default_selling_pct NUMERIC(6,2) NOT NULL DEFAULT 10.00 CHECK (default_selling_pct >= 0),
  ADD COLUMN IF NOT EXISTS receipt_header TEXT DEFAULT 'Warsi Traders — Fresh Poultry Wholesale',
  ADD COLUMN IF NOT EXISTS receipt_number_prefix TEXT NOT NULL DEFAULT 'SAL',
  ADD COLUMN IF NOT EXISTS print_layout TEXT NOT NULL DEFAULT 'a4' CHECK (print_layout IN ('a4', 'compact')),
  ADD COLUMN IF NOT EXISTS stock_warning_threshold_kg NUMERIC(12,3) NOT NULL DEFAULT 100.000 CHECK (stock_warning_threshold_kg >= 0),
  ADD COLUMN IF NOT EXISTS costing_method TEXT NOT NULL DEFAULT 'fifo' CHECK (costing_method IN ('fifo')),
  ADD COLUMN IF NOT EXISTS sidebar_collapsed_default BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS compact_mode BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Atomic Purchase Creation RPC (SECURITY INVOKER preserves RLS)
CREATE OR REPLACE FUNCTION public.create_purchase_atomic(
  p_purchase_number TEXT,
  p_batch_code TEXT,
  p_payment_number TEXT,
  p_purchase_date DATE,
  p_supplier_id UUID,
  p_invoice_number TEXT,
  p_qty NUMERIC,
  p_rate NUMERIC,
  p_transport NUMERIC,
  p_loading NUMERIC,
  p_other NUMERIC,
  p_paid_amount NUMERIC,
  p_payment_mode TEXT,
  p_notes TEXT,
  p_admin_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_purchase_amount NUMERIC(14,2);
  v_grand_total NUMERIC(14,2);
  v_landed_cost NUMERIC(14,4);
  v_status TEXT;
  v_purchase_id UUID;
  v_batch_id UUID;
  v_payment_id UUID;
BEGIN
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized: active admin required';
  END IF;

  v_purchase_amount := ROUND(p_qty * p_rate, 2);
  v_grand_total := ROUND(v_purchase_amount + p_transport + p_loading + p_other, 2);

  IF p_paid_amount > v_grand_total THEN
    RAISE EXCEPTION 'Paid amount cannot exceed grand total';
  END IF;

  v_landed_cost := ROUND(v_grand_total / p_qty, 4);
  IF p_paid_amount <= 0 THEN
    v_status := 'unpaid';
  ELSIF p_paid_amount >= v_grand_total THEN
    v_status := 'paid';
  ELSE
    v_status := 'partial';
  END IF;

  INSERT INTO public.purchases (
    purchase_number, purchase_date, supplier_id, invoice_number,
    total_quantity_kg, rate_per_kg, purchase_amount,
    transport_charges, loading_charges, other_charges,
    grand_total, paid_amount, payment_status, notes, created_by
  ) VALUES (
    p_purchase_number, p_purchase_date, p_supplier_id, NULLIF(p_invoice_number, ''),
    p_qty, p_rate, v_purchase_amount,
    p_transport, p_loading, p_other,
    v_grand_total, p_paid_amount, v_status, NULLIF(p_notes, ''), p_admin_id
  )
  RETURNING id INTO v_purchase_id;

  INSERT INTO public.purchase_items (
    purchase_id, description, quantity_kg, rate_per_kg, line_total
  ) VALUES (
    v_purchase_id, 'Live Broiler Chicken', p_qty, p_rate, v_purchase_amount
  );

  INSERT INTO public.inventory_batches (
    batch_code, purchase_id, received_date,
    initial_quantity_kg, remaining_quantity_kg,
    base_rate_per_kg, landed_cost_per_kg
  ) VALUES (
    p_batch_code, v_purchase_id, p_purchase_date,
    p_qty, p_qty, p_rate, v_landed_cost
  )
  RETURNING id INTO v_batch_id;

  INSERT INTO public.stock_movements (
    movement_date, movement_type, inventory_batch_id, purchase_id,
    quantity_kg, unit_cost, total_cost, notes, created_by
  ) VALUES (
    p_purchase_date, 'purchase_in', v_batch_id, v_purchase_id,
    p_qty, v_landed_cost, v_grand_total, 'Purchase ' || p_purchase_number, p_admin_id
  );

  IF p_paid_amount > 0 THEN
    INSERT INTO public.payments (
      payment_number, party_type, supplier_id, payment_date,
      amount, payment_mode, verification_status, notes, created_by
    ) VALUES (
      p_payment_number, 'supplier', p_supplier_id, p_purchase_date,
      p_paid_amount, p_payment_mode, 'verified', 'Advance / payment on ' || p_purchase_number, p_admin_id
    )
    RETURNING id INTO v_payment_id;

    INSERT INTO public.payment_allocations (
      payment_id, purchase_id, allocated_amount
    ) VALUES (
      v_payment_id, v_purchase_id, p_paid_amount
    );
  END IF;

  RETURN v_purchase_id;
END;
$$;

-- 3. Atomic Sale Creation RPC with FIFO row locking
CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_receipt_number TEXT,
  p_payment_number TEXT,
  p_sale_date DATE,
  p_customer_id UUID,
  p_qty NUMERIC,
  p_purchase_cost_per_kg NUMERIC,
  p_selling_pct NUMERIC,
  p_paid_amount NUMERIC,
  p_payment_mode TEXT,
  p_negative_override BOOLEAN,
  p_override_reason TEXT,
  p_notes TEXT,
  p_admin_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_purchase_amount NUMERIC(14,2);
  v_selling_rate NUMERIC(14,2);
  v_total_sale NUMERIC(14,2);
  v_available_kg NUMERIC(12,3) := 0;
  v_allow_override BOOLEAN := FALSE;
  v_using_override BOOLEAN := FALSE;
  v_remaining_to_alloc NUMERIC(12,3);
  v_fifo_cogs NUMERIC(14,2) := 0;
  v_take NUMERIC(12,3);
  v_line_cost NUMERIC(14,2);
  v_status TEXT;
  v_sale_id UUID;
  v_payment_id UUID;
  v_batch RECORD;
BEGIN
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized: active admin required';
  END IF;

  v_purchase_amount := ROUND(p_qty * p_purchase_cost_per_kg, 2);
  v_selling_rate := ROUND(p_purchase_cost_per_kg * (1 + p_selling_pct / 100.0), 2);
  v_total_sale := ROUND(p_qty * v_selling_rate, 2);

  IF p_paid_amount > v_total_sale THEN
    RAISE EXCEPTION 'Paid amount cannot exceed total sale amount';
  END IF;

  SELECT COALESCE(allow_negative_stock_override, FALSE)
  INTO v_allow_override
  FROM public.business_settings
  LIMIT 1;

  -- Lock open FIFO batches to prevent concurrent overselling
  SELECT COALESCE(SUM(remaining_quantity_kg), 0)
  INTO v_available_kg
  FROM (
    SELECT remaining_quantity_kg
    FROM public.inventory_batches
    WHERE remaining_quantity_kg > 0
    FOR UPDATE
  ) locked_batches;

  v_using_override := v_available_kg < p_qty;

  IF v_using_override THEN
    IF NOT v_allow_override OR NOT p_negative_override THEN
      RAISE EXCEPTION 'Insufficient stock: requested % Kg, available % Kg', p_qty, v_available_kg;
    END IF;
    IF p_override_reason IS NULL OR LENGTH(TRIM(p_override_reason)) = 0 THEN
      RAISE EXCEPTION 'Override reason is required when selling beyond available stock';
    END IF;
  END IF;

  IF p_paid_amount <= 0 THEN
    v_status := 'unpaid';
  ELSIF p_paid_amount >= v_total_sale THEN
    v_status := 'paid';
  ELSE
    v_status := 'partial';
  END IF;

  INSERT INTO public.sales (
    receipt_number, sale_date, customer_id, quantity_kg,
    purchase_cost_per_kg, purchase_amount, selling_percentage,
    selling_rate_per_kg, total_sale_amount, fifo_cogs_amount,
    paid_amount, payment_status, negative_stock_override,
    override_reason, notes, created_by
  ) VALUES (
    p_receipt_number, p_sale_date, p_customer_id, p_qty,
    p_purchase_cost_per_kg, v_purchase_amount, p_selling_pct,
    v_selling_rate, v_total_sale, 0,
    p_paid_amount, v_status, v_using_override,
    CASE WHEN v_using_override THEN NULLIF(p_override_reason, '') ELSE NULL END,
    NULLIF(p_notes, ''), p_admin_id
  )
  RETURNING id INTO v_sale_id;

  v_remaining_to_alloc := p_qty;

  FOR v_batch IN
    SELECT id, remaining_quantity_kg, landed_cost_per_kg
    FROM public.inventory_batches
    WHERE remaining_quantity_kg > 0
    ORDER BY received_date ASC, created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_remaining_to_alloc <= 0;
    v_take := LEAST(v_remaining_to_alloc, v_batch.remaining_quantity_kg);
    v_line_cost := ROUND(v_take * v_batch.landed_cost_per_kg, 2);
    v_fifo_cogs := ROUND(v_fifo_cogs + v_line_cost, 2);

    UPDATE public.inventory_batches
    SET remaining_quantity_kg = remaining_quantity_kg - v_take
    WHERE id = v_batch.id;

    INSERT INTO public.sale_items (
      sale_id, inventory_batch_id, quantity_kg,
      fifo_unit_cost, fifo_total_cost, selling_rate_per_kg, line_total
    ) VALUES (
      v_sale_id, v_batch.id, v_take,
      v_batch.landed_cost_per_kg, v_line_cost, v_selling_rate, ROUND(v_take * v_selling_rate, 2)
    );

    INSERT INTO public.stock_movements (
      movement_date, movement_type, inventory_batch_id, sale_id,
      quantity_kg, unit_cost, total_cost, notes, created_by
    ) VALUES (
      p_sale_date, 'sale_out', v_batch.id, v_sale_id,
      -v_take, v_batch.landed_cost_per_kg, v_line_cost, 'Sale ' || p_receipt_number, p_admin_id
    );

    v_remaining_to_alloc := v_remaining_to_alloc - v_take;
  END LOOP;

  IF v_remaining_to_alloc > 0 THEN
    v_line_cost := ROUND(v_remaining_to_alloc * p_purchase_cost_per_kg, 2);
    v_fifo_cogs := ROUND(v_fifo_cogs + v_line_cost, 2);

    INSERT INTO public.sale_items (
      sale_id, inventory_batch_id, quantity_kg,
      fifo_unit_cost, fifo_total_cost, selling_rate_per_kg, line_total
    ) VALUES (
      v_sale_id, NULL, v_remaining_to_alloc,
      p_purchase_cost_per_kg, v_line_cost, v_selling_rate, ROUND(v_remaining_to_alloc * v_selling_rate, 2)
    );

    INSERT INTO public.stock_movements (
      movement_date, movement_type, inventory_batch_id, sale_id,
      quantity_kg, unit_cost, total_cost, notes, created_by
    ) VALUES (
      p_sale_date, 'sale_out', NULL, v_sale_id,
      -v_remaining_to_alloc, p_purchase_cost_per_kg, v_line_cost, 'Sale ' || p_receipt_number, p_admin_id
    );
  END IF;

  UPDATE public.sales
  SET fifo_cogs_amount = v_fifo_cogs
  WHERE id = v_sale_id;

  IF p_paid_amount > 0 THEN
    INSERT INTO public.payments (
      payment_number, party_type, customer_id, payment_date,
      amount, payment_mode, verification_status, notes, created_by
    ) VALUES (
      p_payment_number, 'customer', p_customer_id, p_sale_date,
      p_paid_amount, p_payment_mode, 'verified', 'Collection on ' || p_receipt_number, p_admin_id
    )
    RETURNING id INTO v_payment_id;

    INSERT INTO public.payment_allocations (
      payment_id, sale_id, allocated_amount
    ) VALUES (
      v_payment_id, v_sale_id, p_paid_amount
    );
  END IF;

  RETURN v_sale_id;
END;
$$;
