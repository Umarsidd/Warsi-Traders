"use client";

import { useMemo, useState } from "react";
import { BookUser } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateIN, formatINR, roundMoney } from "@/lib/utils";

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
}

export function PartyLedgerClient({
  title,
  subtitle,
  partyLabel,
  debitLabel,
  creditLabel,
  parties,
  transactions,
}: PartyLedgerClientProps) {
  const [selectedId, setSelectedId] = useState<string>(parties[0]?.id ?? "");

  const selectedParty = parties.find((p) => p.id === selectedId) ?? null;

  const statement = useMemo(() => {
    if (!selectedParty) return { rows: [], totalDebit: 0, totalCredit: 0, closing: 0 };

    const partyTx = transactions
      .filter((t) => t.party_id === selectedParty.id)
      .sort((a, b) =>
        a.date !== b.date
          ? a.date.localeCompare(b.date)
          : a.created_at.localeCompare(b.created_at)
      );

    let running = roundMoney(Number(selectedParty.opening_balance));
    let totalDebit = 0;
    let totalCredit = 0;

    const rows = partyTx.map((t) => {
      totalDebit = roundMoney(totalDebit + t.debit);
      totalCredit = roundMoney(totalCredit + t.credit);
      running = roundMoney(running + t.debit - t.credit);
      return { ...t, balance: running };
    });

    return {
      rows,
      totalDebit,
      totalCredit,
      closing: running,
    };
  }, [selectedParty, transactions]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
          {title}
        </h2>
        <p className="text-xs text-stone-500 sm:text-sm">{subtitle}</p>
      </div>

      {parties.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <BookUser className="h-8 w-8 text-stone-300" />
            <p className="text-sm font-semibold text-stone-600">
              No {partyLabel.toLowerCase()}s found
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-4 space-y-2">
              <label className="text-xs font-semibold text-stone-600">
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
            </CardContent>
          </Card>

          {selectedParty && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-stone-500">Opening Balance</p>
                    <p className="mt-1 text-base font-bold text-stone-900 tabular-nums">
                      {formatINR(selectedParty.opening_balance)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-stone-500">{debitLabel}</p>
                    <p className="mt-1 text-base font-bold text-stone-900 tabular-nums">
                      {formatINR(statement.totalDebit)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3.5">
                    <p className="text-xs text-stone-500">{creditLabel}</p>
                    <p className="mt-1 text-base font-bold text-[#15803D] tabular-nums">
                      {formatINR(statement.totalCredit)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-[#FFF9F1] border-[#790D26]/20">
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
                    <p className="py-6 text-center text-sm text-stone-500">
                      No transactions recorded for this {partyLabel.toLowerCase()}.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {statement.rows.map((r) => (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-stone-900">
                                {r.ref}
                              </span>
                              <Badge variant={r.debit > 0 ? "warning" : "success"}>
                                {r.debit > 0 ? debitLabel : creditLabel}
                              </Badge>
                            </div>
                            <p className="text-xs text-stone-500">
                              {formatDateIN(r.date)} • {r.description}
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-bold text-stone-900">
                              {r.debit > 0
                                ? `+${formatINR(r.debit)}`
                                : `-${formatINR(r.credit)}`}
                            </p>
                            <p className="text-xs text-stone-500">
                              Bal: {formatINR(r.balance)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
