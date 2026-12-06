import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#790D26]/40 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] min-h-[44px]",
  {
    variants: {
      variant: {
        default: "bg-[#790D26] text-white hover:bg-[#57091C] shadow-sm",
        secondary:
          "bg-[#FFF9F1] text-[#790D26] border border-[#790D26]/20 hover:bg-[#F7ECD9]",
        outline:
          "border border-[#E5E7EB] bg-white text-[#202124] hover:bg-[#F7F8FA]",
        ghost: "text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#202124]",
        danger: "bg-[#DC2626] text-white hover:bg-red-700 shadow-sm",
        success: "bg-[#15803D] text-white hover:bg-green-800 shadow-sm",
      },
      size: {
        default: "px-4 py-2.5",
        sm: "min-h-[38px] px-3 py-1.5 text-xs rounded-lg",
        lg: "min-h-[48px] px-6 py-3 text-base",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
