"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "./nav-config";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/login/actions";

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  adminEmail?: string;
  adminRole?: string;
}

export function SidebarDrawer({
  open,
  onClose,
  collapsed,
  onToggleCollapse,
  adminEmail = "admin@warsitraders.in",
  adminRole = "owner",
}: SidebarDrawerProps) {
  const pathname = usePathname();

  const renderNavContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#790D26] text-white">
      {/* Brand + Admin Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#57091C] bg-[#57091C]/40 px-3.5 py-3.5 pt-safe">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9F1] text-sm font-extrabold text-[#790D26] shadow-xs">
            WT
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                Warsi Traders
              </p>
              <p className="flex min-w-0 items-center gap-1 text-[11px] text-white/80">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FFF9F1]" />
                <span className="truncate">
                  <span className="capitalize">{adminRole}</span> • {adminEmail}
                </span>
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 lg:flex"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
      >
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                isCollapsed && "justify-center px-2",
                isActive
                  ? "bg-[#FFF9F1] font-semibold text-[#790D26] shadow-xs"
                  : "text-white/90 hover:bg-[#57091C]/70 hover:text-white"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-[#57091C] p-2.5 pb-safe">
        <form action={logoutAction}>
          <button
            type="submit"
            title="Logout"
            className={cn(
              "flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#57091C] px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#57091C]/80",
              isCollapsed && "px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        className={cn(
          "no-print hidden transition-[width] duration-200 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col",
          collapsed ? "lg:w-[72px]" : "lg:w-64"
        )}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {open && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-76 max-w-[85vw] flex-col shadow-2xl">
            {renderNavContent(false)}
          </div>
        </div>
      )}
    </>
  );
}
