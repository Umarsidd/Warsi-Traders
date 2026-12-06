"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR, formatKg, roundMoney } from "@/lib/utils";
import type { Purchase, Supplier } from "@/types/database";
import { createPurchaseAction, deletePurchaseAction } from "./actions";

export interface PurchaseWithSupplier extends Purchase {
  supplier_name: string;
}

interface PurchasesClientProps {
  purchases: PurchaseWithSupplier[];
  suppliers: Supplier[];
  today: string;
  latestRate: number | null;
}

export function PurchasesClient({
  purchases,
  suppliers,
  today,
  latestRate,
}: PurchasesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState(latestRate ? String(latestRate) : "");
  const [transport, setTransport] = useState("0");
  const [loading, setLoading] = useState("0");
  const [other, setOther] = useState("0");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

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

  function handleDelete(p: PurchaseWithSupplier) {
    if (!window.confirm(`Delete purchase ${p.purchase_number}?`)) return;
    startTransition(async () => {
      const res = await deletePurchaseAction(p.id);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Deleted." }
          : { type: "err", text: res.error ?? "Could not delete purchase." }
      );
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Purchases (Inward)
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Record farm inward lots; automatically creates FIFO inventory batches
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          New Purchase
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
                <label className="text-xs font-semibold text-stone-600">Date *</label>
                <Input name="purchase_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Supplier *</label>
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
                <label className="text-xs font-semibold text-stone-600">
                  Quantity (Kg) *
                </label>
                <Input
                  name="total_quantity_kg"
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Rate / Kg (₹) *
                </label>
                <Input
                  name="rate_per_kg"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  placeholder="e.g. 140"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Supplier Invoice #
                </label>
                <Input name="invoice_number" placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Transport Charges (₹)
                </label>
                <Input
                  name="transport_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Loading Charges (₹)
                </label>
                <Input
                  name="loading_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  value={loading}
                  onChange={(e) => setLoading(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Other Charges (₹)
                </label>
                <Input
                  name="other_charges"
                  type="number"
                  step="0.01"
                  min="0"
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Paid Now (₹)
                </label>
                <Input
                  name="paid_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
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
                <label className="text-xs font-semibold text-stone-600">Notes</label>
                <Input name="notes" placeholder="Optional" />
              </div>

              <div className="sm:col-span-3 rounded-xl bg-[#FFF9F1] border border-[#790D26]/20 p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span>
                  Base: <strong>{formatINR(preview.base)}</strong>
                </span>
                <span>
                  Grand Total: <strong className="text-[#790D26]">{formatINR(preview.grand)}</strong>
                </span>
                <span>
                  Landed Cost: <strong>{formatINR(preview.landed)}/Kg</strong>
                </span>
              </div>

              <div className="sm:col-span-3 flex justify-end gap-2">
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

      {purchases.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <ShoppingBag className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">No purchases recorded</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {purchases.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {p.purchase_number}
                    </span>
                    <span className="text-xs text-stone-400">•</span>
                    <span className="text-xs text-stone-500">
                      {formatDateIN(p.purchase_date)}
                    </span>
                    <Badge
                      variant={
                        p.payment_status === "paid"
                          ? "success"
                          : p.payment_status === "partial"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {p.payment_status}
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-stone-900">{p.supplier_name}</p>
                  <p className="text-xs text-stone-600">
                    {formatKg(p.total_quantity_kg)} @ {formatINR(p.rate_per_kg)}/Kg
                    {p.invoice_number ? ` • Inv: ${p.invoice_number}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-base font-extrabold text-stone-900 tabular-nums">
                      {formatINR(p.grand_total)}
                    </p>
                    <p className="text-xs text-stone-500 tabular-nums">
                      Due: {formatINR(p.due_amount)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() => handleDelete(p)}
                    aria-label={`Delete ${p.purchase_number}`}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
