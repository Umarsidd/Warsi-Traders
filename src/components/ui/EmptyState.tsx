import { type LucideIcon, Inbox } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF9F1] text-[#790D26]">
          <Icon className="h-6 w-6" />
        </div>
        <p className="text-sm font-bold text-[#202124]">{title}</p>
        {description && (
          <p className="max-w-sm text-xs text-[#6B7280]">{description}</p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}
