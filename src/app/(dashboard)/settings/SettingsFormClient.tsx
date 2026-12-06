"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BusinessSettings } from "@/types/database";
import { saveBusinessSettingsAction } from "./actions";

interface SettingsFormClientProps {
  settings: BusinessSettings | null;
  canEdit: boolean;
}

export function SettingsFormClient({ settings, canEdit }: SettingsFormClientProps) {
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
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
    <form action={handleSubmit} className="grid gap-3 sm:grid-cols-2">
      {settings?.id && <input type="hidden" name="id" value={settings.id} />}
      {feedback && (
        <div
          className={`sm:col-span-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.text}
        </div>
      )}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">Business Name *</label>
        <Input
          name="business_name"
          required
          disabled={!canEdit}
          defaultValue={settings?.business_name ?? "Warsi Traders"}
        />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">Tagline</label>
        <Input
          name="tagline"
          disabled={!canEdit}
          defaultValue={settings?.tagline ?? "Poultry Purchase • Sales • Stock • Accounts"}
        />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">Phone</label>
        <Input name="phone" disabled={!canEdit} defaultValue={settings?.phone ?? ""} />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">Email</label>
        <Input name="email" disabled={!canEdit} defaultValue={settings?.email ?? ""} />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">GSTIN</label>
        <Input name="gstin" disabled={!canEdit} defaultValue={settings?.gstin ?? ""} />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-stone-600">Address</label>
        <Input name="address" disabled={!canEdit} defaultValue={settings?.address ?? ""} />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <label className="text-xs font-semibold text-stone-600">Receipt Footer</label>
        <Input
          name="receipt_footer"
          disabled={!canEdit}
          defaultValue={
            settings?.receipt_footer ?? "Thank you for your business with Warsi Traders."
          }
        />
      </div>
      <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold text-stone-700 pt-1">
        <input
          type="checkbox"
          name="allow_negative_stock_override"
          disabled={!canEdit}
          defaultChecked={Boolean(settings?.allow_negative_stock_override)}
          className="h-4 w-4 rounded border-stone-300"
        />
        Allow negative stock override on Sales (requires reason per sale)
      </label>
      {canEdit && (
        <div className="sm:col-span-2 flex justify-end pt-1">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save Business Settings"}
          </Button>
        </div>
      )}
    </form>
  );
}
