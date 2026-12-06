import { Smartphone, Shield, Store } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/auth/admin-check";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { BusinessSettings } from "@/types/database";
import { SettingsFormClient } from "./SettingsFormClient";

export default async function SettingsPage() {
  let settings: BusinessSettings | null = null;
  let canEdit = false;

  if (isSupabaseConfigured()) {
    const [supabase, session] = await Promise.all([
      createClient(),
      verifyAdminSession(),
    ]);
    canEdit = session?.role === "owner";
    const { data } = await supabase
      .from("business_settings")
      .select("*")
      .limit(1)
      .maybeSingle();
    settings = (data ?? null) as BusinessSettings | null;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Business Settings &amp; App Install
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">
            Warsi Traders configuration and mobile PWA installation guide
          </p>
        </div>
        <Badge variant="success">Supabase Auth + RLS</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-[#790D26]" />
            Business Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsFormClient settings={settings} canEdit={canEdit} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#790D26]" />
            Install on iPhone &amp; Android (PWA)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm text-stone-700">
          <div className="rounded-xl bg-[#FFF9F1] p-4 border border-[#790D26]/15 space-y-2">
            <p className="font-bold text-[#790D26]">iPhone (Safari)</p>
            <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
              <li>Open Warsi Traders in Safari.</li>
              <li>Tap the Share button at the bottom bar.</li>
              <li>Scroll and tap &ldquo;Add to Home Screen&rdquo;.</li>
              <li>Tap &ldquo;Add&rdquo; to launch full-screen.</li>
            </ol>
          </div>
          <div className="rounded-xl bg-[#FFF9F1] p-4 border border-[#790D26]/15 space-y-2">
            <p className="font-bold text-[#790D26]">Android (Chrome)</p>
            <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
              <li>Open Warsi Traders in Chrome.</li>
              <li>Tap the three-dot menu (⋮) in the top right.</li>
              <li>Tap &ldquo;Install App&rdquo; or &ldquo;Add to Home screen&rdquo;.</li>
              <li>Confirm to install the standalone app.</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#15803D]" />
            Offline &amp; Financial Cache Policy
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-stone-600">
          Sensitive financial data, ledgers, and payment proofs are never stored
          in public offline caches. All figures are fetched securely over HTTPS
          for authenticated admins only.
        </CardContent>
      </Card>
    </div>
  );
}
