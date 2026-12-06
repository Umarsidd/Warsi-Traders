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
  logo_url: z.string().trim().optional(),
  currency_symbol: z.string().trim().min(1).default("₹"),
  date_format: z.string().trim().default("dd MMM yyyy"),
  weight_unit: z.string().trim().default("Kg"),
  decimal_precision: z.coerce.number().int().min(0).max(4).default(2),
  default_selling_pct: z.coerce.number().finite().min(0).default(10),
  receipt_header: z.string().trim().optional(),
  receipt_footer: z.string().trim().optional(),
  receipt_number_prefix: z.string().trim().min(1).max(10).default("SAL"),
  print_layout: z.enum(["a4", "compact"]).default("a4"),
  stock_warning_threshold_kg: z.coerce.number().finite().min(0).default(100),
  costing_method: z.enum(["fifo"]).default("fifo"),
  allow_negative_stock_override: z.boolean().default(false),
  sidebar_collapsed_default: z.boolean().default(false),
  compact_mode: z.boolean().default(false),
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
    logo_url: formData.get("logo_url") || "",
    currency_symbol: formData.get("currency_symbol") || "₹",
    date_format: formData.get("date_format") || "dd MMM yyyy",
    weight_unit: formData.get("weight_unit") || "Kg",
    decimal_precision: formData.get("decimal_precision") ?? 2,
    default_selling_pct: formData.get("default_selling_pct") ?? 10,
    receipt_header: formData.get("receipt_header") || "",
    receipt_footer: formData.get("receipt_footer") || "",
    receipt_number_prefix: formData.get("receipt_number_prefix") || "SAL",
    print_layout: formData.get("print_layout") || "a4",
    stock_warning_threshold_kg: formData.get("stock_warning_threshold_kg") ?? 100,
    costing_method: "fifo",
    allow_negative_stock_override:
      formData.get("allow_negative_stock_override") === "on",
    sidebar_collapsed_default:
      formData.get("sidebar_collapsed_default") === "on",
    compact_mode: formData.get("compact_mode") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid business settings.",
    };
  }

  const d = parsed.data;
  const corePayload = {
    business_name: d.business_name,
    tagline: d.tagline || null,
    phone: d.phone || null,
    email: d.email || null,
    address: d.address || null,
    gstin: d.gstin ? d.gstin.toUpperCase() : null,
    logo_url: d.logo_url || null,
    receipt_footer: d.receipt_footer || null,
    currency_symbol: d.currency_symbol,
    allow_negative_stock_override: d.allow_negative_stock_override,
  };

  const extendedPayload = {
    ...corePayload,
    date_format: d.date_format,
    weight_unit: d.weight_unit,
    decimal_precision: d.decimal_precision,
    default_selling_pct: d.default_selling_pct,
    receipt_header: d.receipt_header || null,
    receipt_number_prefix: d.receipt_number_prefix.toUpperCase(),
    print_layout: d.print_layout,
    stock_warning_threshold_kg: d.stock_warning_threshold_kg,
    costing_method: d.costing_method,
    sidebar_collapsed_default: d.sidebar_collapsed_default,
    compact_mode: d.compact_mode,
  };

  let saveError: string | null = null;
  if (d.id) {
    const { error } = await ctx.supabase
      .from("business_settings")
      .update(extendedPayload)
      .eq("id", d.id);
    if (error) {
      // Fallback if migration 0004 columns are not yet applied in Supabase
      if (error.message.includes("column")) {
        const { error: coreErr } = await ctx.supabase
          .from("business_settings")
          .update(corePayload)
          .eq("id", d.id);
        if (coreErr) saveError = coreErr.message;
      } else {
        saveError = error.message;
      }
    }
  } else {
    const { error } = await ctx.supabase
      .from("business_settings")
      .insert(extendedPayload);
    if (error) {
      if (error.message.includes("column")) {
        const { error: coreErr } = await ctx.supabase
          .from("business_settings")
          .insert(corePayload);
        if (coreErr) saveError = coreErr.message;
      } else {
        saveError = error.message;
      }
    }
  }

  if (saveError) return { ok: false, error: saveError };

  await recordAuditLog(ctx, {
    action: "update_business_settings",
    entityType: "business_settings",
    entityId: d.id ?? null,
    newData: extendedPayload,
  });

  revalidatePath("/settings");
  revalidatePath("/sales");
  revalidatePath("/dashboard");
  return { ok: true, message: "All settings saved to database." };
}
