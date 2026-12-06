"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  Building2,
  Edit2,
  Eye,
  FileSpreadsheet,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Pagination } from "@/components/ui/Pagination";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import { formatINR } from "@/lib/utils";
import type { Supplier } from "@/types/database";
import { saveSupplierAction, toggleSupplierStatusAction } from "./actions";

interface SuppliersClientProps {
  suppliers: Supplier[];
}

const PAGE_SIZE = 12;

export function SuppliersClient({ suppliers }: SuppliersClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [viewing, setViewing] = useState<Supplier | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<Supplier | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.company_name.toLowerCase().includes(q) ||
        s.supplier_code.toLowerCase().includes(q) ||
        s.mobile.toLowerCase().includes(q) ||
        (s.contact_person ?? "").toLowerCase().includes(q)
      );
    });
  }, [suppliers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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

  function handleConfirmToggle() {
    if (!confirmToggle) return;
    const s = confirmToggle;
    const next = s.status === "active" ? "inactive" : "active";
    startTransition(async () => {
      const res = await toggleSupplierStatusAction(s.id, next);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Updated." }
          : { type: "err", text: res.error ?? "Failed to update status." }
      );
      setConfirmToggle(null);
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Suppliers / Companies"
        subtitle="Manage poultry farm suppliers, contacts, GSTIN, and opening balances"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Suppliers" }]}
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add Supplier
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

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
                <label className="text-xs font-semibold text-[#6B7280]">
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
                <label className="text-xs font-semibold text-[#6B7280]">
                  Contact Person
                </label>
                <Input
                  name="contact_person"
                  defaultValue={editing?.contact_person ?? ""}
                  placeholder="Manager name"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Mobile Number *
                </label>
                <Input
                  name="mobile"
                  type="tel"
                  inputMode="tel"
                  required
                  defaultValue={editing?.mobile ?? ""}
                  placeholder="9876543210"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  GSTIN (Optional)
                </label>
                <Input
                  name="gstin"
                  defaultValue={editing?.gstin ?? ""}
                  placeholder="27ABCDE1234F1Z5"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Opening Balance (₹)
                </label>
                <Input
                  name="opening_balance"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  defaultValue={editing?.opening_balance ?? 0}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Status</label>
                <Select name="status" defaultValue={editing?.status ?? "active"}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Address</label>
                <Input
                  name="address"
                  defaultValue={editing?.address ?? ""}
                  placeholder="Farm / office address"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editing?.notes ?? ""}
                  placeholder="Payment terms or remarks"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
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

      <FilterPanel>
        <div className="grid gap-3 sm:grid-cols-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search company, code, or mobile..."
            className="sm:col-span-2"
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | "active" | "inactive");
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </Select>
        </div>
      </FilterPanel>

      {paged.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No suppliers found"
          description="Try clearing your search or add a new poultry supplier."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {paged.map((s) => (
            <Card key={s.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-bold text-[#202124]">
                        {s.company_name}
                      </h3>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-xs text-[#6B7280]">
                      {s.supplier_code} • {s.mobile}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setViewing(s)}
                      aria-label={`View ${s.company_name}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(s)}
                      aria-label={`Edit ${s.company_name}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {s.address && (
                  <p className="truncate text-xs text-[#6B7280]">{s.address}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-2.5 text-xs">
                  <span className="text-[#6B7280]">
                    Opening Bal:{" "}
                    <strong className="text-[#202124] tabular-nums">
                      {formatINR(s.opening_balance)}
                    </strong>
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/supplier-ledger?partyId=${s.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#790D26] hover:underline"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Ledger
                    </Link>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmToggle(s)}
                      className="font-semibold text-[#6B7280] hover:text-[#790D26] hover:underline"
                    >
                      {s.status === "active" ? "Deactivate" : "Activate"}
                    </button>
                  </div>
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

      {/* View Supplier Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.company_name ?? "Supplier Details"}
        subtitle={viewing?.supplier_code}
      >
        {viewing && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8FA] p-3.5">
              <div>
                <p className="text-xs text-[#6B7280]">Contact Person</p>
                <p className="font-semibold">{viewing.contact_person || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Mobile</p>
                <p className="font-semibold">{viewing.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">GSTIN</p>
                <p className="font-semibold">{viewing.gstin || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Opening Balance</p>
                <p className="font-bold tabular-nums">
                  {formatINR(viewing.opening_balance)}
                </p>
              </div>
            </div>
            {viewing.address && (
              <div>
                <p className="text-xs text-[#6B7280]">Address</p>
                <p>{viewing.address}</p>
              </div>
            )}
            {viewing.notes && (
              <div>
                <p className="text-xs text-[#6B7280]">Notes</p>
                <p>{viewing.notes}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Link
                href={`/supplier-ledger?partyId=${viewing.id}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#790D26] px-4 text-xs font-semibold text-white hover:bg-[#57091C]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Open Supplier Ledger
              </Link>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        onConfirm={handleConfirmToggle}
        loading={isPending}
        title={
          confirmToggle?.status === "active"
            ? "Deactivate Supplier?"
            : "Activate Supplier?"
        }
        description={`Are you sure you want to mark ${confirmToggle?.company_name} as ${
          confirmToggle?.status === "active" ? "inactive" : "active"
        }?`}
        confirmLabel={
          confirmToggle?.status === "active" ? "Deactivate" : "Activate"
        }
        variant={confirmToggle?.status === "active" ? "danger" : "default"}
      />
    </div>
  );
}
