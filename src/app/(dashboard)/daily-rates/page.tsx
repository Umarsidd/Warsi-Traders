import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import type { DailyRate } from "@/types/database";
import { DailyRatesClient } from "./DailyRatesClient";

export default async function DailyRatesPage() {
  let rates: DailyRate[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("daily_rates")
      .select("*")
      .order("rate_date", { ascending: false })
      .limit(60);
    rates = (data ?? []) as DailyRate[];
  }

  return <DailyRatesClient rates={rates} today={todayISO()} />;
}
