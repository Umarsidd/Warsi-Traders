import { formatDateIN, formatINR, formatKg } from "@/lib/utils";
import type { BusinessSettings, Payment, Purchase, Sale } from "@/types/database";

interface DocHeaderProps {
  settings: Partial<BusinessSettings> | null;
  docTitle: string;
  docNumber: string;
  docDate: string;
  compact?: boolean;
}

function DocumentHeader({
  settings,
  docTitle,
  docNumber,
  docDate,
  compact,
}: DocHeaderProps) {
  const name = settings?.business_name || "Warsi Traders";
  const headerNote =
    settings?.receipt_header || settings?.tagline || "Poultry Purchase • Sales • Stock";

  return (
    <div
      className={`border-b border-[#E5E7EB] pb-3 ${
        compact ? "text-center space-y-1" : "flex flex-wrap items-start justify-between gap-3"
      }`}
    >
      <div>
        <h2 className="text-lg font-extrabold text-[#790D26]">{name}</h2>
        <p className="text-xs text-[#6B7280]">{headerNote}</p>
        {settings?.address && (
          <p className="text-xs text-[#6B7280]">{settings.address}</p>
        )}
        <p className="text-xs text-[#6B7280]">
          {[
            settings?.phone ? `Mob: ${settings.phone}` : null,
            settings?.gstin ? `GSTIN: ${settings.gstin}` : null,
          ]
            .filter(Boolean)
            .join(" • ")}
        </p>
      </div>
      <div className={compact ? "pt-1" : "text-right"}>
        <p className="text-xs font-bold uppercase tracking-wider text-[#790D26]">
          {docTitle}
        </p>
        <p className="text-sm font-bold text-[#202124]">{docNumber}</p>
        <p className="text-xs text-[#6B7280]">{formatDateIN(docDate)}</p>
      </div>
    </div>
  );
}

function DocumentFooter({ settings }: { settings: Partial<BusinessSettings> | null }) {
  return (
    <div className="mt-6 border-t border-dashed border-[#E5E7EB] pt-3 text-center text-xs text-[#6B7280]">
      <p>
        {settings?.receipt_footer ||
          "Thank you for your business with Warsi Traders."}
      </p>
    </div>
  );
}

export function SaleReceiptDocument({
  sale,
  customerName,
  settings,
  layout = "a4",
}: {
  sale: Sale;
  customerName: string;
  settings: Partial<BusinessSettings> | null;
  layout?: "a4" | "compact";
}) {
  const compact = layout === "compact";
  return (
    <div className="space-y-4">
      <DocumentHeader
        settings={settings}
        docTitle="Sale Receipt"
        docNumber={sale.receipt_number}
        docDate={sale.sale_date}
        compact={compact}
      />

      <div className="rounded-xl bg-[#F7F8FA] p-3 text-xs sm:text-sm">
        <span className="text-[#6B7280]">Customer: </span>
        <strong className="text-[#202124]">{customerName}</strong>
      </div>

      <table className="w-full border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#E5E7EB] text-left text-[#6B7280]">
            <th className="py-2">Item</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Rate/Kg</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-[#E5E7EB]">
            <td className="py-2.5 font-medium">Live Broiler Chicken</td>
            <td className="py-2.5 text-right tabular-nums">{formatKg(sale.quantity_kg)}</td>
            <td className="py-2.5 text-right tabular-nums">
              {formatINR(sale.selling_rate_per_kg)}
            </td>
            <td className="py-2.5 text-right font-bold tabular-nums">
              {formatINR(sale.total_sale_amount)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="ml-auto max-w-xs space-y-1.5 text-xs sm:text-sm">
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Total Amount</span>
          <strong className="tabular-nums">{formatINR(sale.total_sale_amount)}</strong>
        </div>
        <div className="flex justify-between text-[#15803D]">
          <span>Paid Amount</span>
          <strong className="tabular-nums">{formatINR(sale.paid_amount)}</strong>
        </div>
        <div className="flex justify-between border-t border-[#E5E7EB] pt-1.5 text-[#DC2626]">
          <span>Balance Due</span>
          <strong className="tabular-nums">{formatINR(sale.due_amount)}</strong>
        </div>
      </div>

      <DocumentFooter settings={settings} />
    </div>
  );
}

export function PurchaseReceiptDocument({
  purchase,
  supplierName,
  settings,
  layout = "a4",
}: {
  purchase: Purchase;
  supplierName: string;
  settings: Partial<BusinessSettings> | null;
  layout?: "a4" | "compact";
}) {
  const compact = layout === "compact";
  return (
    <div className="space-y-4">
      <DocumentHeader
        settings={settings}
        docTitle="Purchase Receipt"
        docNumber={purchase.purchase_number}
        docDate={purchase.purchase_date}
        compact={compact}
      />

      <div className="rounded-xl bg-[#F7F8FA] p-3 text-xs sm:text-sm">
        <span className="text-[#6B7280]">Supplier: </span>
        <strong className="text-[#202124]">{supplierName}</strong>
        {purchase.invoice_number && (
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Supplier Invoice #: {purchase.invoice_number}
          </p>
        )}
      </div>

      <table className="w-full border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#E5E7EB] text-left text-[#6B7280]">
            <th className="py-2">Description</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Rate/Kg</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-[#E5E7EB]">
            <td className="py-2.5 font-medium">Live Broiler Chicken</td>
            <td className="py-2.5 text-right tabular-nums">
              {formatKg(purchase.total_quantity_kg)}
            </td>
            <td className="py-2.5 text-right tabular-nums">
              {formatINR(purchase.rate_per_kg)}
            </td>
            <td className="py-2.5 text-right font-bold tabular-nums">
              {formatINR(purchase.purchase_amount)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="ml-auto max-w-xs space-y-1 text-xs sm:text-sm">
        <div className="flex justify-between text-[#6B7280]">
          <span>Transport Charges</span>
          <span className="tabular-nums">{formatINR(purchase.transport_charges)}</span>
        </div>
        <div className="flex justify-between text-[#6B7280]">
          <span>Loading Charges</span>
          <span className="tabular-nums">{formatINR(purchase.loading_charges)}</span>
        </div>
        <div className="flex justify-between text-[#6B7280]">
          <span>Other Charges</span>
          <span className="tabular-nums">{formatINR(purchase.other_charges)}</span>
        </div>
        <div className="flex justify-between border-t border-[#E5E7EB] pt-1.5 font-bold">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatINR(purchase.grand_total)}</span>
        </div>
        <div className="flex justify-between text-[#15803D]">
          <span>Paid</span>
          <strong className="tabular-nums">{formatINR(purchase.paid_amount)}</strong>
        </div>
        <div className="flex justify-between text-[#DC2626]">
          <span>Payable Due</span>
          <strong className="tabular-nums">{formatINR(purchase.due_amount)}</strong>
        </div>
      </div>

      <DocumentFooter settings={settings} />
    </div>
  );
}

export function PaymentReceiptDocument({
  payment,
  partyName,
  settings,
  layout = "a4",
}: {
  payment: Payment;
  partyName: string;
  settings: Partial<BusinessSettings> | null;
  layout?: "a4" | "compact";
}) {
  const compact = layout === "compact";
  return (
    <div className="space-y-4">
      <DocumentHeader
        settings={settings}
        docTitle={
          payment.party_type === "customer"
            ? "Payment Receipt"
            : "Supplier Payout Voucher"
        }
        docNumber={payment.payment_number}
        docDate={payment.payment_date}
        compact={compact}
      />

      <div className="space-y-2 rounded-xl border border-[#E5E7EB] p-4 text-xs sm:text-sm">
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Party</span>
          <strong className="text-[#202124]">{partyName}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[#6B7280]">Payment Mode</span>
          <strong className="uppercase">{payment.payment_mode.replace("_", " ")}</strong>
        </div>
        {payment.reference_number && (
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Reference / UTR</span>
            <strong>{payment.reference_number}</strong>
          </div>
        )}
        <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-base font-extrabold text-[#790D26]">
          <span>Amount</span>
          <span className="tabular-nums">{formatINR(payment.amount)}</span>
        </div>
        {payment.notes && (
          <p className="pt-1 text-xs text-[#6B7280]">Notes: {payment.notes}</p>
        )}
      </div>

      <DocumentFooter settings={settings} />
    </div>
  );
}

export interface LedgerStatementRow {
  id: string;
  date: string;
  ref: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

export function LedgerStatementDocument({
  title,
  partyName,
  partyCode,
  openingBalance,
  totalDebit,
  totalCredit,
  closingBalance,
  debitLabel,
  creditLabel,
  rows,
  settings,
  layout = "a4",
}: {
  title: string;
  partyName: string;
  partyCode: string;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  debitLabel: string;
  creditLabel: string;
  rows: LedgerStatementRow[];
  settings: Partial<BusinessSettings> | null;
  layout?: "a4" | "compact";
}) {
  const compact = layout === "compact";
  return (
    <div className="space-y-4">
      <DocumentHeader
        settings={settings}
        docTitle={title}
        docNumber={partyCode}
        docDate={new Date().toISOString().slice(0, 10)}
        compact={compact}
      />

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F8FA] p-3 text-xs sm:grid-cols-4">
        <div>
          <span className="text-[#6B7280]">Party</span>
          <p className="font-bold text-[#202124]">{partyName}</p>
        </div>
        <div>
          <span className="text-[#6B7280]">Opening</span>
          <p className="font-bold tabular-nums">{formatINR(openingBalance)}</p>
        </div>
        <div>
          <span className="text-[#6B7280]">
            {debitLabel} / {creditLabel}
          </span>
          <p className="font-bold tabular-nums">
            {formatINR(totalDebit)} / {formatINR(totalCredit)}
          </p>
        </div>
        <div>
          <span className="text-[#6B7280]">Closing Balance</span>
          <p className="font-extrabold text-[#790D26] tabular-nums">
            {formatINR(closingBalance)}
          </p>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#E5E7EB] text-left text-[#6B7280]">
            <th className="py-2">Date</th>
            <th className="py-2">Ref</th>
            <th className="py-2">Details</th>
            <th className="py-2 text-right">{debitLabel}</th>
            <th className="py-2 text-right">{creditLabel}</th>
            <th className="py-2 text-right">Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB]">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="py-2">{formatDateIN(r.date)}</td>
              <td className="py-2 font-medium">{r.ref}</td>
              <td className="py-2 text-[#6B7280]">{r.description}</td>
              <td className="py-2 text-right tabular-nums">
                {r.debit > 0 ? formatINR(r.debit) : "-"}
              </td>
              <td className="py-2 text-right tabular-nums text-[#15803D]">
                {r.credit > 0 ? formatINR(r.credit) : "-"}
              </td>
              <td className="py-2 text-right font-bold tabular-nums">
                {formatINR(r.balance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <DocumentFooter settings={settings} />
    </div>
  );
}
