import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { BusinessSettings, Purchase, Supplier } from "@/types/database";
import { PurchasesClient, type PurchaseWithSupplier } from "./PurchasesClient";

export default async function PurchasesPage() {
  let purchases: PurchaseWithSupplier[] = [];
  let suppliers: Supplier[] = [];
  let latestRate: number | null = null;
  let settings: Partial<BusinessSettings> | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [purchasesRes, suppliersRes, rateRes, settingsRes] = await Promise.all([
      supabase
        .from("purchases")
        .select("*, suppliers(company_name)")
        .is("deleted_at", null)
        .order("purchase_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("suppliers")
        .select("*")
        .is("deleted_at", null)
        .eq("status", "active")
        .order("company_name", { ascending: true }),
      supabase
        .from("daily_rates")
        .select("purchase_rate_per_kg")
        .order("rate_date", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("business_settings").select("*").limit(1).maybeSingle(),
    ]);

    purchases = (purchasesRes.data ?? []).map((row) => {
      const sup = row.suppliers as { company_name?: string } | null;
      return {
        ...(row as Purchase),
        supplier_name: sup?.company_name ?? "Unknown Supplier",
      };
    });
    suppliers = (suppliersRes.data ?? []) as Supplier[];
    latestRate = rateRes.data ? Number(rateRes.data.purchase_rate_per_kg) : null;
    settings = (settingsRes.data ?? null) as Partial<BusinessSettings> | null;
  }

  return (
    <PurchasesClient
      purchases={purchases}
      suppliers={suppliers}
      today={todayISO()}
      latestRate={latestRate}
      settings={settings}
    />
  );
}
