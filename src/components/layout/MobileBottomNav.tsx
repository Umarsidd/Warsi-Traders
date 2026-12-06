"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { BOTTOM_NAV_ITEMS } from "./nav-config";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  onMoreOpen: () => void;
}

export function MobileBottomNav({ onMoreOpen }: MobileBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md pb-safe lg:hidden"
    >
      <div className="grid grid-cols-5">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors",
                isActive
                  ? "text-[#790D26] font-bold"
                  : "text-stone-500 hover:text-stone-800"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  isActive ? "text-[#790D26]" : "text-stone-500"
                )}
              />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onMoreOpen}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-stone-500 hover:text-stone-800"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}
