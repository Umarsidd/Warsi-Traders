"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAuditLog, requireAdminContext } from "@/lib/erp/helpers";
import type { ActionResult } from "@/types/database";

const settingsSchema = z.object({
  id: z.string().uuid().optional(),
  business_name: z.string().trim().min(2, "Business name is required"),
  tagline: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().optional(),
  gstin: z.string().trim().optional(),
  receipt_footer: z.string().trim().optional(),
  allow_negative_stock_override: z.boolean().default(false),
});

export async function saveBusinessSettingsAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  if (ctx.role !== "owner") {
    return { ok: false, error: "Only owners can update business settings." };
  }

  const parsed = settingsSchema.safeParse({
    id: formData.get("id") || undefined,
    business_name: formData.get("business_name"),
    tagline: formData.get("tagline") || "",
    phone: formData.get("phone") || "",
    email: formData.get("email") || "",
    address: formData.get("address") || "",
    gstin: formData.get("gstin") || "",
    receipt_footer: formData.get("receipt_footer") || "",
    allow_negative_stock_override:
      formData.get("allow_negative_stock_override") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid business settings.",
    };
  }

  const d = parsed.data;
  const payload = {
    business_name: d.business_name,
    tagline: d.tagline || null,
    phone: d.phone || null,
    email: d.email || null,
    address: d.address || null,
    gstin: d.gstin ? d.gstin.toUpperCase() : null,
    receipt_footer: d.receipt_footer || null,
    allow_negative_stock_override: d.allow_negative_stock_override,
  };

  if (d.id) {
    const { error } = await ctx.supabase
      .from("business_settings")
      .update(payload)
      .eq("id", d.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await ctx.supabase
      .from("business_settings")
      .insert(payload);
    if (error) return { ok: false, error: error.message };
  }

  await recordAuditLog(ctx, {
    action: "update_business_settings",
    entityType: "business_settings",
    entityId: d.id ?? null,
    newData: payload,
  });

  revalidatePath("/settings");
  revalidatePath("/sales");
  return { ok: true, message: "Business settings saved." };
}
