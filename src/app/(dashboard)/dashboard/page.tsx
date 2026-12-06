import Link from "next/link";
import {
  ShoppingBag,
  ReceiptIndianRupee,
  Wallet,
  Clock,
  TrendingUp,
  Boxes,
  IndianRupee,
  Plus,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { todayISO } from "@/lib/erp/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { formatINR, formatKg, roundMoney } from "@/lib/utils";

interface DashboardPageProps {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const today = todayISO();
  const from = params.from || today;
  const to = params.to || today;

  let periodPurchase = 0;
  let periodSales = 0;
  let periodCollection = 0;
  let totalReceivable = 0;
  let totalPayable = 0;
  let currentStockKg = 0;
  let todayRate: number | null = null;
  let stockThreshold = 100;

  if (configured) {
    const supabase = await createClient();

    const [
      purchasesRes,
      salesRes,
      allDueSalesRes,
      allDuePurchasesRes,
      custOpeningRes,
      supOpeningRes,
      paymentsRes,
      batchesRes,
      rateRes,
      settingsRes,
    ] = await Promise.all([
      supabase
        .from("purchases")
        .select("grand_total")
        .gte("purchase_date", from)
        .lte("purchase_date", to)
        .is("deleted_at", null),
      supabase
        .from("sales")
        .select("total_sale_amount")
        .gte("sale_date", from)
        .lte("sale_date", to)
        .is("deleted_at", null),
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
        .from("payments")
        .select("amount")
        .gte("payment_date", from)
        .lte("payment_date", to)
        .eq("party_type", "customer")
        .eq("is_reversed", false),
      supabase
        .from("inventory_batches")
        .select("remaining_quantity_kg")
        .gt("remaining_quantity_kg", 0),
      supabase
        .from("daily_rates")
        .select("purchase_rate_per_kg")
        .lte("rate_date", today)
        .order("rate_date", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("business_settings")
        .select("stock_warning_threshold_kg")
        .limit(1)
        .maybeSingle(),
    ]);

    periodPurchase = roundMoney(
      (purchasesRes.data ?? []).reduce(
        (sum, row) => sum + Number(row.grand_total ?? 0),
        0
      )
    );
    periodSales = roundMoney(
      (salesRes.data ?? []).reduce(
        (sum, row) => sum + Number(row.total_sale_amount ?? 0),
        0
      )
    );
    periodCollection = roundMoney(
      (paymentsRes.data ?? []).reduce(
        (sum, row) => sum + Number(row.amount ?? 0),
        0
      )
    );
    totalReceivable = roundMoney(
      (allDueSalesRes.data ?? []).reduce(
        (sum, row) => sum + Number(row.due_amount ?? 0),
        0
      ) +
        (custOpeningRes.data ?? []).reduce(
          (sum, row) => sum + Number(row.opening_balance ?? 0),
          0
        )
    );
    totalPayable = roundMoney(
      (allDuePurchasesRes.data ?? []).reduce(
        (sum, row) => sum + Number(row.due_amount ?? 0),
        0
      ) +
        (supOpeningRes.data ?? []).reduce(
          (sum, row) => sum + Number(row.opening_balance ?? 0),
          0
        )
    );
    currentStockKg = (batchesRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.remaining_quantity_kg ?? 0),
      0
    );
    todayRate = rateRes.data ? Number(rateRes.data.purchase_rate_per_kg) : null;
    if (settingsRes.data?.stock_warning_threshold_kg != null) {
      stockThreshold = Number(settingsRes.data.stock_warning_threshold_kg);
    }
  }

  const isSingleToday = from === today && to === today;
  const periodLabel = isSingleToday ? "Today" : `${from} to ${to}`;
  const isLowStock = configured && currentStockKg <= stockThreshold;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Business Overview"
        subtitle={`Warsi Traders • Live database summary (${periodLabel})`}
        actions={
          <Badge variant="cream" className="px-3 py-1 text-xs">
            {new Intl.DateTimeFormat("en-IN", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            }).format(new Date())}
          </Badge>
        }
      />

      {/* Date Range Filter */}
      <FilterPanel>
        <form method="GET" className="grid items-end gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">From</label>
            <Input name="from" type="date" defaultValue={from} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">To</label>
            <Input name="to" type="date" defaultValue={to} />
          </div>
          <Button type="submit">Apply Filter</Button>
          {!isSingleToday && (
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#202124] hover:bg-[#F7F8FA]"
            >
              Reset to Today
            </Link>
          )}
        </form>
      </FilterPanel>

      {/* Low Stock Alert */}
      {isLowStock && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-[#FFF9F1] px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2.5 text-[#D97706]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              <strong>Low Stock Warning:</strong> Available stock is{" "}
              <strong>{formatKg(currentStockKg)}</strong> (below{" "}
              {formatKg(stockThreshold)} threshold).
            </span>
          </div>
          <Link
            href="/purchases"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#790D26] hover:underline"
          >
            Record Purchase
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard
          label={isSingleToday ? "Today's Purchase" : "Period Purchase"}
          value={formatINR(periodPurchase)}
          icon={ShoppingBag}
        />
        <StatCard
          label={isSingleToday ? "Today's Sales" : "Period Sales"}
          value={formatINR(periodSales)}
          icon={ReceiptIndianRupee}
        />
        <StatCard
          label={isSingleToday ? "Received Today" : "Period Collections"}
          value={formatINR(periodCollection)}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Customer Receivable"
          value={formatINR(totalReceivable)}
          icon={Clock}
          tone="danger"
        />
        <StatCard
          label="Supplier Payable"
          value={formatINR(totalPayable)}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Current Stock"
          value={formatKg(currentStockKg)}
          icon={Boxes}
          tone={isLowStock ? "warning" : "success"}
        />
        <StatCard
          label="Latest Purchase Rate"
          value={todayRate !== null ? `${formatINR(todayRate)}/Kg` : "Not Set"}
          icon={IndianRupee}
          tone="burgundy"
          highlight
          className="col-span-2 lg:col-span-3"
        />
      </div>

      {/* Quick Operations */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            <TrendingUp className="h-4 w-4 text-[#790D26]" />
            Quick Operations
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Link
            href="/purchases"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#790D26] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#57091C]"
          >
            <Plus className="h-4 w-4" />
            Add Purchase
          </Link>
          <Link
            href="/sales"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#790D26]/25 bg-[#FFF9F1] px-3 py-2.5 text-sm font-semibold text-[#790D26] hover:bg-[#F7ECD9]"
          >
            <Plus className="h-4 w-4" />
            Add Sale
          </Link>
          <Link
            href="/payments"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm font-semibold text-[#202124] hover:bg-[#F7F8FA]"
          >
            Record Payment
          </Link>
          <Link
            href="/profit-loss"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm font-semibold text-[#202124] hover:bg-[#F7F8FA]"
          >
            Profit &amp; Loss
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
