"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "./nav-config";
import { cn } from "@/lib/utils";
// import { logoutAction } from "@/app/login/actions";

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  adminEmail?: string;
  adminRole?: string;
}

export function SidebarDrawer({
  open,
  onClose,
  adminEmail = "admin@warsitraders.in",
  adminRole = "owner",
}: SidebarDrawerProps) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col bg-[#790D26] text-white">
      {/* Brand + Admin Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/15 px-4 py-4 pt-safe">
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF9F1] text-sm font-extrabold text-[#790D26]">
            WT
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">
              Warsi Traders
            </p>
            <p className="flex min-w-0 items-center gap-1 text-xs text-white/75">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FFF9F1]" />
              <span className="truncate">
                <span className="capitalize">{adminRole}</span> • {adminEmail}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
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
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#FFF9F1] text-[#790D26] font-semibold shadow-xs"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logout (temporarily commented out for manual testing) */}
      {/*
      <div className="border-t border-white/15 p-3 pb-safe">
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </form>
      </div>
      */}
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {navContent}
      </aside>

      {/* Mobile Slide-out Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-76 max-w-[85vw] flex-col shadow-2xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
