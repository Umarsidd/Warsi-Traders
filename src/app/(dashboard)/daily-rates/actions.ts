"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAuditLog, requireAdminContext } from "@/lib/erp/helpers";
import type { ActionResult } from "@/types/database";

const rateSchema = z.object({
  rate_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date is required"),
  purchase_rate_per_kg: z.coerce
    .number()
    .finite()
    .positive("Rate per Kg must be greater than 0"),
  notes: z.string().trim().optional(),
});

export async function saveDailyRateAction(
  formData: FormData
): Promise<ActionResult> {
  const auth = await requireAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { ctx } = auth;

  const parsed = rateSchema.safeParse({
    rate_date: formData.get("rate_date"),
    purchase_rate_per_kg: formData.get("purchase_rate_per_kg"),
    notes: formData.get("notes") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid daily rate.",
    };
  }

  const { rate_date, purchase_rate_per_kg, notes } = parsed.data;
  const { data, error } = await ctx.supabase
    .from("daily_rates")
    .upsert(
      {
        rate_date,
        purchase_rate_per_kg,
        notes: notes || null,
        created_by: ctx.adminId,
      },
      { onConflict: "rate_date" }
    )
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  await recordAuditLog(ctx, {
    action: "upsert_daily_rate",
    entityType: "daily_rate",
    entityId: data?.id ?? null,
    newData: { rate_date, purchase_rate_per_kg, notes },
  });

  revalidatePath("/daily-rates");
  revalidatePath("/dashboard");
  revalidatePath("/sales");
  return { ok: true, message: `Rate for ${rate_date} saved.` };
}
