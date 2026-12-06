"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  computePaymentStatus,
  generateDocNumber,
  recordAuditLog,
  requireAdminContext,
} from "@/lib/erp/helpers";
import { roundKg, roundMoney } from "@/lib/utils";
import type { ActionResult } from "@/types/database";

const purchaseSchema = z.object({
  purchase_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required"),
  supplier_id: z.string().uuid("Select a supplier"),
  invoice_number: z.string().trim().optional(),
  total_quantity_kg: z.coerce.number().finite().positive("Quantity (Kg) must be > 0"),
  rate_per_kg: z.coerce.number().finite().positive("Rate per Kg must be > 0"),
  transport_charges: z.coerce.number().finite().min(0).default(0),
  loading_charges: z.coerce.number().finite().min(0).default(0),
  other_charges: z.coerce.number().finite().min(0).default(0),
  paid_amount: z.coerce.number().finite().min(0).default(0),
  payment_mode: z.enum(["cash", "upi", "bank_transfer", "other"]).default("cash"),
  notes: z.string().trim().optional(),
});

export async function createPurchaseAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = purchaseSchema.safeParse({
    purchase_date: formData.get("purchase_date"),
    supplier_id: formData.get("supplier_id"),
    invoice_number: formData.get("invoice_number") || "",
    total_quantity_kg: formData.get("total_quantity_kg"),
    rate_per_kg: formData.get("rate_per_kg"),
    transport_charges: formData.get("transport_charges") || 0,
    loading_charges: formData.get("loading_charges") || 0,
    other_charges: formData.get("other_charges") || 0,
    paid_amount: formData.get("paid_amount") || 0,
    payment_mode: formData.get("payment_mode") || "cash",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid purchase data.",
    };
  }

  const d = parsed.data;
  const qty = roundKg(d.total_quantity_kg);
  const rate = roundMoney(d.rate_per_kg);
  const purchase_amount = roundMoney(qty * rate);
  const grand_total = roundMoney(
    purchase_amount + d.transport_charges + d.loading_charges + d.other_charges
  );
  const paid_amount = roundMoney(d.paid_amount);

  if (paid_amount > grand_total) {
    return { ok: false, error: "Paid amount cannot exceed grand total." };
  }

  const payment_status = computePaymentStatus(grand_total, paid_amount);
  const purchase_number = generateDocNumber("PUR", d.purchase_date);
  const landed_cost_per_kg = Number((grand_total / qty).toFixed(4));

  const { data: purchase, error: purchaseErr } = await ctx.supabase
    .from("purchases")
    .insert({
      purchase_number,
      purchase_date: d.purchase_date,
      supplier_id: d.supplier_id,
      invoice_number: d.invoice_number || null,
      total_quantity_kg: qty,
      rate_per_kg: rate,
      purchase_amount,
      transport_charges: roundMoney(d.transport_charges),
      loading_charges: roundMoney(d.loading_charges),
      other_charges: roundMoney(d.other_charges),
      grand_total,
      paid_amount,
      payment_status,
      notes: d.notes || null,
      created_by: ctx.adminId,
    })
    .select("id")
    .single();

  if (purchaseErr || !purchase) {
    return { ok: false, error: purchaseErr?.message ?? "Failed to create purchase." };
  }

  // 1. Purchase line item
  await ctx.supabase.from("purchase_items").insert({
    purchase_id: purchase.id,
    description: "Live Broiler Chicken",
    quantity_kg: qty,
    rate_per_kg: rate,
    line_total: purchase_amount,
  });

  // 2. FIFO Inventory Batch
  const batch_code = generateDocNumber("BAT", d.purchase_date);
  const { data: batch, error: batchErr } = await ctx.supabase
    .from("inventory_batches")
    .insert({
      batch_code,
      purchase_id: purchase.id,
      received_date: d.purchase_date,
      initial_quantity_kg: qty,
      remaining_quantity_kg: qty,
      base_rate_per_kg: rate,
      landed_cost_per_kg,
    })
    .select("id")
    .single();

  if (batchErr) {
    return { ok: false, error: `Purchase saved but batch creation failed: ${batchErr.message}` };
  }

  // 3. Stock Movement (purchase_in)
  await ctx.supabase.from("stock_movements").insert({
    movement_date: d.purchase_date,
    movement_type: "purchase_in",
    inventory_batch_id: batch?.id ?? null,
    purchase_id: purchase.id,
    quantity_kg: qty,
    unit_cost: landed_cost_per_kg,
    total_cost: grand_total,
    notes: `Purchase ${purchase_number}`,
    created_by: ctx.adminId,
  });

  // 4. Optional initial payment & allocation
  if (paid_amount > 0) {
    const payment_number = generateDocNumber("PAY", d.purchase_date);
    const { data: payment } = await ctx.supabase
      .from("payments")
      .insert({
        payment_number,
        party_type: "supplier",
        supplier_id: d.supplier_id,
        payment_date: d.purchase_date,
        amount: paid_amount,
        payment_mode: d.payment_mode,
        verification_status: "verified",
        notes: `Advance / payment on ${purchase_number}`,
        created_by: ctx.adminId,
      })
      .select("id")
      .single();

    if (payment?.id) {
      await ctx.supabase.from("payment_allocations").insert({
        payment_id: payment.id,
        purchase_id: purchase.id,
        allocated_amount: paid_amount,
      });
    }
  }

  await recordAuditLog(ctx, {
    action: "create_purchase",
    entityType: "purchase",
    entityId: purchase.id,
    newData: { purchase_number, supplier_id: d.supplier_id, qty, grand_total, paid_amount },
  });

  revalidatePath("/purchases");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/supplier-ledger");
  revalidatePath("/payments");
  return { ok: true, message: `Purchase ${purchase_number} recorded.` };
}

export async function deletePurchaseAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const { data: batch } = await ctx.supabase
    .from("inventory_batches")
    .select("id, initial_quantity_kg, remaining_quantity_kg")
    .eq("purchase_id", id)
    .maybeSingle();

  if (
    batch &&
    Number(batch.remaining_quantity_kg) < Number(batch.initial_quantity_kg)
  ) {
    return {
      ok: false,
      error: "Cannot delete purchase: stock from this batch has already been sold or adjusted.",
    };
  }

  if (batch) {
    await ctx.supabase
      .from("inventory_batches")
      .update({ remaining_quantity_kg: 0 })
      .eq("id", batch.id);
  }

  const { error } = await ctx.supabase
    .from("purchases")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "delete_purchase",
    entityType: "purchase",
    entityId: id,
  });

  revalidatePath("/purchases");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/supplier-ledger");
  return { ok: true, message: "Purchase deleted." };
}
