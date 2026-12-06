import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";
import { roundMoney } from "@/lib/utils";
import type { AdminRole, PaymentStatus } from "@/types/database";

export interface AdminContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  adminId: string | null;
  role: AdminRole;
  email: string;
}

/**
 * Verifies the active admin session and returns a ready Supabase server client
 * plus the matching `public.admins.id` for `created_by` and audit logging.
 */
export async function requireAdminContext(): Promise<
  { ok: true; ctx: AdminContext } | { ok: false; error: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const session = await verifyAdminSession();
  if (!session) {
    return { ok: false, error: "Unauthorized. Please sign in as an active admin." };
  }

  const supabase = await createClient();
  let adminId: string | null = null;

  if (session.adminsTableReady) {
    const { data } = await supabase
      .from("admins")
      .select("id")
      .eq("user_id", session.userId)
      .maybeSingle();
    adminId = data?.id ?? null;
  }

  return {
    ok: true,
    ctx: {
      supabase,
      userId: session.userId,
      adminId,
      role: session.role,
      email: session.email,
    },
  };
}

/**
 * Generates a collision-resistant document number such as `PUR-20261206-4821`.
 */
export function generateDocNumber(prefix: string, dateStr?: string): string {
  const cleanDate = (dateStr ?? new Date().toISOString().slice(0, 10)).replace(/-/g, "");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${cleanDate}-${suffix}`;
}

/**
 * Generates a short party code like `CUST-4821` or `SUP-4821`.
 */
export function generatePartyCode(prefix: "CUST" | "SUP"): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

/**
 * Computes invoice/bill payment status from total and paid amounts.
 */
export function computePaymentStatus(total: number, paid: number): PaymentStatus {
  const t = roundMoney(total);
  const p = roundMoney(paid);
  if (p <= 0) return "unpaid";
  if (p >= t) return "paid";
  return "partial";
}

/**
 * Writes an immutable audit log entry; never throws if audit logging fails.
 */
export async function recordAuditLog(
  ctx: AdminContext,
  params: {
    action: string;
    entityType: string;
    entityId?: string | null;
    oldData?: unknown;
    newData?: unknown;
  }
): Promise<void> {
  try {
    await ctx.supabase.from("audit_logs").insert({
      admin_id: ctx.adminId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      old_data: params.oldData ?? null,
      new_data: params.newData ?? null,
    });
  } catch {
    // Non-fatal: audit log failure should not break primary operation.
  }
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
