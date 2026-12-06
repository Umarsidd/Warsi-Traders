"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  computePaymentStatus,
  generateDocNumber,
  recordAuditLog,
  requireAdminContext,
} from "@/lib/erp/helpers";
import { roundMoney } from "@/lib/utils";
import type { ActionResult } from "@/types/database";

const paymentSchema = z.object({
  party_type: z.enum(["customer", "supplier"]),
  party_id: z.string().uuid("Select a customer or supplier"),
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required"),
  amount: z.coerce.number().finite().positive("Amount must be > 0"),
  payment_mode: z.enum(["cash", "upi", "bank_transfer", "other"]),
  reference_number: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

const ALLOWED_PROOF_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
]);
const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

export async function recordPaymentAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = paymentSchema.safeParse({
    party_type: formData.get("party_type"),
    party_id: formData.get("party_id"),
    payment_date: formData.get("payment_date"),
    amount: formData.get("amount"),
    payment_mode: formData.get("payment_mode"),
    reference_number: formData.get("reference_number") || "",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payment data.",
    };
  }

  const proofFile = formData.get("proof_file");
  if (proofFile instanceof File && proofFile.size > 0) {
    if (!ALLOWED_PROOF_TYPES.has(proofFile.type)) {
      return {
        ok: false,
        error: "Payment proof must be a JPG, PNG, or PDF file.",
      };
    }
    if (proofFile.size > MAX_PROOF_BYTES) {
      return {
        ok: false,
        error: "Payment proof file size must be 5 MB or less.",
      };
    }
  }

  const d = parsed.data;
  const amount = roundMoney(d.amount);
  const payment_number = generateDocNumber("PAY", d.payment_date);

  const { data: payment, error: payErr } = await ctx.supabase
    .from("payments")
    .insert({
      payment_number,
      party_type: d.party_type,
      customer_id: d.party_type === "customer" ? d.party_id : null,
      supplier_id: d.party_type === "supplier" ? d.party_id : null,
      payment_date: d.payment_date,
      amount,
      payment_mode: d.payment_mode,
      reference_number: d.reference_number || null,
      verification_status: "verified",
      notes: d.notes || null,
      created_by: ctx.adminId,
    })
    .select("id")
    .single();

  if (payErr || !payment) {
    return { ok: false, error: payErr?.message ?? "Failed to record payment." };
  }

  // Optional proof upload to private storage bucket
  if (proofFile instanceof File && proofFile.size > 0) {
    const ext = proofFile.name.split(".").pop()?.toLowerCase() || "bin";
    const safePath = `${d.party_type}/${payment.id}/${Date.now()}.${ext}`;
    const { error: uploadErr } = await ctx.supabase.storage
      .from("payment-proofs")
      .upload(safePath, proofFile, {
        contentType: proofFile.type,
        upsert: false,
      });

    if (!uploadErr) {
      await ctx.supabase.from("payment_proofs").insert({
        payment_id: payment.id,
        file_path: safePath,
        file_name: proofFile.name,
        mime_type: proofFile.type,
        file_size_bytes: proofFile.size,
        status: "verified",
        reviewed_by: ctx.adminId,
        reviewed_at: new Date().toISOString(),
      });
    }
  }

  // FIFO allocation to open invoices/bills
  let remaining = amount;
  if (d.party_type === "customer") {
    const { data: openSales } = await ctx.supabase
      .from("sales")
      .select("id, total_sale_amount, paid_amount, due_amount")
      .eq("customer_id", d.party_id)
      .is("deleted_at", null)
      .neq("payment_status", "paid")
      .order("sale_date", { ascending: true })
      .order("created_at", { ascending: true });

    for (const s of openSales ?? []) {
      if (remaining <= 0) break;
      const due = roundMoney(Number(s.due_amount));
      if (due <= 0) continue;
      const alloc = roundMoney(Math.min(remaining, due));
      const nextPaid = roundMoney(Number(s.paid_amount) + alloc);
      const nextStatus = computePaymentStatus(Number(s.total_sale_amount), nextPaid);

      await ctx.supabase
        .from("sales")
        .update({ paid_amount: nextPaid, payment_status: nextStatus })
        .eq("id", s.id);

      await ctx.supabase.from("payment_allocations").insert({
        payment_id: payment.id,
        sale_id: s.id,
        allocated_amount: alloc,
      });

      remaining = roundMoney(remaining - alloc);
    }
  } else {
    const { data: openPurchases } = await ctx.supabase
      .from("purchases")
      .select("id, grand_total, paid_amount, due_amount")
      .eq("supplier_id", d.party_id)
      .is("deleted_at", null)
      .neq("payment_status", "paid")
      .order("purchase_date", { ascending: true })
      .order("created_at", { ascending: true });

    for (const p of openPurchases ?? []) {
      if (remaining <= 0) break;
      const due = roundMoney(Number(p.due_amount));
      if (due <= 0) continue;
      const alloc = roundMoney(Math.min(remaining, due));
      const nextPaid = roundMoney(Number(p.paid_amount) + alloc);
      const nextStatus = computePaymentStatus(Number(p.grand_total), nextPaid);

      await ctx.supabase
        .from("purchases")
        .update({ paid_amount: nextPaid, payment_status: nextStatus })
        .eq("id", p.id);

      await ctx.supabase.from("payment_allocations").insert({
        payment_id: payment.id,
        purchase_id: p.id,
        allocated_amount: alloc,
      });

      remaining = roundMoney(remaining - alloc);
    }
  }

  await recordAuditLog(ctx, {
    action: "create_payment",
    entityType: "payment",
    entityId: payment.id,
    newData: {
      payment_number,
      party_type: d.party_type,
      party_id: d.party_id,
      amount,
      payment_mode: d.payment_mode,
    },
  });

  revalidatePath("/payments");
  revalidatePath("/sales");
  revalidatePath("/purchases");
  revalidatePath("/customer-ledger");
  revalidatePath("/supplier-ledger");
  revalidatePath("/dashboard");
  return { ok: true, message: `Payment ${payment_number} recorded.` };
}

export async function reversePaymentAction(
  id: string,
  reason: string
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const trimmed = reason.trim();
  if (trimmed.length < 2) {
    return { ok: false, error: "Reversal reason is required." };
  }

  const { data: payment } = await ctx.supabase
    .from("payments")
    .select("*")
    .eq("id", id)
    .single();

  if (!payment) return { ok: false, error: "Payment not found." };
  if (payment.is_reversed) return { ok: false, error: "Payment is already reversed." };

  const { data: allocs } = await ctx.supabase
    .from("payment_allocations")
    .select("*")
    .eq("payment_id", id);

  for (const a of allocs ?? []) {
    const allocAmt = roundMoney(Number(a.allocated_amount));
    if (a.sale_id) {
      const { data: sale } = await ctx.supabase
        .from("sales")
        .select("total_sale_amount, paid_amount")
        .eq("id", a.sale_id)
        .single();
      if (sale) {
        const nextPaid = Math.max(0, roundMoney(Number(sale.paid_amount) - allocAmt));
        await ctx.supabase
          .from("sales")
          .update({
            paid_amount: nextPaid,
            payment_status: computePaymentStatus(Number(sale.total_sale_amount), nextPaid),
          })
          .eq("id", a.sale_id);
      }
    } else if (a.purchase_id) {
      const { data: pur } = await ctx.supabase
        .from("purchases")
        .select("grand_total, paid_amount")
        .eq("id", a.purchase_id)
        .single();
      if (pur) {
        const nextPaid = Math.max(0, roundMoney(Number(pur.paid_amount) - allocAmt));
        await ctx.supabase
          .from("purchases")
          .update({
            paid_amount: nextPaid,
            payment_status: computePaymentStatus(Number(pur.grand_total), nextPaid),
          })
          .eq("id", a.purchase_id);
      }
    }
  }

  const { error } = await ctx.supabase
    .from("payments")
    .update({
      is_reversed: true,
      reversed_at: new Date().toISOString(),
      reversal_reason: trimmed,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "reverse_payment",
    entityType: "payment",
    entityId: id,
    newData: { reversal_reason: trimmed },
  });

  revalidatePath("/payments");
  revalidatePath("/sales");
  revalidatePath("/purchases");
  revalidatePath("/customer-ledger");
  revalidatePath("/supplier-ledger");
  revalidatePath("/dashboard");
  return { ok: true, message: "Payment reversed and invoice balances restored." };
}
