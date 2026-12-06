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
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR, formatKg } from "@/lib/utils";

export default async function DashboardPage() {
  const configured = isSupabaseConfigured();

  let todayPurchase = 0;
  let todaySales = 0;
  let todayCollection = 0;
  let totalOutstanding = 0;
  let currentStockKg = 0;
  let todayRate: number | null = null;

  if (configured) {
    const supabase = await createClient();
    const today = new Date().toISOString().slice(0, 10);

    const [
      purchasesRes,
      salesRes,
      allDueSalesRes,
      paymentsRes,
      batchesRes,
      rateRes,
    ] = await Promise.all([
      supabase
        .from("purchases")
        .select("grand_total, due_amount")
        .eq("purchase_date", today)
        .is("deleted_at", null),
      supabase
        .from("sales")
        .select("total_sale_amount, due_amount")
        .eq("sale_date", today)
        .is("deleted_at", null),
      supabase
        .from("sales")
        .select("due_amount")
        .is("deleted_at", null)
        .gt("due_amount", 0),
      supabase
        .from("payments")
        .select("amount, party_type")
        .eq("payment_date", today)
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
    ]);

    todayPurchase = (purchasesRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.grand_total ?? 0),
      0
    );
    todaySales = (salesRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.total_sale_amount ?? 0),
      0
    );
    todayCollection = (paymentsRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.amount ?? 0),
      0
    );
    totalOutstanding = (allDueSalesRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.due_amount ?? 0),
      0
    );
    currentStockKg = (batchesRes.data ?? []).reduce(
      (sum, row) => sum + Number(row.remaining_quantity_kg ?? 0),
      0
    );
    todayRate = rateRes.data ? Number(rateRes.data.purchase_rate_per_kg) : null;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Business Overview
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Warsi Traders • Live database summary
          </p>
        </div>
        <Badge variant="cream" className="px-3 py-1 text-xs">
          {new Intl.DateTimeFormat("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).format(new Date())}
        </Badge>
      </div>

      {/* Supabase Setup Notice (only shown before .env.local is configured) */}
      {!configured && (
        <Card className="border-amber-300 bg-[#FFF9F1]">
          <CardContent className="flex items-start gap-3 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
            <div className="space-y-1 text-sm">
              <p className="font-bold text-stone-900">
                Connect Supabase to Activate Live Data
              </p>
              <p className="text-stone-600">
                Phase 1 UI &amp; schema are ready. Copy{" "}
                <code className="rounded bg-stone-200/70 px-1.5 py-0.5 text-xs">
                  .env.example
                </code>{" "}
                to{" "}
                <code className="rounded bg-stone-200/70 px-1.5 py-0.5 text-xs">
                  .env.local
                </code>{" "}
                with your Supabase credentials and run the SQL migrations in{" "}
                <code className="rounded bg-stone-200/70 px-1.5 py-0.5 text-xs">
                  supabase/migrations/
                </code>
                .
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2-Column Mobile Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Today&apos;s Purchase
              </span>
              <ShoppingBag className="h-4 w-4 text-[#790D26]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatINR(todayPurchase)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Today&apos;s Sales
              </span>
              <ReceiptIndianRupee className="h-4 w-4 text-[#790D26]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatINR(todaySales)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Received Today
              </span>
              <Wallet className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-[#15803D] tabular-nums sm:text-2xl">
              {formatINR(todayCollection)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Total Due (Receivable)
              </span>
              <Clock className="h-4 w-4 text-[#DC2626]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-[#DC2626] tabular-nums sm:text-2xl">
              {formatINR(totalOutstanding)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Current Stock
              </span>
              <Boxes className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatKg(currentStockKg)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[#FFF9F1] border-[#790D26]/20">
          <CardContent className="p-3.5 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#790D26]">
                Today&apos;s Rate
              </span>
              <IndianRupee className="h-4 w-4 text-[#790D26]" />
            </div>
            <p className="mt-2 text-lg font-extrabold text-[#790D26] tabular-nums sm:text-2xl">
              {todayRate !== null ? `${formatINR(todayRate)}/Kg` : "Not Set"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wider text-stone-500">
            <TrendingUp className="h-4 w-4 text-[#790D26]" />
            Quick Operations
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Link
            href="/purchases"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#790D26] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#5E0A1D]"
          >
            <Plus className="h-4 w-4" />
            Add Purchase
          </Link>
          <Link
            href="/sales"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FFF9F1] border border-[#790D26]/25 px-3 py-2.5 text-sm font-semibold text-[#790D26] hover:bg-[#F7ECD9]"
          >
            <Plus className="h-4 w-4" />
            Add Sale
          </Link>
          <Link
            href="/customers"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
          >
            Customers
          </Link>
          <Link
            href="/suppliers"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
          >
            Suppliers
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
