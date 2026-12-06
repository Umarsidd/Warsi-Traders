"use client";

import { useState, useTransition } from "react";
import { CreditCard, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR } from "@/lib/utils";
import type { Customer, Payment, Supplier } from "@/types/database";
import { recordPaymentAction, reversePaymentAction } from "./actions";

export interface PaymentWithParty extends Payment {
  party_name: string;
}

interface PaymentsClientProps {
  payments: PaymentWithParty[];
  customers: Customer[];
  suppliers: Supplier[];
  today: string;
}

export function PaymentsClient({
  payments,
  customers,
  suppliers,
  today,
}: PaymentsClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [partyType, setPartyType] = useState<"customer" | "supplier">("customer");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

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

  function handleReverse(p: PaymentWithParty) {
    const reason = window.prompt(`Reason for reversing ${p.payment_number}:`);
    if (!reason) return;
    startTransition(async () => {
      const res = await reversePaymentAction(p.id, reason);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Reversed." }
          : { type: "err", text: res.error ?? "Failed to reverse payment." }
      );
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Payments &amp; Collections
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Record customer receipts &amp; supplier payouts; auto-allocates FIFO to open dues
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          Record Payment
        </Button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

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
                <label className="text-xs font-semibold text-stone-600">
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
                <label className="text-xs font-semibold text-stone-600">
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
                <label className="text-xs font-semibold text-stone-600">Date *</label>
                <Input name="payment_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Amount (₹) *
                </label>
                <Input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="e.g. 5000"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Mode *</label>
                <Select name="payment_mode" defaultValue="cash">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Reference / UTR #
                </label>
                <Input name="reference_number" placeholder="Optional UTR / ref" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Notes</label>
                <Input name="notes" placeholder="Optional notes" />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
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

      {payments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <CreditCard className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">No payments recorded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <Card key={p.id} className={p.is_reversed ? "opacity-60" : ""}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#790D26]">
                      {p.payment_number}
                    </span>
                    <Badge variant={p.party_type === "customer" ? "success" : "warning"}>
                      {p.party_type === "customer" ? "Collection" : "Payout"}
                    </Badge>
                    <Badge variant="default">{p.payment_mode}</Badge>
                    {p.is_reversed && <Badge variant="danger">Reversed</Badge>}
                  </div>
                  <p className="text-sm font-bold text-stone-900">{p.party_name}</p>
                  <p className="text-xs text-stone-500">
                    {formatDateIN(p.payment_date)}
                    {p.reference_number ? ` • Ref: ${p.reference_number}` : ""}
                    {p.reversal_reason ? ` • Reversed: ${p.reversal_reason}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p
                    className={`text-base font-extrabold tabular-nums ${
                      p.party_type === "customer" ? "text-[#15803D]" : "text-stone-900"
                    }`}
                  >
                    {formatINR(p.amount)}
                  </p>
                  {!p.is_reversed && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() => handleReverse(p)}
                      aria-label={`Reverse ${p.payment_number}`}
                    >
                      <RotateCcw className="h-4 w-4 text-amber-700" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
