"use client";

import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastMessage {
  type: "ok" | "err";
  text: string;
}

interface ToastNotificationProps {
  toast: ToastMessage | null;
  onDismiss?: () => void;
}

export function ToastNotification({ toast, onDismiss }: ToastNotificationProps) {
  if (!toast) return null;

  const isOk = toast.type === "ok";

  return (
    <div
      role={isOk ? "status" : "alert"}
      className={`no-print flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
        isOk
          ? "border-emerald-200 bg-emerald-50 text-[#15803D]"
          : "border-red-200 bg-red-50 text-[#DC2626]"
      }`}
    >
      <div className="flex items-center gap-2">
        {isOk ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0" />
        )}
        <span>{toast.text}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded-lg p-1 hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
