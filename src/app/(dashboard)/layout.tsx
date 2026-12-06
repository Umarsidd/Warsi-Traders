import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let adminEmail = "setup@warsitraders.in";
  let adminRole = "owner";

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login");
    }

    const { data: admin } = await supabase
      .from("admins")
      .select("email, role, is_active, deleted_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!admin || !admin.is_active || admin.deleted_at) {
      redirect("/login");
    }

    adminEmail = admin.email;
    adminRole = admin.role;
  }

  return (
    <AppShell
      title="Warsi Traders"
      adminEmail={adminEmail}
      adminRole={adminRole}
    >
      {children}
    </AppShell>
  );
}
