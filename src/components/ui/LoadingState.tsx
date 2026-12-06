import { Card, CardContent } from "@/components/ui/card";

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return (
    <Card>
      <CardContent className="space-y-3 p-4 sm:p-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded-xl bg-stone-100"
          />
        ))}
      </CardContent>
    </Card>
  );
}
