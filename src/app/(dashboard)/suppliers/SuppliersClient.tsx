"use client";

import { useState, useTransition } from "react";
import { Building2, Edit2, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type { Supplier } from "@/types/database";
import { saveSupplierAction, toggleSupplierStatusAction } from "./actions";

interface SuppliersClientProps {
  suppliers: Supplier[];
}

export function SuppliersClient({ suppliers }: SuppliersClientProps) {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.company_name.toLowerCase().includes(q) ||
      s.supplier_code.toLowerCase().includes(q) ||
      s.mobile.toLowerCase().includes(q) ||
      (s.contact_person ?? "").toLowerCase().includes(q)
    );
  });

  function openNew() {
    setEditing(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(supplier: Supplier) {
    setEditing(supplier);
    setFeedback(null);
    setShowForm(true);
  }

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveSupplierAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Saved." });
        setShowForm(false);
        setEditing(null);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to save supplier." });
      }
    });
  }

  function handleToggle(s: Supplier) {
    const next = s.status === "active" ? "inactive" : "active";
    startTransition(async () => {
      const res = await toggleSupplierStatusAction(s.id, next);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Updated." }
          : { type: "err", text: res.error ?? "Failed to update status." }
      );
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Suppliers / Companies
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Manage poultry farm suppliers, contacts, GSTIN, and opening balances
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add Supplier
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
            <CardTitle>{editing ? `Edit ${editing.company_name}` : "New Supplier"}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form action={handleSubmit} className="grid gap-3 sm:grid-cols-2">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Company Name *
                </label>
                <Input
                  name="company_name"
                  required
                  defaultValue={editing?.company_name ?? ""}
                  placeholder="e.g. Al-Noor Poultry Farms"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Contact Person
                </label>
                <Input
                  name="contact_person"
                  defaultValue={editing?.contact_person ?? ""}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Mobile Number *
                </label>
                <Input
                  name="mobile"
                  required
                  defaultValue={editing?.mobile ?? ""}
                  placeholder="10-digit mobile"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">
                  Opening Balance (₹)
                </label>
                <Input
                  name="opening_balance"
                  type="number"
                  step="0.01"
                  defaultValue={editing?.opening_balance ?? 0}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">GSTIN</label>
                <Input
                  name="gstin"
                  defaultValue={editing?.gstin ?? ""}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-600">Status</label>
                <Select name="status" defaultValue={editing?.status ?? "active"}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Address</label>
                <Input
                  name="address"
                  defaultValue={editing?.address ?? ""}
                  placeholder="Farm / office address"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-stone-600">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editing?.notes ?? ""}
                  placeholder="Optional notes"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Saving..." : editing ? "Update Supplier" : "Save Supplier"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by company, code, contact, or mobile..."
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Building2 className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">No suppliers found</p>
            <p className="text-xs text-stone-400">
              Add your first poultry supplier to record inward purchases.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#790D26]">
                      {s.supplier_code}
                    </p>
                    <h3 className="text-base font-bold text-stone-900">
                      {s.company_name}
                    </h3>
                    {s.contact_person && (
                      <p className="text-xs text-stone-500">{s.contact_person}</p>
                    )}
                  </div>
                  <Badge variant={s.status === "active" ? "success" : "default"}>
                    {s.status}
                  </Badge>
                </div>
                <div className="space-y-1 text-xs text-stone-600">
                  <p>Mobile: <span className="font-semibold text-stone-800">{s.mobile}</span></p>
                  {s.gstin && <p>GSTIN: {s.gstin}</p>}
                  <p>
                    Opening Balance:{" "}
                    <span className="font-semibold text-stone-900">
                      {formatINR(s.opening_balance)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(s)}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleToggle(s)}
                  >
                    {s.status === "active" ? "Deactivate" : "Activate"}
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
