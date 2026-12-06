"use client";

import { useState } from "react";
import { Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PrintDocumentModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  defaultLayout?: "a4" | "compact";
  children: (layout: "a4" | "compact") => React.ReactNode;
}

export function PrintDocumentModal({
  open,
  onClose,
  title,
  defaultLayout = "a4",
  children,
}: PrintDocumentModalProps) {
  const [layout, setLayout] = useState<"a4" | "compact">(defaultLayout);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4 print:static print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl print:max-h-none print:border-none print:shadow-none">
        {/* Toolbar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#F7F8FA] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[#202124]">{title}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLayout("a4")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-semibold transition-colors",
                  layout === "a4"
                    ? "bg-[#790D26] text-white"
                    : "text-[#6B7280] hover:text-[#202124]"
                )}
              >
                A4 Print
              </button>
              <button
                type="button"
                onClick={() => setLayout("compact")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-semibold transition-colors",
                  layout === "compact"
                    ? "bg-[#790D26] text-white"
                    : "text-[#6B7280] hover:text-[#202124]"
                )}
              >
                Compact (80mm)
              </button>
            </div>
            <Button type="button" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print / PDF
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7280] hover:bg-stone-200/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="overflow-y-auto p-4 sm:p-6 print:overflow-visible print:p-0">
          <div
            className={cn(
              "print-container mx-auto bg-white text-[#202124]",
              layout === "compact" ? "print-compact max-w-[340px]" : "max-w-2xl"
            )}
          >
            {children(layout)}
          </div>
        </div>
      </div>
    </div>
  );
}
