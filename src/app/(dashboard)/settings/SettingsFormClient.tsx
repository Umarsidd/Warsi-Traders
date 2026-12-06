"use client";

import { useState, useTransition } from "react";
import { Boxes, Palette, Printer, Sliders, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ToastNotification,
  type ToastMessage,
} from "@/components/ui/ToastNotification";
import type { BusinessSettings } from "@/types/database";
import { saveBusinessSettingsAction } from "./actions";

interface SettingsFormClientProps {
  settings: BusinessSettings | null;
  canEdit: boolean;
}

export function SettingsFormClient({ settings, canEdit }: SettingsFormClientProps) {
  const [feedback, setFeedback] = useState<ToastMessage | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveBusinessSettingsAction(formData);
      setFeedback(
        res.ok
          ? { type: "ok", text: res.message ?? "Saved." }
          : { type: "err", text: res.error ?? "Failed to update settings." }
      );
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4 sm:space-y-6">
      {settings?.id && <input type="hidden" name="id" value={settings.id} />}

      <ToastNotification toast={feedback} onDismiss={() => setFeedback(null)} />

      {/* 1. Business Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-[#790D26]" />
            Business Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">
              Business Name *
            </label>
            <Input
              name="business_name"
              required
              disabled={!canEdit}
              defaultValue={settings?.business_name ?? "Warsi Traders"}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">Tagline</label>
            <Input
              name="tagline"
              disabled={!canEdit}
              defaultValue={
                settings?.tagline ?? "Poultry Purchase • Sales • Stock • Accounts"
              }
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">Mobile</label>
            <Input name="phone" disabled={!canEdit} defaultValue={settings?.phone ?? ""} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">Email</label>
            <Input name="email" disabled={!canEdit} defaultValue={settings?.email ?? ""} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">
              GSTIN (Optional)
            </label>
            <Input name="gstin" disabled={!canEdit} defaultValue={settings?.gstin ?? ""} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#6B7280]">
              Business Logo URL
            </label>
            <Input
              name="logo_url"
              disabled={!canEdit}
              defaultValue={settings?.logo_url ?? ""}
              placeholder="https://..."
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-[#6B7280]">Address</label>
            <Input
              name="address"
              disabled={!canEdit}
              defaultValue={settings?.address ?? ""}
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Business Preferences & 3. Receipt Settings */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="h-5 w-5 text-[#790D26]" />
              Business Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Currency Symbol
              </label>
              <Input
                name="currency_symbol"
                disabled={!canEdit}
                defaultValue={settings?.currency_symbol ?? "₹"}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Weight Unit
              </label>
              <Input
                name="weight_unit"
                disabled={!canEdit}
                defaultValue={settings?.weight_unit ?? "Kg"}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Date Format
              </label>
              <Select
                name="date_format"
                disabled={!canEdit}
                defaultValue={settings?.date_format ?? "dd MMM yyyy"}
              >
                <option value="dd MMM yyyy">06 Dec 2026 (dd MMM yyyy)</option>
                <option value="dd/MM/yyyy">06/12/2026 (dd/MM/yyyy)</option>
                <option value="yyyy-MM-dd">2026-12-06 (yyyy-MM-dd)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Decimal Precision
              </label>
              <Select
                name="decimal_precision"
                disabled={!canEdit}
                defaultValue={String(settings?.decimal_precision ?? 2)}
              >
                <option value="2">2 decimals (₹100.00)</option>
                <option value="0">0 decimals (₹100)</option>
                <option value="3">3 decimals</option>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#6B7280]">
                Default Selling Markup (%)
              </label>
              <Input
                name="default_selling_pct"
                type="number"
                step="0.01"
                min="0"
                disabled={!canEdit}
                defaultValue={settings?.default_selling_pct ?? 10}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Printer className="h-5 w-5 text-[#790D26]" />
              Receipt Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Receipt Header
              </label>
              <Input
                name="receipt_header"
                disabled={!canEdit}
                defaultValue={
                  settings?.receipt_header ?? "Warsi Traders — Fresh Poultry Wholesale"
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Receipt Prefix
                </label>
                <Input
                  name="receipt_number_prefix"
                  disabled={!canEdit}
                  defaultValue={settings?.receipt_number_prefix ?? "SAL"}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Default Print Layout
                </label>
                <Select
                  name="print_layout"
                  disabled={!canEdit}
                  defaultValue={settings?.print_layout ?? "a4"}
                >
                  <option value="a4">A4 Standard</option>
                  <option value="compact">Compact (80mm)</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#6B7280]">
                Receipt Footer
              </label>
              <Input
                name="receipt_footer"
                disabled={!canEdit}
                defaultValue={
                  settings?.receipt_footer ??
                  "Thank you for your business with Warsi Traders."
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Inventory Settings & 5. Appearance */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-5 w-5 text-[#790D26]" />
              Inventory Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Low Stock Warning (Kg)
                </label>
                <Input
                  name="stock_warning_threshold_kg"
                  type="number"
                  step="1"
                  min="0"
                  disabled={!canEdit}
                  defaultValue={settings?.stock_warning_threshold_kg ?? 100}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Costing Method
                </label>
                <Select name="costing_method" disabled defaultValue="fifo">
                  <option value="fifo">FIFO (First-In, First-Out)</option>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#202124]">
              <input
                type="checkbox"
                name="allow_negative_stock_override"
                disabled={!canEdit}
                defaultChecked={Boolean(settings?.allow_negative_stock_override)}
                className="h-4 w-4 rounded border-[#E5E7EB] accent-[#790D26]"
              />
              Allow negative stock override on Sales (requires reason per sale)
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-[#790D26]" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-xl bg-[#F7F8FA] p-3 text-[#6B7280]">
              Theme: <strong className="text-[#202124]">Warsi Enterprise Light</strong>{" "}
              (Burgundy #790D26 / Canvas #F7F8FA)
            </div>
            <label className="flex items-center gap-2 font-semibold text-[#202124]">
              <input
                type="checkbox"
                name="sidebar_collapsed_default"
                disabled={!canEdit}
                defaultChecked={Boolean(settings?.sidebar_collapsed_default)}
                className="h-4 w-4 rounded border-[#E5E7EB] accent-[#790D26]"
              />
              Collapse desktop sidebar by default
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#202124]">
              <input
                type="checkbox"
                name="compact_mode"
                disabled={!canEdit}
                defaultChecked={Boolean(settings?.compact_mode)}
                className="h-4 w-4 rounded border-[#E5E7EB] accent-[#790D26]"
              />
              Compact table &amp; card density
            </label>
          </CardContent>
        </Card>
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Saving Settings..." : "Save All Settings"}
          </Button>
        </div>
      )}
    </form>
  );
}
