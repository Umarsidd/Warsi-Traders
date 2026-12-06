import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "bg-[#790D26]/10 text-[#790D26]",
        cream: "bg-[#FFF9F1] text-[#790D26] border border-[#790D26]/20",
        success: "bg-green-100 text-[#15803D]",
        danger: "bg-red-100 text-[#DC2626]",
        warning: "bg-amber-100 text-[#D97706]",
        neutral: "bg-stone-100 text-stone-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
