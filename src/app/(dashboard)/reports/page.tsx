import { BarChart3 } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import { formatINR, formatKg, roundMoney } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ReportsExportButton } from "./ReportsClient";

interface ReportsPageProps {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams;
  const today = todayISO();
  const from = params.from ?? `${today.slice(0, 7)}-01`;
  const to = params.to ?? today;

  let totalPurchases = 0;
  let totalPurchasedKg = 0;
  let totalSales = 0;
  let totalSoldKg = 0;
  let collections = 0;
  let payouts = 0;
  let totalExpenses = 0;
  let receivables = 0;
  let payables = 0;
  let stockKg = 0;
  let stockValue = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [
      purRes,
      salRes,
      payRes,
      expRes,
      openSalesRes,
      openPurRes,
      custOpenRes,
      supOpenRes,
      batchRes,
    ] = await Promise.all([
      supabase
        .from("purchases")
        .select("grand_total, total_quantity_kg")
        .is("deleted_at", null)
        .gte("purchase_date", from)
        .lte("purchase_date", to),
      supabase
        .from("sales")
        .select("total_sale_amount, quantity_kg")
        .is("deleted_at", null)
        .gte("sale_date", from)
        .lte("sale_date", to),
      supabase
        .from("payments")
        .select("party_type, amount")
        .eq("is_reversed", false)
        .gte("payment_date", from)
        .lte("payment_date", to),
      supabase
        .from("expenses")
        .select("amount")
        .is("deleted_at", null)
        .gte("expense_date", from)
        .lte("expense_date", to),
      supabase
        .from("sales")
        .select("due_amount")
        .is("deleted_at", null)
        .gt("due_amount", 0),
      supabase
        .from("purchases")
        .select("due_amount")
        .is("deleted_at", null)
        .gt("due_amount", 0),
      supabase.from("customers").select("opening_balance").is("deleted_at", null),
      supabase.from("suppliers").select("opening_balance").is("deleted_at", null),
      supabase
        .from("inventory_batches")
        .select("remaining_quantity_kg, landed_cost_per_kg")
        .gt("remaining_quantity_kg", 0),
    ]);

    for (const p of purRes.data ?? []) {
      totalPurchases = roundMoney(totalPurchases + Number(p.grand_total ?? 0));
      totalPurchasedKg += Number(p.total_quantity_kg ?? 0);
    }
    for (const s of salRes.data ?? []) {
      totalSales = roundMoney(totalSales + Number(s.total_sale_amount ?? 0));
      totalSoldKg += Number(s.quantity_kg ?? 0);
    }
    for (const pay of payRes.data ?? []) {
      if (pay.party_type === "customer") {
        collections = roundMoney(collections + Number(pay.amount ?? 0));
      } else {
        payouts = roundMoney(payouts + Number(pay.amount ?? 0));
      }
    }
    for (const e of expRes.data ?? []) {
      totalExpenses = roundMoney(totalExpenses + Number(e.amount ?? 0));
    }
    receivables = roundMoney(
      (openSalesRes.data ?? []).reduce((s, r) => s + Number(r.due_amount ?? 0), 0) +
        (custOpenRes.data ?? []).reduce((s, r) => s + Number(r.opening_balance ?? 0), 0)
    );
    payables = roundMoney(
      (openPurRes.data ?? []).reduce((s, r) => s + Number(r.due_amount ?? 0), 0) +
        (supOpenRes.data ?? []).reduce((s, r) => s + Number(r.opening_balance ?? 0), 0)
    );
    for (const b of batchRes.data ?? []) {
      const rem = Number(b.remaining_quantity_kg ?? 0);
      stockKg += rem;
      stockValue = roundMoney(stockValue + rem * Number(b.landed_cost_per_kg ?? 0));
    }
  }

  const summaryRows = [
    { metric: "Period", value: `${from} to ${to}` },
    { metric: "Purchases (Inward)", value: `${formatINR(totalPurchases)} (${formatKg(totalPurchasedKg)})` },
    { metric: "Sales", value: `${formatINR(totalSales)} (${formatKg(totalSoldKg)})` },
    { metric: "Customer Collections", value: formatINR(collections) },
    { metric: "Supplier Payouts", value: formatINR(payouts) },
    { metric: "Operating Expenses", value: formatINR(totalExpenses) },
    { metric: "Total Receivables (All-Time)", value: formatINR(receivables) },
    { metric: "Total Payables (All-Time)", value: formatINR(payables) },
    { metric: "Current Stock On Hand", value: `${formatKg(stockKg)} (${formatINR(stockValue)})` },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Reports &amp; Export
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Operational &amp; financial summary with CSV download
          </p>
        </div>
        <ReportsExportButton
          rows={summaryRows}
          filename={`warsi-traders-report-${from}-to-${to}.csv`}
        />
      </div>

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="grid gap-3 sm:grid-cols-3 items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">From</label>
              <Input name="from" type="date" defaultValue={from} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">To</label>
              <Input name="to" type="date" defaultValue={to} />
            </div>
            <Button type="submit">Generate Report</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#790D26]" />
            Summary ({from} to {to})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-stone-100">
            {summaryRows.slice(1).map((row) => (
              <div
                key={row.metric}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span className="font-medium text-stone-600">{row.metric}</span>
                <span className="font-bold text-stone-900 tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
