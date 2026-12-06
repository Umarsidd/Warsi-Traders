import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  PartyLedgerClient,
  type LedgerParty,
  type LedgerTransaction,
} from "@/components/erp/PartyLedgerClient";
import type { BusinessSettings } from "@/types/database";

interface SupplierLedgerPageProps {
  searchParams: Promise<{ partyId?: string }>;
}

export default async function SupplierLedgerPage({
  searchParams,
}: SupplierLedgerPageProps) {
  const params = await searchParams;
  let parties: LedgerParty[] = [];
  let transactions: LedgerTransaction[] = [];
  let settings: Partial<BusinessSettings> | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [supRes, purRes, payRes, settingsRes] = await Promise.all([
      supabase
        .from("suppliers")
        .select("id, supplier_code, company_name, opening_balance")
        .is("deleted_at", null)
        .order("company_name", { ascending: true }),
      supabase
        .from("purchases")
        .select("id, supplier_id, purchase_date, created_at, purchase_number, total_quantity_kg, grand_total")
        .is("deleted_at", null),
      supabase
        .from("payments")
        .select("id, supplier_id, payment_date, created_at, payment_number, payment_mode, amount")
        .eq("party_type", "supplier")
        .eq("is_reversed", false),
      supabase.from("business_settings").select("*").limit(1).maybeSingle(),
    ]);

    parties = (supRes.data ?? []).map((s) => ({
      id: s.id,
      code: s.supplier_code,
      name: s.company_name,
      opening_balance: Number(s.opening_balance ?? 0),
    }));

    const purTx: LedgerTransaction[] = (purRes.data ?? []).map((p) => ({
      id: `pur-${p.id}`,
      party_id: p.supplier_id,
      date: p.purchase_date,
      created_at: p.created_at,
      ref: p.purchase_number,
      description: `Purchase (${Number(p.total_quantity_kg).toFixed(3)} Kg)`,
      debit: Number(p.grand_total),
      credit: 0,
    }));

    const payTx: LedgerTransaction[] = (payRes.data ?? [])
      .filter((p) => p.supplier_id)
      .map((p) => ({
        id: `pay-${p.id}`,
        party_id: p.supplier_id as string,
        date: p.payment_date,
        created_at: p.created_at,
        ref: p.payment_number,
        description: `Payout (${p.payment_mode})`,
        debit: 0,
        credit: Number(p.amount),
      }));

    transactions = [...purTx, ...payTx];
    settings = (settingsRes.data ?? null) as Partial<BusinessSettings> | null;
  }

  return (
    <PartyLedgerClient
      title="Supplier Ledger"
      subtitle="Chronological purchases, payouts, and running payable balance"
      partyLabel="Supplier"
      debitLabel="Purchases"
      creditLabel="Payouts"
      parties={parties}
      transactions={transactions}
      initialPartyId={params.partyId}
      settings={settings}
    />
  );
}
