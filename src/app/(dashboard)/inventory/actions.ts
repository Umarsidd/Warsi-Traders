"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAuditLog, requireAdminContext, todayISO } from "@/lib/erp/helpers";
import { roundKg, roundMoney } from "@/lib/utils";
import type { ActionResult } from "@/types/database";

const adjustSchema = z.object({
  batch_id: z.string().uuid("Select an inventory batch"),
  movement_type: z.enum(["wastage", "damaged", "adjustment"]),
  quantity_kg: z.coerce.number().finite().refine((n) => n !== 0, "Quantity cannot be 0"),
  movement_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(todayISO()),
  notes: z.string().trim().min(2, "Reason / notes are required"),
});

export async function recordStockAdjustmentAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = adjustSchema.safeParse({
    batch_id: formData.get("batch_id"),
    movement_type: formData.get("movement_type"),
    quantity_kg: formData.get("quantity_kg"),
    movement_date: formData.get("movement_date") || todayISO(),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment.",
    };
  }

  const d = parsed.data;
  const { data: batch, error: batchErr } = await ctx.supabase
    .from("inventory_batches")
    .select("*")
    .eq("id", d.batch_id)
    .single();

  if (batchErr || !batch) {
    return { ok: false, error: "Inventory batch not found." };
  }

  // Wastage and damaged always reduce stock
  const delta =
    d.movement_type === "wastage" || d.movement_type === "damaged"
      ? -Math.abs(roundKg(d.quantity_kg))
      : roundKg(d.quantity_kg);

  const currentRemaining = roundKg(Number(batch.remaining_quantity_kg));
  const nextRemaining = roundKg(currentRemaining + delta);

  if (nextRemaining < 0) {
    return {
      ok: false,
      error: `Cannot reduce by ${Math.abs(delta)} Kg; batch only has ${currentRemaining} Kg remaining.`,
    };
  }

  const { error: updErr } = await ctx.supabase
    .from("inventory_batches")
    .update({ remaining_quantity_kg: nextRemaining })
    .eq("id", batch.id);

  if (updErr) return { ok: false, error: updErr.message };

  const unitCost = Number(batch.landed_cost_per_kg);
  const totalCost = roundMoney(Math.abs(delta) * unitCost);

  await ctx.supabase.from("stock_movements").insert({
    movement_date: d.movement_date,
    movement_type: d.movement_type,
    inventory_batch_id: batch.id,
    purchase_id: batch.purchase_id,
    quantity_kg: delta,
    unit_cost: unitCost,
    total_cost: totalCost,
    notes: d.notes,
    created_by: ctx.adminId,
  });

  await recordAuditLog(ctx, {
    action: "stock_adjustment",
    entityType: "inventory_batch",
    entityId: batch.id,
    oldData: { remaining_quantity_kg: currentRemaining },
    newData: { remaining_quantity_kg: nextRemaining, movement_type: d.movement_type, delta },
  });

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/profit-loss");
  return { ok: true, message: "Stock adjustment recorded." };
}
