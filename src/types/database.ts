export type AdminRole = "owner" | "manager" | "staff";
export type PaymentMode = "cash" | "upi" | "bank_transfer" | "other";
export type VerificationStatus = "pending_verification" | "verified" | "rejected";
export type PartyStatus = "active" | "inactive";

export interface AdminRecord {
  id: string;
  user_id: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  tagline: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  gstin: string | null;
  logo_url: string | null;
  receipt_footer: string | null;
  currency_symbol: string;
  allow_negative_stock_override: boolean;
  date_format?: string;
  weight_unit?: string;
  decimal_precision?: number;
  default_selling_pct?: number;
  receipt_header?: string | null;
  receipt_number_prefix?: string;
  print_layout?: "a4" | "compact";
  stock_warning_threshold_kg?: number;
  costing_method?: "fifo";
  sidebar_collapsed_default?: boolean;
  compact_mode?: boolean;
}

export interface Customer {
  id: string;
  customer_code: string;
  name: string;
  mobile: string;
  address: string | null;
  default_selling_pct: number;
  opening_balance: number;
  status: PartyStatus;
  notes: string | null;
  created_at: string;
}

export interface Supplier {
  id: string;
  supplier_code: string;
  company_name: string;
  contact_person: string | null;
  mobile: string;
  address: string | null;
  gstin: string | null;
  opening_balance: number;
  status: PartyStatus;
  notes: string | null;
  created_at: string;
}

export interface DailyRate {
  id: string;
  rate_date: string;
  purchase_rate_per_kg: number;
  notes: string | null;
  created_at: string;
}

export type PaymentStatus = "paid" | "partial" | "unpaid";

export interface Purchase {
  id: string;
  purchase_number: string;
  purchase_date: string;
  supplier_id: string;
  invoice_number: string | null;
  total_quantity_kg: number;
  rate_per_kg: number;
  purchase_amount: number;
  transport_charges: number;
  loading_charges: number;
  other_charges: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: PaymentStatus;
  invoice_file_path: string | null;
  notes: string | null;
  created_at: string;
}

export interface InventoryBatch {
  id: string;
  batch_code: string;
  purchase_id: string | null;
  received_date: string;
  initial_quantity_kg: number;
  remaining_quantity_kg: number;
  base_rate_per_kg: number;
  landed_cost_per_kg: number;
  is_exhausted: boolean;
  created_at: string;
}

export interface Sale {
  id: string;
  receipt_number: string;
  sale_date: string;
  customer_id: string;
  quantity_kg: number;
  purchase_cost_per_kg: number;
  purchase_amount: number;
  selling_percentage: number;
  selling_rate_per_kg: number;
  total_sale_amount: number;
  fifo_cogs_amount: number;
  paid_amount: number;
  due_amount: number;
  payment_status: PaymentStatus;
  negative_stock_override: boolean;
  override_reason: string | null;
  notes: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  payment_number: string;
  party_type: "customer" | "supplier";
  customer_id: string | null;
  supplier_id: string | null;
  payment_date: string;
  amount: number;
  payment_mode: PaymentMode;
  reference_number: string | null;
  verification_status: VerificationStatus;
  is_reversed: boolean;
  reversed_at: string | null;
  reversal_reason: string | null;
  notes: string | null;
  created_at: string;
}

export type StockMovementType =
  | "opening"
  | "purchase_in"
  | "sale_out"
  | "purchase_return"
  | "sale_return"
  | "wastage"
  | "damaged"
  | "adjustment";

export interface StockMovement {
  id: string;
  movement_date: string;
  movement_type: StockMovementType;
  inventory_batch_id: string | null;
  purchase_id: string | null;
  sale_id: string | null;
  quantity_kg: number;
  unit_cost: number;
  total_cost: number;
  notes: string | null;
  created_at: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
  is_active: boolean;
}

export interface Expense {
  id: string;
  expense_number: string;
  expense_date: string;
  category_id: string;
  description: string;
  amount: number;
  payment_mode: PaymentMode;
  receipt_file_path: string | null;
  notes: string | null;
  created_at: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
}
