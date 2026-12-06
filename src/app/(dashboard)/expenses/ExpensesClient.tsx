"use client";

import { useMemo, useState, useTransition } from "react";
import { Edit2, Plus, Trash2, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Pagination } from "@/components/ui/Pagination";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import { formatDateIN, formatINR, roundMoney } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types/database";
import { deleteExpenseAction, saveExpenseAction } from "./actions";

export interface ExpenseWithCategory extends Expense {
  category_name: string;
}

interface ExpensesClientProps {
  expenses: ExpenseWithCategory[];
  categories: ExpenseCategory[];
  today: string;
}

const PAGE_SIZE = 15;

export function ExpensesClient({
  expenses,
  categories,
  today,
}: ExpensesClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ExpenseWithCategory | null>(null);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<ExpenseWithCategory | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (fromDate && e.expense_date < fromDate) return false;
      if (toDate && e.expense_date > toDate) return false;
      if (!q) return true;
      return (
        e.expense_number.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.category_name.toLowerCase().includes(q)
      );
    });
  }, [expenses, search, fromDate, toDate]);

  const totalFiltered = roundMoney(
    filtered.reduce((sum, e) => sum + Number(e.amount), 0)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setEditing(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(expense: ExpenseWithCategory) {
    setEditing(expense);
    setFeedback(null);
    setShowForm(true);
  }

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveExpenseAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Expense saved." });
        setShowForm(false);
        setEditing(null);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to save expense." });
      }
    });
  }

  function handleConfirmDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    startTransition(async () => {
      const res = await deleteExpenseAction(target.id);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Deleted." }
          : { type: "err", text: res.error ?? "Failed to delete expense." }
      );
      setConfirmDelete(null);
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Expenses"
        subtitle={`Filtered total: ${formatINR(totalFiltered)}`}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Expenses" }]}
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {showForm && (
        <Card className="border-[#790D26]/25">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>
              {editing ? `Edit ${editing.expense_number}` : "Record Business Expense"}
            </CardTitle>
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
            <form
              key={editing?.id ?? "new-expense"}
              action={handleSubmit}
              className="grid gap-3 sm:grid-cols-2"
            >
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Date *</label>
                <Input
                  name="expense_date"
                  type="date"
                  required
                  defaultValue={editing?.expense_date ?? today}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Category *</label>
                <Select
                  name="category_id"
                  required
                  defaultValue={editing?.category_id ?? ""}
                >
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
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Description *
                </label>
                <Input
                  name="description"
                  required
                  defaultValue={editing?.description ?? ""}
                  placeholder="e.g. Diesel for delivery van"
                />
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
                  defaultValue={editing?.amount ?? ""}
                  placeholder="e.g. 1200"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Payment Mode *
                </label>
                <Select
                  name="payment_mode"
                  defaultValue={editing?.payment_mode ?? "cash"}
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editing?.notes ?? ""}
                  placeholder="Optional remarks"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : editing ? "Update Expense" : "Save Expense"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <FilterPanel>
        <div className="grid gap-3 sm:grid-cols-4">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search expense #, description, category..."
            className="sm:col-span-2"
          />
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
          />
        </div>
      </FilterPanel>

      {paged.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No expenses found"
          description="Record a business expense or adjust your search/date filters."
        />
      ) : (
        <div className="space-y-3">
          {paged.map((e) => (
            <Card key={e.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#790D26]">
                      {e.expense_number}
                    </span>
                    <Badge variant="cream">{e.category_name}</Badge>
                    <Badge variant="neutral">{e.payment_mode}</Badge>
                  </div>
                  <p className="text-sm font-bold text-[#202124]">{e.description}</p>
                  <p className="text-xs text-[#6B7280]">
                    {formatDateIN(e.expense_date)}
                    {e.notes ? ` • ${e.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-base font-extrabold text-[#DC2626] tabular-nums">
                    {formatINR(e.amount)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(e)}
                    aria-label={`Edit ${e.expense_number}`}
                    title="Edit Expense"
                  >
                    <Edit2 className="h-4 w-4 text-[#6B7280]" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() => setConfirmDelete(e)}
                    aria-label={`Delete ${e.expense_number}`}
                    title="Delete Expense"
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
        title="Delete Expense?"
        description={`Are you sure you want to delete expense ${confirmDelete?.expense_number}?`}
        confirmLabel="Delete Expense"
      />
    </div>
  );
}
