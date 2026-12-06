"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  generatePartyCode,
  recordAuditLog,
  requireAdminContext,
} from "@/lib/erp/helpers";
import type { ActionResult, PartyStatus } from "@/types/database";

const supplierSchema = z.object({
  id: z.string().uuid().optional(),
  company_name: z.string().trim().min(2, "Company name is required"),
  contact_person: z.string().trim().optional(),
  mobile: z.string().trim().min(7, "Valid mobile number is required"),
  address: z.string().trim().optional(),
  gstin: z.string().trim().optional(),
  opening_balance: z.coerce.number().finite().default(0),
  status: z.enum(["active", "inactive"]).default("active"),
  notes: z.string().trim().optional(),
});

export async function saveSupplierAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = supplierSchema.safeParse({
    id: formData.get("id") || undefined,
    company_name: formData.get("company_name"),
    contact_person: formData.get("contact_person") || "",
    mobile: formData.get("mobile"),
    address: formData.get("address") || "",
    gstin: formData.get("gstin") || "",
    opening_balance: formData.get("opening_balance") || 0,
    status: formData.get("status") || "active",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid supplier data." };
  }

  const data = parsed.data;
  const payload = {
    company_name: data.company_name,
    contact_person: data.contact_person || null,
    mobile: data.mobile,
    address: data.address || null,
    gstin: data.gstin ? data.gstin.toUpperCase() : null,
    opening_balance: data.opening_balance,
    status: data.status as PartyStatus,
    notes: data.notes || null,
  };

  if (data.id) {
    const { error } = await ctx.supabase
      .from("suppliers")
      .update(payload)
      .eq("id", data.id);
    if (error) return { ok: false, error: error.message };

    await recordAuditLog(ctx, {
      action: "update_supplier",
      entityType: "supplier",
      entityId: data.id,
      newData: payload,
    });
  } else {
    const supplier_code = generatePartyCode("SUP");
    const { data: inserted, error } = await ctx.supabase
      .from("suppliers")
      .insert({
        ...payload,
        supplier_code,
        created_by: ctx.adminId,
      })
      .select("id")
      .single();

    if (error) return { ok: false, error: error.message };

    await recordAuditLog(ctx, {
      action: "create_supplier",
      entityType: "supplier",
      entityId: inserted?.id ?? null,
      newData: { ...payload, supplier_code },
    });
  }

  revalidatePath("/suppliers");
  revalidatePath("/purchases");
  revalidatePath("/supplier-ledger");
  return { ok: true, message: data.id ? "Supplier updated." : "Supplier added." };
}

export async function toggleSupplierStatusAction(
  id: string,
  nextStatus: PartyStatus
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const { error } = await ctx.supabase
    .from("suppliers")
    .update({ status: nextStatus })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "toggle_supplier_status",
    entityType: "supplier",
    entityId: id,
    newData: { status: nextStatus },
  });

  revalidatePath("/suppliers");
  return { ok: true, message: `Supplier marked ${nextStatus}.` };
}
