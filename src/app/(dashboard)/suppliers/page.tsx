import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Supplier } from "@/types/database";
import { SuppliersClient } from "./SuppliersClient";

export default async function SuppliersPage() {
  let suppliers: Supplier[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("suppliers")
      .select("*")
      .is("deleted_at", null)
      .order("company_name", { ascending: true });
    suppliers = (data ?? []) as Supplier[];
  }

  return <SuppliersClient suppliers={suppliers} />;
}
