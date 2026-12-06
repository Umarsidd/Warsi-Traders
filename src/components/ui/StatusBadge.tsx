import { Badge } from "@/components/ui/badge";

type KnownStatus =
  | "paid"
  | "partial"
  | "unpaid"
  | "active"
  | "inactive"
  | "verified"
  | "pending_verification"
  | "rejected"
  | "reversed";

const STATUS_STYLE: Record<
  KnownStatus,
  { variant: "success" | "warning" | "danger" | "neutral" | "cream"; label: string }
> = {
  paid: { variant: "success", label: "Paid" },
  partial: { variant: "warning", label: "Partial" },
  unpaid: { variant: "danger", label: "Unpaid" },
  active: { variant: "success", label: "Active" },
  inactive: { variant: "neutral", label: "Inactive" },
  verified: { variant: "success", label: "Verified" },
  pending_verification: { variant: "warning", label: "Pending" },
  rejected: { variant: "danger", label: "Rejected" },
  reversed: { variant: "danger", label: "Reversed" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_STYLE[status as KnownStatus] ?? {
    variant: "neutral" as const,
    label: status,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
