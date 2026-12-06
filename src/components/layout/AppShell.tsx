"use client";

import { useState } from "react";
import { MobileHeader } from "./MobileHeader";
import { MobileBottomNav } from "./MobileBottomNav";
import { SidebarDrawer } from "./SidebarDrawer";

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  adminEmail?: string;
  adminRole?: string;
}

export function AppShell({
  children,
  title = "Warsi Traders",
  adminEmail,
  adminRole,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-[#F7F5F2] overflow-x-hidden">
      <SidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        adminEmail={adminEmail}
        adminRole={adminRole}
      />

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <MobileHeader
          title={title}
          onMenuOpen={() => setDrawerOpen(true)}
        />

        <main className="flex-1 px-3 py-4 pb-24 sm:px-5 lg:px-8 lg:py-6 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <MobileBottomNav onMoreOpen={() => setDrawerOpen(true)} />
    </div>
  );
}
