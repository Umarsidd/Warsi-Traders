"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  generatePartyCode,
  recordAuditLog,
  requireAdminContext,
} from "@/lib/erp/helpers";
import type { ActionResult, PartyStatus } from "@/types/database";

const customerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Customer name is required"),
  mobile: z.string().trim().min(7, "Valid mobile number is required"),
  address: z.string().trim().optional(),
  default_selling_pct: z.coerce
    .number()
    .finite()
    .min(0, "Selling % cannot be negative")
    .default(0),
  opening_balance: z.coerce.number().finite().default(0),
  status: z.enum(["active", "inactive"]).default("active"),
  notes: z.string().trim().optional(),
});

export async function saveCustomerAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = customerSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    mobile: formData.get("mobile"),
    address: formData.get("address") || "",
    default_selling_pct: formData.get("default_selling_pct") || 0,
    opening_balance: formData.get("opening_balance") || 0,
    status: formData.get("status") || "active",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid customer data.",
    };
  }

  const data = parsed.data;
  const payload = {
    name: data.name,
    mobile: data.mobile,
    address: data.address || null,
    default_selling_pct: data.default_selling_pct,
    opening_balance: data.opening_balance,
    status: data.status as PartyStatus,
    notes: data.notes || null,
  };

  if (data.id) {
    const { error } = await ctx.supabase
      .from("customers")
      .update(payload)
      .eq("id", data.id);
    if (error) return { ok: false, error: error.message };

    await recordAuditLog(ctx, {
      action: "update_customer",
      entityType: "customer",
      entityId: data.id,
      newData: payload,
    });
  } else {
    const customer_code = generatePartyCode("CUST");
    const { data: inserted, error } = await ctx.supabase
      .from("customers")
      .insert({
        ...payload,
        customer_code,
        created_by: ctx.adminId,
      })
      .select("id")
      .single();

    if (error) return { ok: false, error: error.message };

    await recordAuditLog(ctx, {
      action: "create_customer",
      entityType: "customer",
      entityId: inserted?.id ?? null,
      newData: { ...payload, customer_code },
    });
  }

  revalidatePath("/customers");
  revalidatePath("/sales");
  revalidatePath("/customer-ledger");
  return { ok: true, message: data.id ? "Customer updated." : "Customer added." };
}

export async function toggleCustomerStatusAction(
  id: string,
  nextStatus: PartyStatus
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const { error } = await ctx.supabase
    .from("customers")
    .update({ status: nextStatus })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "toggle_customer_status",
    entityType: "customer",
    entityId: id,
    newData: { status: nextStatus },
  });

  revalidatePath("/customers");
  return { ok: true, message: `Customer marked ${nextStatus}.` };
}
