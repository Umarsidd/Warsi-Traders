"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Printer, ShoppingBag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Pagination } from "@/components/ui/Pagination";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import { PrintDocumentModal } from "@/components/print/PrintDocumentModal";
import { PurchaseReceiptDocument } from "@/components/print/DocumentTemplates";
import { formatDateIN, formatINR, formatKg, roundMoney } from "@/lib/utils";
import type { BusinessSettings, Purchase, Supplier } from "@/types/database";
import { createPurchaseAction, deletePurchaseAction } from "./actions";

export interface PurchaseWithSupplier extends Purchase {
  supplier_name: string;
}

interface PurchasesClientProps {
  purchases: PurchaseWithSupplier[];
  suppliers: Supplier[];
  today: string;
  latestRate: number | null;
  settings: Partial<BusinessSettings> | null;
}

const PAGE_SIZE = 15;

export function PurchasesClient({
  purchases,
  suppliers,
  today,
  latestRate,
  settings,
}: PurchasesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "partial" | "unpaid">("all");
  const [page, setPage] = useState(1);
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState(latestRate ? String(latestRate) : "");
  const [transport, setTransport] = useState("0");
  const [loading, setLoading] = useState("0");
  const [other, setOther] = useState("0");
  const [confirmDelete, setConfirmDelete] = useState<PurchaseWithSupplier | null>(null);
  const [printingPurchase, setPrintingPurchase] = useState<PurchaseWithSupplier | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter((p) => {
      if (statusFilter !== "all" && p.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.purchase_number.toLowerCase().includes(q) ||
        p.supplier_name.toLowerCase().includes(q) ||
        (p.invoice_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [purchases, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const preview = useMemo(() => {
    const q = parseFloat(qty) || 0;
    const r = parseFloat(rate) || 0;
    const t = parseFloat(transport) || 0;
    const l = parseFloat(loading) || 0;
    const o = parseFloat(other) || 0;
    const base = roundMoney(q * r);
    const grand = roundMoney(base + t + l + o);
    const landed = q > 0 ? grand / q : 0;
    return { base, grand, landed };
  }, [qty, rate, transport, loading, other]);

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createPurchaseAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Purchase recorded." });
        setShowForm(false);
        setQty("");
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to record purchase." });
      }
    });
  }

  function handleConfirmDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    startTransition(async () => {
      const res = await deletePurchaseAction(target.id);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Deleted." }
          : { type: "err", text: res.error ?? "Could not delete purchase." }
      );
      setConfirmDelete(null);
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Purchases (Inward)"
        subtitle="Record farm inward lots; automatically creates FIFO inventory batches"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Purchases" }]}
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            New Purchase
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {showForm && (
        <Card className="border-[#790D26]/25">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Record Inward Purchase</CardTitle>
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
                <Input name="purchase_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Supplier *</label>
                <Select name="supplier_id" required defaultValue="">
                  <option value="" disabled>
                    Select supplier...
                  </option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.company_name} ({s.supplier_code})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Quantity (Kg) *
                </label>
                <Input
                  name="total_quantity_kg"
                  type="number"
                  step="0.001"
                  min="0.001"
                  inputMode="decimal"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Rate / Kg (₹) *
                </label>
                <Input
                  name="rate_per_kg"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  required
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  placeholder="e.g. 140"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Supplier Invoice #
                </label>
                <Input name="invoice_number" placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Transport Charges (₹)
                </label>
                <Input
                  name="transport_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Loading Charges (₹)
                </label>
                <Input
                  name="loading_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={loading}
                  onChange={(e) => setLoading(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Other Charges (₹)
                </label>
                <Input
                  name="other_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Paid Now (₹)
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

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#790D26]/20 bg-[#FFF9F1] p-3 text-sm">
                <span>
                  Base: <strong>{formatINR(preview.base)}</strong>
                </span>
                <span>
                  Grand Total:{" "}
                  <strong className="text-[#790D26]">{formatINR(preview.grand)}</strong>
                </span>
                <span>
                  Landed Cost: <strong>{formatINR(preview.landed)}/Kg</strong>
                </span>
              </div>

              <div className="flex justify-end gap-2 sm:col-span-3">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Save Purchase"}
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
            placeholder="Search purchase #, supplier, or invoice #..."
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
          icon={ShoppingBag}
          title="No purchases found"
          description="Record an inward purchase or adjust your search filters."
        />
      ) : (
        <div className="space-y-3">
          {paged.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {p.purchase_number}
                    </span>
                    <span className="text-xs text-[#6B7280]">•</span>
                    <span className="text-xs text-[#6B7280]">
                      {formatDateIN(p.purchase_date)}
                    </span>
                    <StatusBadge status={p.payment_status} />
                  </div>
                  <p className="text-sm font-bold text-[#202124]">{p.supplier_name}</p>
                  <p className="text-xs text-[#6B7280]">
                    {formatKg(p.total_quantity_kg)} @ {formatINR(p.rate_per_kg)}/Kg
                    {p.invoice_number ? ` • Inv: ${p.invoice_number}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="text-right tabular-nums">
                    <p className="text-base font-extrabold text-[#202124]">
                      {formatINR(p.grand_total)}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Due: {formatINR(p.due_amount)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setPrintingPurchase(p)}
                    aria-label={`Print ${p.purchase_number}`}
                    title="Print Purchase Receipt"
                  >
                    <Printer className="h-4 w-4 text-[#790D26]" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() => setConfirmDelete(p)}
                    aria-label={`Delete ${p.purchase_number}`}
                    title="Delete Purchase"
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" />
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

      <ConfirmationDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={isPending}
        title="Delete Purchase?"
        description={`Delete purchase ${confirmDelete?.purchase_number}? This is only allowed if no stock from this batch has been sold or adjusted.`}
        confirmLabel="Delete Purchase"
      />

      <PrintDocumentModal
        open={Boolean(printingPurchase)}
        onClose={() => setPrintingPurchase(null)}
        title={`Purchase Receipt — ${printingPurchase?.purchase_number ?? ""}`}
        defaultLayout={settings?.print_layout ?? "a4"}
      >
        {(layout) =>
          printingPurchase ? (
            <PurchaseReceiptDocument
              purchase={printingPurchase}
              supplierName={printingPurchase.supplier_name}
              settings={settings}
              layout={layout}
            />
          ) : null
        }
      </PrintDocumentModal>
    </div>
  );
}
