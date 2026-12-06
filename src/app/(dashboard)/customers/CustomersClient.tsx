"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { BookUser, Edit2, Eye, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import type { Customer } from "@/types/database";
import { saveCustomerAction, toggleCustomerStatusAction } from "./actions";

interface CustomersClientProps {
  customers: Customer[];
}

const PAGE_SIZE = 12;

export function CustomersClient({ customers }: CustomersClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [viewing, setViewing] = useState<Customer | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<Customer | null>(null);
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setEditing(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setFeedback(null);
    setShowForm(true);
  }

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveCustomerAction(formData);
      if (res.ok) {
        setFeedback({ type: "ok", text: res.message ?? "Saved." });
        setShowForm(false);
        setEditing(null);
      } else {
        setFeedback({ type: "err", text: res.error ?? "Failed to save customer." });
      }
    });
  }

  function handleConfirmToggle() {
    if (!confirmToggle) return;
    const c = confirmToggle;
    const next = c.status === "active" ? "inactive" : "active";
    startTransition(async () => {
      const res = await toggleCustomerStatusAction(c.id, next);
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
        title="Customers"
        subtitle="Manage retail/wholesale buyers, default selling %, and opening balances"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Customers" }]}
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add Customer
          </Button>
        }
      />

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {showForm && (
        <Card className="border-[#790D26]/25">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>{editing ? `Edit ${editing.name}` : "New Customer"}</CardTitle>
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
                  Customer Name *
                </label>
                <Input
                  name="name"
                  required
                  defaultValue={editing?.name ?? ""}
                  placeholder="e.g. Bismillah Chicken Shop"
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
                  Default Selling Markup (%)
                </label>
                <Input
                  name="default_selling_pct"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  defaultValue={editing?.default_selling_pct ?? 10}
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
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">Address</label>
                <Input
                  name="address"
                  defaultValue={editing?.address ?? ""}
                  placeholder="Market / shop address"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">Notes</label>
                <Input
                  name="notes"
                  defaultValue={editing?.notes ?? ""}
                  placeholder="Optional remarks"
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
                  {isPending ? "Saving..." : editing ? "Update Customer" : "Save Customer"}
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
            placeholder="Search customer name, code, or mobile..."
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
          icon={Users}
          title="No customers found"
          description="Try clearing your search or add a new customer."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {paged.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-bold text-[#202124]">{c.name}</h3>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-xs text-[#6B7280]">
                      {c.customer_code} • {c.mobile}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setViewing(c)}
                      aria-label={`View ${c.name}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(c)}
                      aria-label={`Edit ${c.name}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {c.address && (
                  <p className="truncate text-xs text-[#6B7280]">{c.address}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="cream">Margin: {c.default_selling_pct}%</Badge>
                    <span className="text-[#6B7280]">
                      Opening:{" "}
                      <strong className="text-[#202124] tabular-nums">
                        {formatINR(c.opening_balance)}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/customer-ledger?partyId=${c.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#790D26] hover:underline"
                    >
                      <BookUser className="h-3.5 w-3.5" />
                      Ledger
                    </Link>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmToggle(c)}
                      className="font-semibold text-[#6B7280] hover:text-[#790D26] hover:underline"
                    >
                      {c.status === "active" ? "Deactivate" : "Activate"}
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

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? "Customer Details"}
        subtitle={viewing?.customer_code}
      >
        {viewing && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8FA] p-3.5">
              <div>
                <p className="text-xs text-[#6B7280]">Mobile</p>
                <p className="font-semibold">{viewing.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Default Markup</p>
                <p className="font-semibold">{viewing.default_selling_pct}%</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Opening Balance</p>
                <p className="font-bold tabular-nums">
                  {formatINR(viewing.opening_balance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Status</p>
                <StatusBadge status={viewing.status} />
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
                href={`/customer-ledger?partyId=${viewing.id}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#790D26] px-4 text-xs font-semibold text-white hover:bg-[#57091C]"
              >
                <BookUser className="h-4 w-4" />
                Open Customer Ledger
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
            ? "Deactivate Customer?"
            : "Activate Customer?"
        }
        description={`Are you sure you want to mark ${confirmToggle?.name} as ${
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
