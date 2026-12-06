import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { Customer, Payment, Supplier } from "@/types/database";
import { PaymentsClient, type PaymentWithParty } from "./PaymentsClient";

export default async function PaymentsPage() {
  let payments: PaymentWithParty[] = [];
  let customers: Customer[] = [];
  let suppliers: Supplier[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [paymentsRes, customersRes, suppliersRes] = await Promise.all([
      supabase
        .from("payments")
        .select("*, customers(name), suppliers(company_name)")
        .order("payment_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("customers")
        .select("*")
        .is("deleted_at", null)
        .eq("status", "active")
        .order("name", { ascending: true }),
      supabase
        .from("suppliers")
        .select("*")
        .is("deleted_at", null)
        .eq("status", "active")
        .order("company_name", { ascending: true }),
    ]);

    payments = (paymentsRes.data ?? []).map((row) => {
      const cust = row.customers as { name?: string } | null;
      const sup = row.suppliers as { company_name?: string } | null;
      return {
        ...(row as Payment),
        party_name:
          row.party_type === "customer"
            ? cust?.name ?? "Customer"
            : sup?.company_name ?? "Supplier",
      };
    });
    customers = (customersRes.data ?? []) as Customer[];
    suppliers = (suppliersRes.data ?? []) as Supplier[];
  }

  return (
    <PaymentsClient
      payments={payments}
      customers={customers}
      suppliers={suppliers}
      today={todayISO()}
    />
  );
}
