import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { BusinessSettings, Customer, Sale } from "@/types/database";
import { SalesClient, type SaleWithCustomer } from "./SalesClient";

export default async function SalesPage() {
  let sales: SaleWithCustomer[] = [];
  let customers: Customer[] = [];
  let latestRate: number | null = null;
  let availableStockKg = 0;
  let allowNegativeStockOverride = false;
  let settings: Partial<BusinessSettings> | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [salesRes, customersRes, rateRes, batchesRes, settingsRes] =
      await Promise.all([
        supabase
          .from("sales")
          .select("*, customers(name)")
          .is("deleted_at", null)
          .order("sale_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("customers")
          .select("*")
          .is("deleted_at", null)
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("daily_rates")
          .select("purchase_rate_per_kg")
          .order("rate_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("inventory_batches")
          .select("remaining_quantity_kg")
          .gt("remaining_quantity_kg", 0),
        supabase.from("business_settings").select("*").limit(1).maybeSingle(),
      ]);

    sales = (salesRes.data ?? []).map((row) => {
      const cust = row.customers as { name?: string } | null;
      return {
        ...(row as Sale),
        customer_name: cust?.name ?? "Unknown Customer",
      };
    });
    customers = (customersRes.data ?? []) as Customer[];
    latestRate = rateRes.data ? Number(rateRes.data.purchase_rate_per_kg) : null;
    availableStockKg = (batchesRes.data ?? []).reduce(
      (sum, b) => sum + Number(b.remaining_quantity_kg),
      0
    );
    settings = (settingsRes.data ?? null) as Partial<BusinessSettings> | null;
    allowNegativeStockOverride = Boolean(settings?.allow_negative_stock_override);
  }

  return (
    <SalesClient
      sales={sales}
      customers={customers}
      today={todayISO()}
      latestRate={latestRate}
      availableStockKg={availableStockKg}
      allowNegativeStockOverride={allowNegativeStockOverride}
      settings={settings}
    />
  );
}
