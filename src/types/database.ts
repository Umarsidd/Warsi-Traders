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
