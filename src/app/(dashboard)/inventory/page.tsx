import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { InventoryBatch, StockMovement } from "@/types/database";
import { InventoryClient } from "./InventoryClient";

export default async function InventoryPage() {
  let batches: InventoryBatch[] = [];
  let movements: StockMovement[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [batchesRes, movementsRes] = await Promise.all([
      supabase
        .from("inventory_batches")
        .select("*")
        .order("received_date", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("stock_movements")
        .select("*")
        .order("movement_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    batches = (batchesRes.data ?? []) as InventoryBatch[];
    movements = (movementsRes.data ?? []) as StockMovement[];
  }

  return (
    <InventoryClient
      batches={batches}
      movements={movements}
      today={todayISO()}
    />
  );
}
