import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FilterPanelProps {
  children: React.ReactNode;
  className?: string;
}

export function FilterPanel({ children, className }: FilterPanelProps) {
  return (
    <Card className={cn("no-print", className)}>
      <CardContent className="p-3.5 sm:p-4">{children}</CardContent>
    </Card>
  );
}
