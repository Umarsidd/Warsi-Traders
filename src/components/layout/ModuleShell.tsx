import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModuleShellProps {
  title: string;
  description: string;
  phase: string;
}

export function ModuleShell({ title, description, phase }: ModuleShellProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            {title}
          </h2>
          <p className="text-xs text-stone-500 sm:text-sm">{description}</p>
        </div>
        <Badge variant="cream">{phase}</Badge>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-5 sm:p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF9F1] text-[#790D26]">
            <Layers className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-stone-900">
              {title} — Scheduled for {phase}
            </p>
            <p className="text-sm text-stone-600">
              Database tables and Row Level Security policies for this module are
              already deployed in{" "}
              <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">
                supabase/migrations/0001_initial_schema.sql
              </code>
              . Ask to build {phase} to enable full CRUD and calculations here.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#790D26] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5E0A1D]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
