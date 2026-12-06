"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";

const changePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[a-z]/, "Password must include at least one lowercase letter.")
      .regex(/[0-9]/, "Password must include at least one number.")
      .regex(
        /[^A-Za-z0-9]/,
        "Password must include at least one special character."
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine(
    (data) =>
      data.newPassword !== "Admin@123" &&
      data.newPassword !== "WarsiAdmin#2026",
    {
      message: "Please choose a new password different from the temporary initial password.",
      path: ["newPassword"],
    }
  );

export interface ChangePasswordState {
  error?: string;
}

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const session = await verifyAdminSession();
  if (!session) {
    redirect("/login");
  }

  const parsed = changePasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid password input.",
    };
  }

  const supabase = await createClient();

  const { error: updateAuthError } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
    data: {
      must_change_password: false,
    },
  });

  if (updateAuthError) {
    return { error: updateAuthError.message };
  }

  if (session.adminsTableReady) {
    await supabase
      .from("admins")
      .update({
        must_change_password: false,
        password_changed_at: new Date().toISOString(),
      })
      .eq("user_id", session.userId);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
