"use client";

import { useMemo, useState } from "react";
import { BookUser, Printer } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { PrintDocumentModal } from "@/components/print/PrintDocumentModal";
import { LedgerStatementDocument } from "@/components/print/DocumentTemplates";
import { formatDateIN, formatINR, roundMoney } from "@/lib/utils";
import type { BusinessSettings } from "@/types/database";

export interface LedgerParty {
  id: string;
  code: string;
  name: string;
  opening_balance: number;
}

export interface LedgerTransaction {
  id: string;
  party_id: string;
  date: string;
  created_at: string;
  ref: string;
  description: string;
  debit: number;
  credit: number;
}

interface PartyLedgerClientProps {
  title: string;
  subtitle: string;
  partyLabel: string;
  debitLabel: string;
  creditLabel: string;
  parties: LedgerParty[];
  transactions: LedgerTransaction[];
  initialPartyId?: string;
  settings?: Partial<BusinessSettings> | null;
}

export function PartyLedgerClient({
  title,
  subtitle,
  partyLabel,
  debitLabel,
  creditLabel,
  parties,
  transactions,
  initialPartyId,
  settings = null,
}: PartyLedgerClientProps) {
  const defaultId =
    initialPartyId && parties.some((p) => p.id === initialPartyId)
      ? initialPartyId
      : parties[0]?.id ?? "";
  const [selectedId, setSelectedId] = useState<string>(defaultId);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [printOpen, setPrintOpen] = useState(false);

  const selectedParty = parties.find((p) => p.id === selectedId) ?? null;

  const statement = useMemo(() => {
    if (!selectedParty) {
      return {
        effectiveOpening: 0,
        rows: [],
        totalDebit: 0,
        totalCredit: 0,
        closing: 0,
      };
    }

    const partyTx = transactions
      .filter((t) => t.party_id === selectedParty.id)
      .sort((a, b) =>
        a.date !== b.date
          ? a.date.localeCompare(b.date)
          : a.created_at.localeCompare(b.created_at)
      );

    let effectiveOpening = roundMoney(Number(selectedParty.opening_balance));
    const inRange: LedgerTransaction[] = [];

    for (const t of partyTx) {
      if (fromDate && t.date < fromDate) {
        effectiveOpening = roundMoney(effectiveOpening + t.debit - t.credit);
        continue;
      }
      if (toDate && t.date > toDate) {
        continue;
      }
      inRange.push(t);
    }

    let running = effectiveOpening;
    let totalDebit = 0;
    let totalCredit = 0;

    const rows = inRange.map((t) => {
      totalDebit = roundMoney(totalDebit + t.debit);
      totalCredit = roundMoney(totalCredit + t.credit);
      running = roundMoney(running + t.debit - t.credit);
      return { ...t, balance: running };
    });

    return {
      effectiveOpening,
      rows,
      totalDebit,
      totalCredit,
      closing: running,
    };
  }, [selectedParty, transactions, fromDate, toDate]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: title }]}
        actions={
          selectedParty ? (
            <Button type="button" variant="secondary" onClick={() => setPrintOpen(true)}>
              <Printer className="h-4 w-4" />
              Print Statement
            </Button>
          ) : null
        }
      />

      {parties.length === 0 ? (
        <EmptyState
          icon={BookUser}
          title={`No ${partyLabel.toLowerCase()}s found`}
          description={`Add a ${partyLabel.toLowerCase()} first to view their ledger statement.`}
        />
      ) : (
        <>
          <FilterPanel>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#6B7280]">
                  Select {partyLabel}
                </label>
                <Select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">From</label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B7280]">To</label>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>
          </FilterPanel>

          {selectedParty && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-[#6B7280]">Opening Balance</p>
                    <p className="mt-1 text-base font-bold text-[#202124] tabular-nums">
                      {formatINR(statement.effectiveOpening)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-[#6B7280]">{debitLabel}</p>
                    <p className="mt-1 text-base font-bold text-[#202124] tabular-nums">
                      {formatINR(statement.totalDebit)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-[#6B7280]">{creditLabel}</p>
                    <p className="mt-1 text-base font-bold text-[#15803D] tabular-nums">
                      {formatINR(statement.totalCredit)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-[#790D26]/20 bg-[#FFF9F1]">
                  <CardContent className="p-3.5">
                    <p className="text-xs font-semibold text-[#790D26]">
                      Closing Balance
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#790D26] tabular-nums">
                      {formatINR(statement.closing)}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>{selectedParty.name} — Statement</CardTitle>
                </CardHeader>
                <CardContent>
                  {statement.rows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#6B7280]">
                      No transactions recorded in this range.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5E7EB]">
                      {statement.rows.map((r) => (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#202124]">
                                {r.ref}
                              </span>
                              <Badge variant={r.debit > 0 ? "warning" : "success"}>
                                {r.debit > 0 ? debitLabel : creditLabel}
                              </Badge>
                            </div>
                            <p className="text-xs text-[#6B7280]">
                              {formatDateIN(r.date)} • {r.description}
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-bold text-[#202124]">
                              {r.debit > 0
                                ? `+${formatINR(r.debit)}`
                                : `-${formatINR(r.credit)}`}
                            </p>
                            <p className="text-xs text-[#6B7280]">
                              Bal: {formatINR(r.balance)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <PrintDocumentModal
                open={printOpen}
                onClose={() => setPrintOpen(false)}
                title={`${title} — ${selectedParty.name}`}
                defaultLayout={settings?.print_layout ?? "a4"}
              >
                {(layout) => (
                  <LedgerStatementDocument
                    title={title}
                    partyName={selectedParty.name}
                    partyCode={selectedParty.code}
                    openingBalance={statement.effectiveOpening}
                    totalDebit={statement.totalDebit}
                    totalCredit={statement.totalCredit}
                    closingBalance={statement.closing}
                    debitLabel={debitLabel}
                    creditLabel={creditLabel}
                    rows={statement.rows}
                    settings={settings}
                    layout={layout}
                  />
                )}
              </PrintDocumentModal>
            </>
          )}
        </>
      )}
    </div>
  );
}
