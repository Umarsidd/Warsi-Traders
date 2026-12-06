"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";
import {
  checkRateLimit,
  clearRateLimit,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const resetSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email address."),
});

export interface AuthActionState {
  error?: string;
  success?: string;
}

async function getRateLimitKey(prefix: string, email: string): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${prefix}:${email.toLowerCase()}:${forwarded}`;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const rateKey = await getRateLimitKey("login", normalizedEmail);
  const limitCheck = checkRateLimit(rateKey);

  if (!limitCheck.allowed) {
    const mins = Math.max(1, Math.ceil((limitCheck.retryAfterSeconds ?? 60) / 60));
    return {
      error: `Too many failed login attempts. Please try again in ${mins} minute(s).`,
    };
  }

  let mustChange = false;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      recordFailedAttempt(rateKey);
      return { error: "Invalid email or password." };
    }

    const adminSession = await verifyAdminSession();
    if (!adminSession) {
      await supabase.auth.signOut();
      recordFailedAttempt(rateKey);
      return {
        error:
          "Access denied. Your account is not registered as an active Warsi Traders administrator.",
      };
    }

    mustChange = adminSession.mustChangePassword;
  } catch {
    return {
      error: "Unable to connect to authentication service. Please try again.",
    };
  }

  clearRateLimit(rateKey);
  revalidatePath("/", "layout");

  if (mustChange) {
    redirect("/change-password");
  }

  redirect("/dashboard");
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error: "Supabase is not configured yet. Please set up .env first.",
    };
  }

  const parsed = resetSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email." };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const rateKey = await getRateLimitKey("reset", normalizedEmail);
  const limitCheck = checkRateLimit(rateKey);
  if (!limitCheck.allowed) {
    return {
      error: "Too many password reset requests. Please wait before trying again.",
    };
  }
  recordFailedAttempt(rateKey);

  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: `${appUrl}/change-password`,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("smtp") || msg.includes("email") || msg.includes("mail") || error.status === 500) {
      return {
        error:
          "Password reset email could not be sent because custom SMTP is not configured in Supabase (Authentication → Email → SMTP Settings). Configure SMTP in Supabase Dashboard to enable email delivery.",
      };
    }
    return { error: error.message };
  }

  // Never reveal whether an arbitrary email address has an account
  return {
    success:
      "If an administrator account is registered for that email, a password reset link has been sent.",
  };
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
