import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  PartyLedgerClient,
  type LedgerParty,
  type LedgerTransaction,
} from "@/components/erp/PartyLedgerClient";

export default async function CustomerLedgerPage() {
  let parties: LedgerParty[] = [];
  let transactions: LedgerTransaction[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [custRes, salesRes, payRes] = await Promise.all([
      supabase
        .from("customers")
        .select("id, customer_code, name, opening_balance")
        .is("deleted_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("sales")
        .select("id, customer_id, sale_date, created_at, receipt_number, quantity_kg, total_sale_amount")
        .is("deleted_at", null),
      supabase
        .from("payments")
        .select("id, customer_id, payment_date, created_at, payment_number, payment_mode, amount")
        .eq("party_type", "customer")
        .eq("is_reversed", false),
    ]);

    parties = (custRes.data ?? []).map((c) => ({
      id: c.id,
      code: c.customer_code,
      name: c.name,
      opening_balance: Number(c.opening_balance ?? 0),
    }));

    const saleTx: LedgerTransaction[] = (salesRes.data ?? []).map((s) => ({
      id: `sale-${s.id}`,
      party_id: s.customer_id,
      date: s.sale_date,
      created_at: s.created_at,
      ref: s.receipt_number,
      description: `Sale (${Number(s.quantity_kg).toFixed(3)} Kg)`,
      debit: Number(s.total_sale_amount),
      credit: 0,
    }));

    const payTx: LedgerTransaction[] = (payRes.data ?? [])
      .filter((p) => p.customer_id)
      .map((p) => ({
        id: `pay-${p.id}`,
        party_id: p.customer_id as string,
        date: p.payment_date,
        created_at: p.created_at,
        ref: p.payment_number,
        description: `Payment (${p.payment_mode})`,
        debit: 0,
        credit: Number(p.amount),
      }));

    transactions = [...saleTx, ...payTx];
  }

  return (
    <PartyLedgerClient
      title="Customer Ledger"
      subtitle="Chronological sales, collections, and running receivable balance"
      partyLabel="Customer"
      debitLabel="Sales"
      creditLabel="Collections"
      parties={parties}
      transactions={transactions}
    />
  );
}
