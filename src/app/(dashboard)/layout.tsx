import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";
import { AppShell } from "@/components/layout/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let adminEmail = "setup@warsitraders.in";
  let adminRole = "owner";

  if (isSupabaseConfigured()) {
    const session = await verifyAdminSession();

    if (!session) {
      redirect("/login");
    }

    if (session.mustChangePassword) {
      redirect("/change-password");
    }

    adminEmail = session.email;
    adminRole = session.role;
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
