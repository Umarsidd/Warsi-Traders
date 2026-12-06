import Link from "next/link";
import {
  Database,
  KeyRound,
  LogOut,
  Shield,
  Smartphone,
  UserCheck,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";
import { logoutAction } from "@/app/login/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/PageHeader";
import type { BusinessSettings } from "@/types/database";
import { SettingsFormClient } from "./SettingsFormClient";

export default async function SettingsPage() {
  let settings: BusinessSettings | null = null;
  let canEdit = false;
  let adminEmail = "admin@warsitraders.in";
  let adminRole = "owner";

  if (isSupabaseConfigured()) {
    const [supabase, session] = await Promise.all([
      createClient(),
      verifyAdminSession(),
    ]);
    canEdit = session?.role === "owner";
    if (session) {
      adminEmail = session.email;
      adminRole = session.role;
    }
    const { data } = await supabase
      .from("business_settings")
      .select("*")
      .limit(1)
      .maybeSingle();
    settings = (data ?? null) as BusinessSettings | null;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Business profile, preferences, receipts, inventory, security, and data management"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Settings" }]}
        actions={<Badge variant="success">Supabase Auth + RLS</Badge>}
      />

      {/* Persisted Business, Preferences, Receipt, Inventory & Appearance Form */}
      <SettingsFormClient settings={settings} canEdit={canEdit} />

      {/* Section: Account & Security */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#790D26]" />
              Account &amp; Session
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-xl bg-[#F7F8FA] p-3 space-y-1">
              <p className="text-xs text-[#6B7280]">Signed In Admin</p>
              <p className="font-bold text-[#202124]">{adminEmail}</p>
              <p className="text-xs uppercase font-semibold text-[#790D26]">
                Role: {adminRole}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/change-password"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#202124] hover:bg-[#F7F8FA]"
              >
                <KeyRound className="h-4 w-4 text-[#790D26]" />
                Change Password
              </Link>
              <form action={logoutAction}>
                <Button type="submit" variant="danger" size="sm">
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#15803D]" />
              Security &amp; Access Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs sm:text-sm text-[#6B7280]">
            <p>
              • HttpOnly server-verified Supabase SSR cookies with automatic token
              refresh.
            </p>
            <p>
              • Every API &amp; Server Action enforces server-side{" "}
              <code className="rounded bg-stone-100 px-1 py-0.5 text-xs">
                verifyAdminSession()
              </code>{" "}
              and PostgreSQL RLS.
            </p>
            <p>
              • Login &amp; password recovery are rate-limited (5 attempts / 15 min).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Section: Data Management & PWA Install */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#790D26]" />
              Data Management &amp; Exports
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#6B7280]">
            <p>
              All financial records are stored in Supabase PostgreSQL with immutable
              audit logs. Export operational summaries or print statements anytime.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/reports"
                className="inline-flex min-h-[40px] items-center rounded-xl bg-[#790D26] px-4 text-xs font-semibold text-white hover:bg-[#57091C]"
              >
                Open Reports &amp; CSV Export
              </Link>
              <Link
                href="/profit-loss"
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#202124] hover:bg-[#F7F8FA]"
              >
                View P&amp;L Statement
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#790D26]" />
              Install on iPhone &amp; Android (PWA)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 text-xs text-[#202124]">
            <div className="rounded-xl border border-[#790D26]/15 bg-[#FFF9F1] p-3 space-y-1">
              <p className="font-bold text-[#790D26]">iPhone (Safari)</p>
              <p>Share button → &ldquo;Add to Home Screen&rdquo; → Add.</p>
            </div>
            <div className="rounded-xl border border-[#790D26]/15 bg-[#FFF9F1] p-3 space-y-1">
              <p className="font-bold text-[#790D26]">Android (Chrome)</p>
              <p>Menu (⋮) → &ldquo;Install App&rdquo; or &ldquo;Add to Home screen&rdquo;.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
