"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, ReceiptIndianRupee, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR, formatKg, roundMoney } from "@/lib/utils";
import type { Customer, Sale } from "@/types/database";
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
}

export function SalesClient({
  sales,
  customers,
  today,
  latestRate,
  availableStockKg,
  allowNegativeStockOverride,
}: SalesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [qty, setQty] = useState("");
  const [costRate, setCostRate] = useState(latestRate ? String(latestRate) : "");
  const [sellingPct, setSellingPct] = useState("10");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Sales / Transactions
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Available Stock: <strong>{formatKg(availableStockKg)}</strong> • FIFO COGS auto-calculated
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          New Sale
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
                <label className="text-xs font-semibold text-stone-600">Date *</label>
                <Input name="sale_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Customer *</label>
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
                <label className="text-xs font-semibold text-stone-600">
                  Quantity (Kg) *
                </label>
                <Input
                  name="quantity_kg"
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="e.g. 50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Purchase Cost / Kg (₹) *
                </label>
                <Input
                  name="purchase_cost_per_kg"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={costRate}
                  onChange={(e) => setCostRate(e.target.value)}
                  placeholder="Daily rate"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Selling % (Markup) *
                </label>
                <Input
                  name="selling_percentage"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={sellingPct}
                  onChange={(e) => setSellingPct(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Received Now (₹)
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

              {allowNegativeStockOverride && (
                <div className="sm:col-span-3 grid gap-2 sm:grid-cols-2 items-center rounded-xl border border-amber-200 bg-amber-50 p-3">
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

              <div className="sm:col-span-3 rounded-xl bg-[#FFF9F1] border border-[#790D26]/20 p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span>
                  Selling Rate: <strong>{formatINR(preview.sellRate)}/Kg</strong>
                </span>
                <span>
                  Bill Total:{" "}
                  <strong className="text-[#790D26]">{formatINR(preview.total)}</strong>
                </span>
              </div>

              <div className="sm:col-span-3 flex justify-end gap-2">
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

      {sales.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <ReceiptIndianRupee className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">No sales recorded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sales.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {s.receipt_number}
                    </span>
                    <span className="text-xs text-stone-400">•</span>
                    <span className="text-xs text-stone-500">
                      {formatDateIN(s.sale_date)}
                    </span>
                    <Badge
                      variant={
                        s.payment_status === "paid"
                          ? "success"
                          : s.payment_status === "partial"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {s.payment_status}
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-stone-900">{s.customer_name}</p>
                  <p className="text-xs text-stone-600">
                    {formatKg(s.quantity_kg)} @ {formatINR(s.selling_rate_per_kg)}/Kg (
                    {Number(s.selling_percentage).toFixed(2)}% markup) • FIFO COGS{" "}
                    {formatINR(s.fifo_cogs_amount)}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-base font-extrabold text-stone-900">
                    {formatINR(s.total_sale_amount)}
                  </p>
                  <p className="text-xs text-stone-500">
                    Due: {formatINR(s.due_amount)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
