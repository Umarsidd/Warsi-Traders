import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Customer } from "@/types/database";
import { CustomersClient } from "./CustomersClient";

export default async function CustomersPage() {
  let customers: Customer[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("customers")
      .select("*")
      .is("deleted_at", null)
      .order("name", { ascending: true });
    customers = (data ?? []) as Customer[];
  }

  return <CustomersClient customers={customers} />;
}
