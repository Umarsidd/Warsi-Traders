"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Boxes, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR, formatKg } from "@/lib/utils";
import type { InventoryBatch, StockMovement } from "@/types/database";
import { recordStockAdjustmentAction } from "./actions";

interface InventoryClientProps {
  batches: InventoryBatch[];
  movements: StockMovement[];
  today: string;
}

export function InventoryClient({ batches, movements, today }: InventoryClientProps) {
  const [showAdjust, setShowAdjust] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeBatches = batches.filter((b) => Number(b.remaining_quantity_kg) > 0);
  const totalStockKg = activeBatches.reduce(
    (sum, b) => sum + Number(b.remaining_quantity_kg),
    0
  );
  const totalStockValue = activeBatches.reduce(
    (sum, b) => sum + Number(b.remaining_quantity_kg) * Number(b.landed_cost_per_kg),
    0
  );

  function handleAdjust(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await recordStockAdjustmentAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Adjustment saved." });
        setShowAdjust(false);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to adjust stock." });
      }
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Inventory / Stock (FIFO)
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Active FIFO lots, landed cost valuation, wastage, and stock movement log
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => setShowAdjust((v) => !v)}
          disabled={batches.length === 0}
        >
          <Wrench className="h-4 w-4" />
          Record Wastage / Adjustment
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-stone-500">Available Stock</p>
            <p className="mt-1 text-lg font-extrabold text-stone-900 tabular-nums sm:text-2xl">
              {formatKg(totalStockKg)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-stone-500">Stock Valuation</p>
            <p className="mt-1 text-lg font-extrabold text-[#15803D] tabular-nums sm:text-2xl">
              {formatINR(totalStockValue)}
            </p>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-stone-500">Active FIFO Lots</p>
            <p className="mt-1 text-lg font-extrabold text-[#790D26] tabular-nums sm:text-2xl">
              {activeBatches.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {showAdjust && (
        <Card className="border-amber-300 bg-[#FFF9F1]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4" />
              Wastage / Damaged / Manual Adjustment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={handleAdjust} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Batch *</label>
                <Select name="batch_id" required defaultValue="">
                  <option value="" disabled>
                    Select batch...
                  </option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.batch_code} ({formatKg(b.remaining_quantity_kg)} left)
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Type *</label>
                <Select name="movement_type" defaultValue="wastage">
                  <option value="wastage">Wastage / Mortality (deduct)</option>
                  <option value="damaged">Damaged (deduct)</option>
                  <option value="adjustment">Manual Adjustment (+/- Kg)</option>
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
                  required
                  placeholder="e.g. 5.5"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Date *</label>
                <Input name="movement_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">
                  Reason / Notes *
                </label>
                <Input
                  name="notes"
                  required
                  placeholder="e.g. Heat mortality in crate #2"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowAdjust(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Apply Adjustment"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-[#790D26]" />
            Inventory Batches (FIFO Queue)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No inventory batches yet. Record a purchase to create a batch.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-900">{b.batch_code}</span>
                      <Badge variant={b.is_exhausted ? "default" : "success"}>
                        {b.is_exhausted ? "Exhausted" : "Active"}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      Received {formatDateIN(b.received_date)} • Landed{" "}
                      {formatINR(b.landed_cost_per_kg)}/Kg
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-extrabold text-stone-900">
                      {formatKg(b.remaining_quantity_kg)}
                    </p>
                    <p className="text-xs text-stone-400">
                      of {formatKg(b.initial_quantity_kg)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Recent Stock Movements</CardTitle>
        </CardHeader>
        <CardContent>
          {movements.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No stock movements recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {movements.map((m) => {
                const qty = Number(m.quantity_kg);
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={qty >= 0 ? "success" : "warning"}>
                          {m.movement_type}
                        </Badge>
                        <span className="text-xs text-stone-500">
                          {formatDateIN(m.movement_date)}
                        </span>
                      </div>
                      {m.notes && (
                        <p className="mt-0.5 text-xs text-stone-600">{m.notes}</p>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <p
                        className={`font-bold ${
                          qty >= 0 ? "text-[#15803D]" : "text-[#DC2626]"
                        }`}
                      >
                        {qty >= 0 ? `+${formatKg(qty)}` : formatKg(qty)}
                      </p>
                      <p className="text-xs text-stone-500">
                        {formatINR(m.total_cost)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
