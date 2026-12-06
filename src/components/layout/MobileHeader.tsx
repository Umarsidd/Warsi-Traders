"use client";

import { Menu, Bell } from "lucide-react";
import Link from "next/link";

interface MobileHeaderProps {
  title?: string;
  onMenuOpen: () => void;
}

export function MobileHeader({
  title = "Warsi Traders",
  onMenuOpen,
}: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-[#790D26] px-3 text-white shadow-sm pt-safe lg:px-6">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onMenuOpen}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/daily-rates"
          className="hidden sm:inline-flex min-h-[36px] items-center rounded-full bg-[#FFF9F1]/15 px-3 py-1 text-xs font-semibold text-[#FFF9F1] hover:bg-[#FFF9F1]/25"
        >
          Daily Rate
        </Link>
        <Link
          href="/settings"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-white hover:bg-white/10"
          aria-label="Alerts and settings"
        >
          <Bell className="h-5 w-5" />
        </Link>
      </div>
    </header>
  );
}
