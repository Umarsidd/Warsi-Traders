import { type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: "default" | "burgundy" | "success" | "danger" | "warning";
  helper?: string;
  highlight?: boolean;
  className?: string;
}

const TONE_TEXT: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-[#202124]",
  burgundy: "text-[#790D26]",
  success: "text-[#15803D]",
  danger: "text-[#DC2626]",
  warning: "text-[#D97706]",
};

const TONE_ICON: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-[#790D26]",
  burgundy: "text-[#790D26]",
  success: "text-[#15803D]",
  danger: "text-[#DC2626]",
  warning: "text-[#D97706]",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
  helper,
  highlight = false,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        highlight && "border-[#790D26]/25 bg-[#FFF9F1]",
        className
      )}
    >
      <CardContent className="p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "text-xs font-semibold",
              highlight ? "text-[#790D26]" : "text-[#6B7280]"
            )}
          >
            {label}
          </span>
          {Icon && <Icon className={cn("h-4 w-4 shrink-0", TONE_ICON[tone])} />}
        </div>
        <p
          className={cn(
            "mt-2 text-lg font-extrabold tabular-nums sm:text-2xl",
            TONE_TEXT[tone]
          )}
        >
          {value}
        </p>
        {helper && (
          <p className="mt-1 text-[11px] text-[#6B7280]">{helper}</p>
        )}
      </CardContent>
    </Card>
  );
}
