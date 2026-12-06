import { TrendingUp } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import { formatINR, formatKg, roundMoney } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ProfitLossPageProps {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function ProfitLossPage({ searchParams }: ProfitLossPageProps) {
  const params = await searchParams;
  const today = todayISO();
  const from = params.from ?? `${today.slice(0, 7)}-01`;
  const to = params.to ?? today;

  let salesRevenue = 0;
  let totalKgSold = 0;
  let fifoCogs = 0;
  let operatingExpenses = 0;
  let wastageLoss = 0;
  const expenseByCategory = new Map<string, number>();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [salesRes, expRes, wastageRes] = await Promise.all([
      supabase
        .from("sales")
        .select("total_sale_amount, fifo_cogs_amount, quantity_kg")
        .is("deleted_at", null)
        .gte("sale_date", from)
        .lte("sale_date", to),
      supabase
        .from("expenses")
        .select("amount, expense_categories(name)")
        .is("deleted_at", null)
        .gte("expense_date", from)
        .lte("expense_date", to),
      supabase
        .from("stock_movements")
        .select("total_cost")
        .in("movement_type", ["wastage", "damaged"])
        .gte("movement_date", from)
        .lte("movement_date", to),
    ]);

    for (const s of salesRes.data ?? []) {
      salesRevenue = roundMoney(salesRevenue + Number(s.total_sale_amount ?? 0));
      fifoCogs = roundMoney(fifoCogs + Number(s.fifo_cogs_amount ?? 0));
      totalKgSold += Number(s.quantity_kg ?? 0);
    }

    for (const e of expRes.data ?? []) {
      const amt = Number(e.amount ?? 0);
      operatingExpenses = roundMoney(operatingExpenses + amt);
      const cat = (e.expense_categories as { name?: string } | null)?.name ?? "Other";
      expenseByCategory.set(cat, roundMoney((expenseByCategory.get(cat) ?? 0) + amt));
    }

    for (const w of wastageRes.data ?? []) {
      wastageLoss = roundMoney(wastageLoss + Number(w.total_cost ?? 0));
    }
  }

  const grossProfit = roundMoney(salesRevenue - fifoCogs);
  const netProfit = roundMoney(grossProfit - operatingExpenses - wastageLoss);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
          Profit &amp; Loss (P&amp;L)
        </h2>
        <p className="text-xs text-stone-500 sm:text-sm">
          Realized FIFO gross margin minus operating expenses and stock wastage
        </p>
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
            <Button type="submit">Apply Range</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-stone-500">Sales Revenue ({formatKg(totalKgSold)})</p>
            <p className="mt-1 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatINR(salesRevenue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-stone-500">FIFO Cost of Goods Sold</p>
            <p className="mt-1 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatINR(fifoCogs)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-stone-500">Gross Profit</p>
            <p
              className={`mt-1 text-lg font-extrabold tabular-nums sm:text-2xl ${
                grossProfit >= 0 ? "text-[#15803D]" : "text-[#DC2626]"
              }`}
            >
              {formatINR(grossProfit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-stone-500">Operating Expenses</p>
            <p className="mt-1 text-lg font-extrabold text-[#DC2626] tabular-nums sm:text-2xl">
              {formatINR(operatingExpenses)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-stone-500">Wastage / Damaged Loss</p>
            <p className="mt-1 text-lg font-extrabold text-[#DC2626] tabular-nums sm:text-2xl">
              {formatINR(wastageLoss)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#FFF9F1] border-[#790D26]/20">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-[#790D26]">Net Profit</p>
            <p
              className={`mt-1 text-lg font-extrabold tabular-nums sm:text-2xl ${
                netProfit >= 0 ? "text-[#15803D]" : "text-[#DC2626]"
              }`}
            >
              {formatINR(netProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#790D26]" />
            Expense Breakdown by Category
          </CardTitle>
        </CardHeader>
        <CardContent>
          {expenseByCategory.size === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No operating expenses in this date range.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {Array.from(expenseByCategory.entries()).map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-stone-800">{cat}</span>
                  <span className="font-bold text-stone-900 tabular-nums">
                    {formatINR(amt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
