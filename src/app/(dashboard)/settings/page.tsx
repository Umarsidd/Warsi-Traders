import { Smartphone, Shield, Store } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
          Business Settings &amp; App Install
        </h2>
        <p className="text-xs text-stone-500 sm:text-sm">
          Warsi Traders configuration and mobile PWA installation guide
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-[#790D26]" />
            Business Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-stone-700">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <span className="text-stone-500">Business Name</span>
            <span className="font-bold text-stone-900">Warsi Traders</span>
          </div>
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <span className="text-stone-500">Currency</span>
            <span className="font-semibold">INR (₹)</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Security Mode</span>
            <Badge variant="success">Supabase Auth + RLS</Badge>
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
