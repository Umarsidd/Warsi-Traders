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

const saleSchema = z.object({
  sale_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required"),
  customer_id: z.string().uuid("Select a customer"),
  quantity_kg: z.coerce.number().finite().positive("Quantity (Kg) must be > 0"),
  purchase_cost_per_kg: z.coerce
    .number()
    .finite()
    .positive("Purchase cost/Kg must be > 0"),
  selling_percentage: z.coerce.number().finite().min(0, "Selling % cannot be negative"),
  paid_amount: z.coerce.number().finite().min(0).default(0),
  payment_mode: z.enum(["cash", "upi", "bank_transfer", "other"]).default("cash"),
  negative_stock_override: z.boolean().default(false),
  override_reason: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function createSaleAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = saleSchema.safeParse({
    sale_date: formData.get("sale_date"),
    customer_id: formData.get("customer_id"),
    quantity_kg: formData.get("quantity_kg"),
    purchase_cost_per_kg: formData.get("purchase_cost_per_kg"),
    selling_percentage: formData.get("selling_percentage"),
    paid_amount: formData.get("paid_amount") || 0,
    payment_mode: formData.get("payment_mode") || "cash",
    negative_stock_override: formData.get("negative_stock_override") === "on",
    override_reason: formData.get("override_reason") || "",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid sale data." };
  }

  const d = parsed.data;
  const qty = roundKg(d.quantity_kg);
  const purchaseCost = roundMoney(d.purchase_cost_per_kg);
  const purchase_amount = roundMoney(qty * purchaseCost);
  const selling_rate_per_kg = roundMoney(purchaseCost * (1 + d.selling_percentage / 100));
  const total_sale_amount = roundMoney(qty * selling_rate_per_kg);
  const paid_amount = roundMoney(d.paid_amount);

  if (paid_amount > total_sale_amount) {
    return { ok: false, error: "Paid amount cannot exceed total sale amount." };
  }

  // Fetch FIFO batches
  const [{ data: batches, error: batchErr }, { data: settings }] = await Promise.all([
    ctx.supabase
      .from("inventory_batches")
      .select("id, remaining_quantity_kg, landed_cost_per_kg")
      .gt("remaining_quantity_kg", 0)
      .order("received_date", { ascending: true })
      .order("created_at", { ascending: true }),
    ctx.supabase
      .from("business_settings")
      .select("allow_negative_stock_override")
      .limit(1)
      .maybeSingle(),
  ]);

  if (batchErr) return { ok: false, error: batchErr.message };

  const availableKg = roundKg(
    (batches ?? []).reduce((sum, b) => sum + Number(b.remaining_quantity_kg), 0)
  );

  const allowOverride = Boolean(settings?.allow_negative_stock_override);
  const usingOverride = availableKg < qty;

  if (usingOverride) {
    if (!allowOverride || !d.negative_stock_override) {
      return {
        ok: false,
        error: `Insufficient stock: requested ${qty.toFixed(3)} Kg, available ${availableKg.toFixed(3)} Kg.`,
      };
    }
    if (!d.override_reason) {
      return {
        ok: false,
        error: "Override reason is required when selling beyond available stock.",
      };
    }
  }

  // Allocate FIFO
  let remainingToAllocate = qty;
  let fifoCogs = 0;
  const allocations: Array<{
    batchId: string | null;
    takeKg: number;
    newRemainingKg: number | null;
    unitCost: number;
    totalCost: number;
  }> = [];

  for (const b of batches ?? []) {
    if (remainingToAllocate <= 0) break;
    const batchRem = roundKg(Number(b.remaining_quantity_kg));
    if (batchRem <= 0) continue;
    const take = roundKg(Math.min(remainingToAllocate, batchRem));
    const unitCost = Number(b.landed_cost_per_kg);
    const totalCost = roundMoney(take * unitCost);
    fifoCogs = roundMoney(fifoCogs + totalCost);
    allocations.push({
      batchId: b.id,
      takeKg: take,
      newRemainingKg: roundKg(batchRem - take),
      unitCost,
      totalCost,
    });
    remainingToAllocate = roundKg(remainingToAllocate - take);
  }

  if (remainingToAllocate > 0) {
    const fallbackCost = roundMoney(remainingToAllocate * purchaseCost);
    fifoCogs = roundMoney(fifoCogs + fallbackCost);
    allocations.push({
      batchId: null,
      takeKg: remainingToAllocate,
      newRemainingKg: null,
      unitCost: purchaseCost,
      totalCost: fallbackCost,
    });
  }

  const receipt_number = generateDocNumber("SAL", d.sale_date);
  const payment_status = computePaymentStatus(total_sale_amount, paid_amount);

  const { data: sale, error: saleErr } = await ctx.supabase
    .from("sales")
    .insert({
      receipt_number,
      sale_date: d.sale_date,
      customer_id: d.customer_id,
      quantity_kg: qty,
      purchase_cost_per_kg: purchaseCost,
      purchase_amount,
      selling_percentage: d.selling_percentage,
      selling_rate_per_kg,
      total_sale_amount,
      fifo_cogs_amount: fifoCogs,
      paid_amount,
      payment_status,
      negative_stock_override: usingOverride,
      override_reason: usingOverride ? d.override_reason || null : null,
      notes: d.notes || null,
      created_by: ctx.adminId,
    })
    .select("id")
    .single();

  if (saleErr || !sale) {
    return { ok: false, error: saleErr?.message ?? "Failed to create sale." };
  }

  // Update batches, insert sale_items & stock_movements
  for (const alloc of allocations) {
    if (alloc.batchId && alloc.newRemainingKg !== null) {
      await ctx.supabase
        .from("inventory_batches")
        .update({ remaining_quantity_kg: alloc.newRemainingKg })
        .eq("id", alloc.batchId);
    }

    await ctx.supabase.from("sale_items").insert({
      sale_id: sale.id,
      inventory_batch_id: alloc.batchId,
      quantity_kg: alloc.takeKg,
      fifo_unit_cost: alloc.unitCost,
      fifo_total_cost: alloc.totalCost,
      selling_rate_per_kg,
      line_total: roundMoney(alloc.takeKg * selling_rate_per_kg),
    });

    await ctx.supabase.from("stock_movements").insert({
      movement_date: d.sale_date,
      movement_type: "sale_out",
      inventory_batch_id: alloc.batchId,
      sale_id: sale.id,
      quantity_kg: -alloc.takeKg,
      unit_cost: alloc.unitCost,
      total_cost: alloc.totalCost,
      notes: `Sale ${receipt_number}`,
      created_by: ctx.adminId,
    });
  }

  // Optional initial payment & allocation
  if (paid_amount > 0) {
    const payment_number = generateDocNumber("PAY", d.sale_date);
    const { data: payment } = await ctx.supabase
      .from("payments")
      .insert({
        payment_number,
        party_type: "customer",
        customer_id: d.customer_id,
        payment_date: d.sale_date,
        amount: paid_amount,
        payment_mode: d.payment_mode,
        verification_status: "verified",
        notes: `Collection on ${receipt_number}`,
        created_by: ctx.adminId,
      })
      .select("id")
      .single();

    if (payment?.id) {
      await ctx.supabase.from("payment_allocations").insert({
        payment_id: payment.id,
        sale_id: sale.id,
        allocated_amount: paid_amount,
      });
    }
  }

  await recordAuditLog(ctx, {
    action: "create_sale",
    entityType: "sale",
    entityId: sale.id,
    newData: {
      receipt_number,
      customer_id: d.customer_id,
      qty,
      total_sale_amount,
      fifo_cogs_amount: fifoCogs,
      paid_amount,
    },
  });

  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  revalidatePath("/customer-ledger");
  revalidatePath("/payments");
  revalidatePath("/profit-loss");
  return { ok: true, message: `Sale ${receipt_number} saved.` };
}
