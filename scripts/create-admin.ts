/**
 * One-time, idempotent initial admin provisioning script for Warsi Traders ERP.
 *
 * Usage:
 *   node --env-file=.env scripts/create-admin.ts
 *
 * Environment variables required:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   INITIAL_ADMIN_EMAIL     (defaults to admin123@gmail.com)
 *   INITIAL_ADMIN_PASSWORD  (defaults to WarsiAdmin#2026)
 */

import { createClient } from "@supabase/supabase-js";

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminEmail = (
    process.env.INITIAL_ADMIN_EMAIL || "admin123@gmail.com"
  )
    .trim()
    .toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "WarsiAdmin#2026";

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "ERROR: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  console.log(`Checking Supabase Auth for initial admin: ${adminEmail}`);

  // 1. Find existing auth user by email (paginated)
  let existingUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
  let page = 1;
  const perPage = 100;

  while (!existingUser) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      console.error("ERROR: Failed to list Supabase Auth users:", error.message);
      process.exit(1);
    }
    const found = data.users.find(
      (u) => u.email?.toLowerCase() === adminEmail
    );
    if (found) {
      existingUser = found;
      break;
    }
    if (data.users.length < perPage) break;
    page += 1;
  }

  let authUserId: string;

  if (!existingUser) {
    // Create new admin auth user with verified email & must_change_password flag
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email: adminEmail,
        password: adminPassword,
        email_confirm: true,
        user_metadata: {
          role: "owner",
          must_change_password: true,
        },
        app_metadata: {
          role: "owner",
        },
      });

    if (createErr || !created.user) {
      console.error(
        "ERROR: Failed to create admin auth user:",
        createErr?.message ?? "Unknown error"
      );
      process.exit(1);
    }

    authUserId = created.user.id;
    console.log(`Created Supabase Auth user (id=${authUserId}, email_confirm=true).`);
  } else {
    authUserId = existingUser.id;
    // Safely reconcile metadata & email verification without overwriting a changed password
    const currentMeta = existingUser.user_metadata ?? {};
    const { error: updateErr } = await supabase.auth.admin.updateUserById(
      authUserId,
      {
        email_confirm: true,
        user_metadata: {
          ...currentMeta,
          role: "owner",
          must_change_password:
            typeof currentMeta.must_change_password === "boolean"
              ? currentMeta.must_change_password
              : true,
        },
        app_metadata: {
          role: "owner",
        },
      }
    );

    if (updateErr) {
      console.error(
        "ERROR: Failed to reconcile existing auth user:",
        updateErr.message
      );
      process.exit(1);
    }
    console.log(`Reconciled existing Supabase Auth user (id=${authUserId}).`);
  }

  // 2. Upsert into public.admins if migrations have been applied
  const { data: existingAdmin, error: selectErr } = await supabase
    .from("admins")
    .select("id, must_change_password")
    .eq("user_id", authUserId)
    .maybeSingle();

  if (selectErr) {
    if (
      selectErr.message.includes("Could not find the table") ||
      selectErr.message.includes("does not exist")
    ) {
      console.warn(
        "WARNING: public.admins table not found in Supabase yet. Please run supabase/migrations/0001_initial_schema.sql, 0002_rls_and_storage.sql, and 0003_auth_security.sql in your Supabase SQL Editor, then re-run this script."
      );
      return;
    }
    console.error("ERROR: Failed querying public.admins:", selectErr.message);
    process.exit(1);
  }

  if (!existingAdmin) {
    const { error: insertErr } = await supabase.from("admins").insert({
      user_id: authUserId,
      email: adminEmail,
      role: "owner",
      is_active: true,
      must_change_password: true,
    });

    if (insertErr) {
      console.error("ERROR: Failed inserting into public.admins:", insertErr.message);
      process.exit(1);
    }
    console.log("Inserted initial owner record into public.admins.");
  } else {
    const { error: adminUpdateErr } = await supabase
      .from("admins")
      .update({
        email: adminEmail,
        role: "owner",
        is_active: true,
        deleted_at: null,
      })
      .eq("id", existingAdmin.id);

    if (adminUpdateErr) {
      console.error(
        "ERROR: Failed updating public.admins:",
        adminUpdateErr.message
      );
      process.exit(1);
    }
    console.log("Reconciled existing owner record in public.admins (no duplicate created).");
  }

  console.log("Admin provisioning completed successfully.");
}

main().catch((err) => {
  console.error("Unexpected error during admin provisioning:", err instanceof Error ? err.message : err);
  process.exit(1);
});
