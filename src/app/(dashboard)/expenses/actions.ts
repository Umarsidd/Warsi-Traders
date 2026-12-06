"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  generateDocNumber,
  recordAuditLog,
  requireAdminContext,
} from "@/lib/erp/helpers";
import { roundMoney } from "@/lib/utils";
import type { ActionResult } from "@/types/database";

const expenseSchema = z.object({
  id: z.string().uuid().optional(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required"),
  category_id: z.string().uuid("Select an expense category"),
  description: z.string().trim().min(2, "Description is required"),
  amount: z.coerce.number().finite().positive("Amount must be > 0"),
  payment_mode: z.enum(["cash", "upi", "bank_transfer", "other"]),
  notes: z.string().trim().optional(),
});

export async function saveExpenseAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = expenseSchema.safeParse({
    id: formData.get("id") || undefined,
    expense_date: formData.get("expense_date"),
    category_id: formData.get("category_id"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    payment_mode: formData.get("payment_mode") || "cash",
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid expense data.",
    };
  }

  const d = parsed.data;
  const amount = roundMoney(d.amount);

  if (d.id) {
    const { error } = await ctx.supabase
      .from("expenses")
      .update({
        expense_date: d.expense_date,
        category_id: d.category_id,
        description: d.description,
        amount,
        payment_mode: d.payment_mode,
        notes: d.notes || null,
      })
      .eq("id", d.id);

    if (error) return { ok: false, error: error.message };

    await recordAuditLog(ctx, {
      action: "update_expense",
      entityType: "expense",
      entityId: d.id,
      newData: { amount, description: d.description, expense_date: d.expense_date },
    });

    revalidatePath("/expenses");
    revalidatePath("/profit-loss");
    revalidatePath("/reports");
    return { ok: true, message: "Expense updated." };
  }

  const expense_number = generateDocNumber("EXP", d.expense_date);
  const { data: exp, error } = await ctx.supabase
    .from("expenses")
    .insert({
      expense_number,
      expense_date: d.expense_date,
      category_id: d.category_id,
      description: d.description,
      amount,
      payment_mode: d.payment_mode,
      notes: d.notes || null,
      created_by: ctx.adminId,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "create_expense",
    entityType: "expense",
    entityId: exp?.id ?? null,
    newData: { expense_number, amount, description: d.description },
  });

  revalidatePath("/expenses");
  revalidatePath("/profit-loss");
  revalidatePath("/reports");
  return { ok: true, message: `Expense ${expense_number} recorded.` };
}

export async function createExpenseAction(formData: FormData): Promise<ActionResult> {
  return saveExpenseAction(formData);
}

export async function deleteExpenseAction(id: string): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const { error } = await ctx.supabase
    .from("expenses")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "delete_expense",
    entityType: "expense",
    entityId: id,
  });

  revalidatePath("/expenses");
  revalidatePath("/profit-loss");
  revalidatePath("/reports");
  return { ok: true, message: "Expense deleted." };
}
