"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types/database";
import { createExpenseAction, deleteExpenseAction } from "./actions";

export interface ExpenseWithCategory extends Expense {
  category_name: string;
}

interface ExpensesClientProps {
  expenses: ExpenseWithCategory[];
  categories: ExpenseCategory[];
  today: string;
}

export function ExpensesClient({
  expenses,
  categories,
  today,
}: ExpensesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await createExpenseAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Expense recorded." });
        setShowForm(false);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to record expense." });
      }
    });
  }

  function handleDelete(e: ExpenseWithCategory) {
    if (!window.confirm(`Delete expense ${e.expense_number}?`)) return;
    startTransition(async () => {
      const res = await deleteExpenseAction(e.id);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Deleted." }
          : { type: "err", text: res.error ?? "Failed to delete expense." }
      );
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Expenses
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Total recorded: <strong>{formatINR(totalExpenses)}</strong>
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          Add Expense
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
            <CardTitle>Record Business Expense</CardTitle>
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
                <label className="text-xs font-semibold text-stone-600">Date *</label>
                <Input name="expense_date" type="date" required defaultValue={today} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Category *</label>
                <Select name="category_id" required defaultValue="">
                  <option value="" disabled>
                    Select category...
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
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
                  placeholder="e.g. 500"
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
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">
                  Description *
                </label>
                <Input
                  name="description"
                  required
                  placeholder="e.g. Diesel for tempo delivery"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Notes</label>
                <Input name="notes" placeholder="Optional" />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : "Save Expense"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {expenses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Wallet className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">No expenses recorded</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {expenses.map((e) => (
            <Card key={e.id}>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {e.expense_number}
                    </span>
                    <Badge variant="cream">{e.category_name}</Badge>
                    <Badge variant="default">{e.payment_mode}</Badge>
                  </div>
                  <p className="text-sm font-bold text-stone-900">{e.description}</p>
                  <p className="text-xs text-stone-500">{formatDateIN(e.expense_date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-base font-extrabold text-[#DC2626] tabular-nums">
                    {formatINR(e.amount)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() => handleDelete(e)}
                    aria-label={`Delete ${e.expense_number}`}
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
