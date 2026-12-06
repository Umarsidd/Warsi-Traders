"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExportRow {
  metric: string;
  value: string;
}

export function ReportsExportButton({
  rows,
  filename,
}: {
  rows: ExportRow[];
  filename: string;
}) {
  function handleDownload() {
    const csv = [
      "Metric,Value",
      ...rows.map(
        (r) =>
          `"${r.metric.replace(/"/g, '""')}","${r.value.replace(/"/g, '""')}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" onClick={() => window.print()}>
        <Printer className="h-4 w-4" />
        Print / PDF
      </Button>
      <Button type="button" variant="secondary" onClick={handleDownload}>
        <Download className="h-4 w-4" />
        Export CSV
      </Button>
    </div>
  );
}
