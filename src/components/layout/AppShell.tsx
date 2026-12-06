"use client";

import { useState } from "react";
import { Header } from "./Header";
import { MobileBottomNav } from "./MobileBottomNav";
import { SidebarDrawer } from "./SidebarDrawer";
import { cn } from "@/lib/utils";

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
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#F7F8FA]">
      <SidebarDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        adminEmail={adminEmail}
        adminRole={adminRole}
      />

      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[72px]" : "lg:pl-64"
        )}
      >
        <Header
          title={title}
          adminEmail={adminEmail}
          adminRole={adminRole}
          onMenuOpen={() => setDrawerOpen(true)}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />

        <main className="flex-1 px-3 py-4 pb-24 sm:px-5 lg:px-8 lg:py-6 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      <MobileBottomNav onMoreOpen={() => setDrawerOpen(true)} />
    </div>
  );
}
