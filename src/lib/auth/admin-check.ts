import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { AdminRole } from "@/types/database";

export interface VerifiedAdminSession {
  userId: string;
  email: string;
  role: AdminRole;
  mustChangePassword: boolean;
  adminsTableReady: boolean;
}

const VALID_ROLES = new Set<AdminRole>(["owner", "manager", "staff"]);

export async function verifyAdminSession(): Promise<VerifiedAdminSession | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email) {
    return null;
  }

  const { data: adminRecord, error: adminError } = await supabase
    .from("admins")
    .select("id, email, role, is_active, deleted_at, must_change_password")
    .eq("user_id", user.id)
    .maybeSingle();

  // If public.admins exists, enforce strict DB admin check
  if (!adminError) {
    if (!adminRecord || !adminRecord.is_active || adminRecord.deleted_at) {
      return null;
    }
    return {
      userId: user.id,
      email: adminRecord.email,
      role: (adminRecord.role as AdminRole) ?? "owner",
      mustChangePassword: Boolean(
        adminRecord.must_change_password ||
          user.user_metadata?.must_change_password === true
      ),
      adminsTableReady: true,
    };
  }

  // If public.admins table has not been migrated yet, verify server-signed app_metadata.role
  const tableMissing =
    adminError.message.includes("Could not find the table") ||
    adminError.message.includes("does not exist");

  if (!tableMissing) {
    return null;
  }

  const appRole = user.app_metadata?.role as AdminRole | undefined;
  if (!appRole || !VALID_ROLES.has(appRole)) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    role: appRole,
    mustChangePassword: user.user_metadata?.must_change_password === true,
    adminsTableReady: false,
  };
}
