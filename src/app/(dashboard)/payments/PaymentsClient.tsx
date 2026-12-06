"use client";

import { useMemo, useState, useTransition } from "react";
import { CreditCard, Plus, Printer, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import { PrintDocumentModal } from "@/components/print/PrintDocumentModal";
import { PaymentReceiptDocument } from "@/components/print/DocumentTemplates";
import { formatDateIN, formatINR } from "@/lib/utils";
import type { BusinessSettings, Customer, Payment, Supplier } from "@/types/database";
import { recordPaymentAction, reversePaymentAction } from "./actions";

export interface PaymentWithParty extends Payment {
  party_name: string;
}

interface PaymentsClientProps {
  payments: PaymentWithParty[];
  customers: Customer[];
  suppliers: Supplier[];
  today: string;
  settings: Partial<BusinessSettings> | null;
}

const PAGE_SIZE = 15;

export function PaymentsClient({
  payments,
  customers,
  suppliers,
  today,
  settings,
}: PaymentsClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState<"all" | "customer" | "supplier">("all");
  const [page, setPage] = useState(1);
  const [partyType, setPartyType] = useState<"customer" | "supplier">("customer");
  const [reversing, setReversing] = useState<PaymentWithParty | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [printingPayment, setPrintingPayment] = useState<PaymentWithParty | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (partyFilter !== "all" && p.party_type !== partyFilter) return false;
      if (!q) return true;
      return (
        p.payment_number.toLowerCase().includes(q) ||
        p.party_name.toLowerCase().includes(q) ||
        (p.reference_number ?? "").toLowerCase().includes(q)
      );
    });
  }, [payments, search, partyFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await recordPaymentAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Payment recorded." });
        setShowForm(false);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to record payment." });
      }
    });
  }

  function handleConfirmReverse(e: React.FormEvent) {
    e.preventDefault();
    if (!reversing) return;
    const target = reversing;
    startTransition(async () => {
      const res = await reversePaymentAction(target.id, reversalReason);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Reversed." }
          : { type: "err", text: res.error ?? "Failed to reverse payment." }
      );
      if (res.ok) {
        setReversing(null);
        setReversalReason("");
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Payments & Collections"
        subtitle="Record customer receipts & supplier payouts; auto-allocates FIFO to open dues"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Payments" }]}
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {showForm && (
        <Card className="border-[#790D26]/25">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Record Collection / Payout</CardTitle>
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
            <form action={handleSubmit} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Party Type *
                </label>
                <Select
                  name="party_type"
                  value={partyType}
                  onChange={(e) =>
                    setPartyType(e.target.value as "customer" | "supplier")
                  }
                >
                  <option value="customer">Customer (Collection In)</option>
                  <option value="supplier">Supplier (Payment Out)</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  {partyType === "customer" ? "Customer *" : "Supplier *"}
                </label>
                <Select name="party_id" required defaultValue="">
                  <option value="" disabled>
                    Select {partyType}...
                  </option>
                  {partyType === "customer"
                    ? customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.customer_code})
                        </option>
                      ))
                    : suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.company_name} ({s.supplier_code})
                        </option>
                      ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Date *</label>
                <Input name="payment_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Amount (₹) *
                </label>
                <Input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  required
                  placeholder="e.g. 5000"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Mode *</label>
                <Select name="payment_mode" defaultValue="cash">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Reference / UTR #
                </label>
                <Input name="reference_number" placeholder="Optional UTR / ref" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Payment Proof (JPG, PNG, PDF — max 5 MB)
                </label>
                <Input
                  name="proof_file"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Notes</label>
                <Input name="notes" placeholder="Optional notes" />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Save Payment"}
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
            placeholder="Search payment #, party, or UTR..."
            className="sm:col-span-2"
          />
          <Select
            value={partyFilter}
            onChange={(e) => {
              setPartyFilter(
                e.target.value as "all" | "customer" | "supplier"
              );
              setPage(1);
            }}
          >
            <option value="all">All Parties</option>
            <option value="customer">Customer Collections</option>
            <option value="supplier">Supplier Payouts</option>
          </Select>
        </div>
      </FilterPanel>

      {paged.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments found"
          description="Record a collection or payout, or clear your filters."
        />
      ) : (
        <div className="space-y-3">
          {paged.map((p) => (
            <Card key={p.id} className={p.is_reversed ? "opacity-60" : ""}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {p.payment_number}
                    </span>
                    <Badge variant={p.party_type === "customer" ? "success" : "warning"}>
                      {p.party_type === "customer" ? "Collection" : "Payout"}
                    </Badge>
                    <Badge variant="default">{p.payment_mode}</Badge>
                    {p.is_reversed && <Badge variant="danger">Reversed</Badge>}
                  </div>
                  <p className="text-sm font-bold text-[#202124]">{p.party_name}</p>
                  <p className="text-xs text-[#6B7280]">
                    {formatDateIN(p.payment_date)}
                    {p.reference_number ? ` • Ref: ${p.reference_number}` : ""}
                    {p.reversal_reason ? ` • Reversed: ${p.reversal_reason}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <p
                    className={`text-base font-extrabold tabular-nums ${
                      p.party_type === "customer" ? "text-[#15803D]" : "text-[#202124]"
                    }`}
                  >
                    {formatINR(p.amount)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setPrintingPayment(p)}
                    aria-label={`Print ${p.payment_number}`}
                    title="Print Payment Receipt"
                  >
                    <Printer className="h-4 w-4 text-[#790D26]" />
                  </Button>
                  {!p.is_reversed && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() => {
                        setReversing(p);
                        setReversalReason("");
                      }}
                      aria-label={`Reverse ${p.payment_number}`}
                      title="Reverse Payment"
                    >
                      <RotateCcw className="h-4 w-4 text-[#D97706]" />
                    </Button>
                  )}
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

      <Modal
        open={Boolean(reversing)}
        onClose={() => setReversing(null)}
        title={`Reverse ${reversing?.payment_number ?? "Payment"}`}
        subtitle="Restores open invoice/purchase balances"
        maxWidth="sm"
      >
        <form onSubmit={handleConfirmReverse} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">
              Reversal Reason *
            </label>
            <Input
              required
              minLength={2}
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="e.g. Cheque bounced / wrong entry"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReversing(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={isPending}>
              {isPending ? "Reversing..." : "Confirm Reversal"}
            </Button>
          </div>
        </form>
      </Modal>

      <PrintDocumentModal
        open={Boolean(printingPayment)}
        onClose={() => setPrintingPayment(null)}
        title={`Payment Receipt — ${printingPayment?.payment_number ?? ""}`}
        defaultLayout={settings?.print_layout ?? "a4"}
      >
        {(layout) =>
          printingPayment ? (
            <PaymentReceiptDocument
              payment={printingPayment}
              partyName={printingPayment.party_name}
              settings={settings}
              layout={layout}
            />
          ) : null
        }
      </PrintDocumentModal>
    </div>
  );
}
