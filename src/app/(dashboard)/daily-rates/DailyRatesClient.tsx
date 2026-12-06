"use client";

import { useState, useTransition } from "react";
import { IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateIN, formatINR } from "@/lib/utils";
import type { DailyRate } from "@/types/database";
import { saveDailyRateAction } from "./actions";

interface DailyRatesClientProps {
  rates: DailyRate[];
  today: string;
}

export function DailyRatesClient({ rates, today }: DailyRatesClientProps) {
  const todayRate = rates.find((r) => r.rate_date === today);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveDailyRateAction(formData);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Saved." }
          : { type: "err", text: res.error ?? "Failed to save rate." }
      );
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
          Daily Purchase Rate
        </h2>
        <p className="text-xs text-stone-500 sm:text-sm">
          Set today&apos;s live broiler purchase rate per Kg (auto-used in Sales)
        </p>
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

      <Card className="border-[#790D26]/20 bg-[#FFF9F1]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[#790D26]">
            <IndianRupee className="h-5 w-5" />
            Set / Update Daily Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">Date *</label>
              <Input name="rate_date" type="date" required defaultValue={today} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">
                Purchase Rate (₹ / Kg) *
              </label>
              <Input
                name="purchase_rate_per_kg"
                type="number"
                step="0.01"
                min="0.01"
                required
                defaultValue={todayRate?.purchase_rate_per_kg ?? ""}
                placeholder="e.g. 145.00"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">Notes</label>
              <Input
                name="notes"
                defaultValue={todayRate?.notes ?? ""}
                placeholder="Market note (optional)"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save Daily Rate"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Rate History</CardTitle>
        </CardHeader>
        <CardContent>
          {rates.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-500">
              No daily rates recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {rates.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-stone-900">
                      {formatDateIN(r.rate_date)}
                    </p>
                    {r.notes && <p className="text-xs text-stone-500">{r.notes}</p>}
                  </div>
                  <p className="text-base font-extrabold text-[#790D26] tabular-nums">
                    {formatINR(r.purchase_rate_per_kg)} / Kg
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
