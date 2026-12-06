"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Printer, ReceiptIndianRupee, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import { PrintDocumentModal } from "@/components/print/PrintDocumentModal";
import { SaleReceiptDocument } from "@/components/print/DocumentTemplates";
import { formatDateIN, formatINR, formatKg, roundMoney } from "@/lib/utils";
import type { BusinessSettings, Customer, Sale } from "@/types/database";
import { createSaleAction } from "./actions";

export interface SaleWithCustomer extends Sale {
  customer_name: string;
}

interface SalesClientProps {
  sales: SaleWithCustomer[];
  customers: Customer[];
  today: string;
  latestRate: number | null;
  availableStockKg: number;
  allowNegativeStockOverride: boolean;
  settings: Partial<BusinessSettings> | null;
}

const PAGE_SIZE = 15;

export function SalesClient({
  sales,
  customers,
  today,
  latestRate,
  availableStockKg,
  allowNegativeStockOverride,
  settings,
}: SalesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "partial" | "unpaid">("all");
  const [page, setPage] = useState(1);
  const [customerId, setCustomerId] = useState("");
  const [qty, setQty] = useState("");
  const [costRate, setCostRate] = useState(latestRate ? String(latestRate) : "");
  const [sellingPct, setSellingPct] = useState(
    String(settings?.default_selling_pct ?? 10)
  );
  const [printingSale, setPrintingSale] = useState<SaleWithCustomer | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (statusFilter !== "all" && s.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.receipt_number.toLowerCase().includes(q) ||
        s.customer_name.toLowerCase().includes(q)
      );
    });
  }, [sales, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleCustomerChange(id: string) {
    setCustomerId(id);
    const c = customers.find((item) => item.id === id);
    if (c) {
      setSellingPct(String(c.default_selling_pct));
    }
  }

  const preview = useMemo(() => {
    const q = parseFloat(qty) || 0;
    const c = parseFloat(costRate) || 0;
    const p = parseFloat(sellingPct) || 0;
    const sellRate = roundMoney(c * (1 + p / 100));
    const total = roundMoney(q * sellRate);
    return { sellRate, total };
  }, [qty, costRate, sellingPct]);

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createSaleAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Sale recorded." });
        setShowForm(false);
        setQty("");
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to record sale." });
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Sales / Transactions"
        subtitle={`Available Stock: ${formatKg(availableStockKg)} • FIFO COGS auto-calculated`}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Sales" }]}
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            New Sale
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {showForm && (
        <Card className="border-[#790D26]/25">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>New Customer Sale</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowForm(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form action={handleSubmit} className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Date *</label>
                <Input name="sale_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Customer *</label>
                <Select
                  name="customer_id"
                  required
                  value={customerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                >
                  <option value="" disabled>
                    Select customer...
                  </option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.default_selling_pct}% markup)
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Quantity (Kg) *
                </label>
                <Input
                  name="quantity_kg"
                  type="number"
                  step="0.001"
                  min="0.001"
                  inputMode="decimal"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Purchase Cost / Kg (₹) *
                </label>
                <Input
                  name="purchase_cost_per_kg"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  required
                  value={costRate}
                  onChange={(e) => setCostRate(e.target.value)}
                  placeholder="Daily rate"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Selling % (Markup) *
                </label>
                <Input
                  name="selling_percentage"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  required
                  value={sellingPct}
                  onChange={(e) => setSellingPct(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Received Now (₹)
                </label>
                <Input
                  name="paid_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  defaultValue="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Payment Mode
                </label>
                <Select name="payment_mode" defaultValue="cash">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Notes</label>
                <Input name="notes" placeholder="Optional" />
              </div>

              {allowNegativeStockOverride && (
                <div className="grid items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:col-span-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                    <input
                      type="checkbox"
                      name="negative_stock_override"
                      className="h-4 w-4 rounded border-stone-300"
                    />
                    Allow Negative Stock Override
                  </label>
                  <Input
                    name="override_reason"
                    placeholder="Override reason (required if stock is short)"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#790D26]/20 bg-[#FFF9F1] p-3 text-sm sm:col-span-3">
                <span>
                  Selling Rate: <strong>{formatINR(preview.sellRate)}/Kg</strong>
                </span>
                <span>
                  Bill Total:{" "}
                  <strong className="text-[#790D26]">{formatINR(preview.total)}</strong>
                </span>
              </div>

              <div className="flex justify-end gap-2 sm:col-span-3">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Save Sale"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <FilterPanel>
        <div className="grid gap-3 sm:grid-cols-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search receipt # or customer..."
            className="sm:col-span-2"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as "all" | "paid" | "partial" | "unpaid"
              );
              setPage(1);
            }}
          >
            <option value="all">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </Select>
        </div>
      </FilterPanel>

      {paged.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No sales found"
          description="Record a customer sale or adjust your search filters."
        />
      ) : (
        <div className="space-y-3">
          {paged.map((s) => (
            <Card key={s.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {s.receipt_number}
                    </span>
                    <span className="text-xs text-[#6B7280]">•</span>
                    <span className="text-xs text-[#6B7280]">
                      {formatDateIN(s.sale_date)}
                    </span>
                    <StatusBadge status={s.payment_status} />
                  </div>
                  <p className="text-sm font-bold text-[#202124]">{s.customer_name}</p>
                  <p className="text-xs text-[#6B7280]">
                    {formatKg(s.quantity_kg)} @ {formatINR(s.selling_rate_per_kg)}/Kg (
                    {Number(s.selling_percentage).toFixed(2)}% markup) • FIFO COGS{" "}
                    {formatINR(s.fifo_cogs_amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="text-right tabular-nums">
                    <p className="text-base font-extrabold text-[#202124]">
                      {formatINR(s.total_sale_amount)}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Due: {formatINR(s.due_amount)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setPrintingSale(s)}
                    aria-label={`Print ${s.receipt_number}`}
                    title="Print Sale Receipt"
                  >
                    <Printer className="h-4 w-4 text-[#790D26]" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      <PrintDocumentModal
        open={Boolean(printingSale)}
        onClose={() => setPrintingSale(null)}
        title={`Sale Receipt — ${printingSale?.receipt_number ?? ""}`}
        defaultLayout={settings?.print_layout ?? "a4"}
      >
        {(layout) =>
          printingSale ? (
            <SaleReceiptDocument
              sale={printingSale}
              customerName={printingSale.customer_name}
              settings={settings}
              layout={layout}
            />
          ) : null
        }
      </PrintDocumentModal>
    </div>
  );
}
