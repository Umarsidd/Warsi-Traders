import * as React from "react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-base text-stone-900 focus:border-[#790D26] focus:outline-none focus:ring-2 focus:ring-[#790D26]/20 disabled:cursor-not-allowed disabled:bg-stone-100 sm:text-sm",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";
