"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, LogOut, Menu, PanelLeft, ShieldCheck } from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "./nav-config";
import { logoutAction } from "@/app/login/actions";

interface HeaderProps {
  title?: string;
  adminEmail?: string;
  adminRole?: string;
  onMenuOpen: () => void;
  onToggleCollapse?: () => void;
}

export function Header({
  title = "Warsi Traders",
  adminEmail = "admin@warsitraders.in",
  adminRole = "owner",
  onMenuOpen,
  onToggleCollapse,
}: HeaderProps) {
  const pathname = usePathname();
  const activeItem = SIDEBAR_NAV_ITEMS.find(
    (item) =>
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(item.href))
  );
  const pageTitle = activeItem?.label ?? title;

  return (
    <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E5E7EB] bg-white px-3 text-[#202124] shadow-2xs pt-safe lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onMenuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#202124] hover:bg-[#F7F8FA] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-9 w-9 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#202124] lg:flex"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="h-4.5 w-4.5" />
          </button>
        )}

        <div className="min-w-0">
          <div className="hidden items-center gap-1 text-[11px] font-medium text-[#6B7280] sm:flex">
            <Link href="/dashboard" className="hover:text-[#790D26]">
              Warsi Traders
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="truncate text-[#202124]">{pageTitle}</span>
          </div>
          <h1 className="truncate text-sm font-bold tracking-tight text-[#202124] sm:text-base">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <Link
          href="/daily-rates"
          className="hidden min-h-[34px] items-center rounded-full border border-[#790D26]/20 bg-[#FFF9F1] px-3 py-1 text-xs font-semibold text-[#790D26] hover:bg-[#F7ECD9] sm:inline-flex"
        >
          Daily Rate
        </Link>

        <Link
          href="/inventory"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#790D26]"
          aria-label="Stock alerts"
          title="Stock alerts & inventory"
        >
          <Bell className="h-4.5 w-4.5" />
        </Link>

        <Link
          href="/settings"
          className="hidden items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-xs hover:border-[#790D26]/30 md:flex"
          title="Account & Settings"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#790D26]" />
          <span className="max-w-[140px] truncate font-semibold text-[#202124]">
            {adminEmail}
          </span>
          <span className="rounded bg-[#790D26]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#790D26]">
            {adminRole}
          </span>
        </Link>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B7280] hover:bg-red-50 hover:text-[#DC2626]"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </header>
  );
}
