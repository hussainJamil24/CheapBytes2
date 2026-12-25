import { useState } from 'react';
import { Download, FileCheck2, ShieldCheck, Clock, MapPin, Save, Euro } from 'lucide-react';
import type { Merchant, OrderRecord } from '../../types';
import { buildCsvContent, formatEur } from '../../utils/commerce';

export function MerchantReportsView({
  merchant,
  orders,
  commissionRatePct,
  onNotify,
}: {
  merchant: Merchant;
  orders: OrderRecord[];
  commissionRatePct: number;
  onNotify: (msg: string) => void;
}) {
  const storeOrders = orders.filter((o) => o.merchantId === merchant.id && o.status !== 'cancelled');
  const gross = storeOrders.reduce((s, o) => s + o.subtotalEur, 0) + merchant.monthlyGmv;
  const commission = gross * (commissionRatePct / 100);
  const net = gross - commission;

  const handleExport = () => {
    const csv = buildCsvContent(
      ['Order Code', 'Customer', 'Status', 'Payment', 'Subtotal EUR', 'Commission EUR', 'Net Payout EUR'],
      storeOrders.map((o) => [
        o.orderCode,
        o.customerName,
        o.status,
        o.paymentMethod,
        o.subtotalEur.toFixed(2),
        o.commissionEur.toFixed(2),
        o.merchantPayoutEur.toFixed(2),
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${merchant.slug}-payout-statement.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded Cyprus VAT & payout CSV statement.');
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Financial Statements • VAT {merchant.vatNumber}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Payout Reports &amp; Tax
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[44px] px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 self-start whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Statement CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-3xl p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-outline">
            Gross Surplus GMV
          </p>
          <p className="text-2xl font-extrabold text-on-surface tabular-nums mt-1">
            {formatEur(gross)}
          </p>
          <p className="text-xs text-primary font-semibold mt-1">Excludes Eco-Courier fees</p>
        </div>
        <div className="surface-card rounded-3xl p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-outline">
            Platform Cut ({commissionRatePct}%)
          </p>
          <p className="text-2xl font-extrabold text-secondary tabular-nums mt-1">
            -{formatEur(commission)}
          </p>
          <p className="text-xs text-on-surface-variant mt-1">Auto-deducted via Stripe Connect</p>
        </div>
        <div className="surface-card rounded-3xl p-5 bg-primary-fixed/35 border-primary/20">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Net Baker Payout ({100 - commissionRatePct}%)
          </p>
          <p className="text-2xl font-extrabold text-primary tabular-nums mt-1">
            {formatEur(net)}
          </p>
          <p className="text-xs text-on-primary-container mt-1">Bank of Cyprus SEPA ••9041</p>
        </div>
      </div>

      <div className="surface-card rounded-3xl p-5 space-y-3">
        <h2 className="font-extrabold text-base text-on-surface flex items-center gap-2">
          <Euro className="w-4.5 h-4.5 text-primary" />
          Recent Order Split Ledger
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-surface-container text-outline uppercase tracking-wider text-[10px]">
                <th className="py-2.5 pr-3">Order</th>
                <th className="py-2.5 pr-3">Method</th>
                <th className="py-2.5 pr-3">Subtotal</th>
                <th className="py-2.5 pr-3">{commissionRatePct}% Cut</th>
                <th className="py-2.5 text-right">Net Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {storeOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-3 font-bold text-on-surface tabular-nums whitespace-nowrap">
                    {o.orderCode}
                  </td>
                  <td className="py-3 pr-3 text-on-surface-variant capitalize whitespace-nowrap">
                    {o.paymentMethod.replace('_', ' ')}
                  </td>
                  <td className="py-3 pr-3 font-semibold tabular-nums whitespace-nowrap">
                    {formatEur(o.subtotalEur)}
                  </td>
                  <td className="py-3 pr-3 text-secondary font-bold tabular-nums whitespace-nowrap">
                    -{formatEur(o.commissionEur)}
                  </td>
                  <td className="py-3 text-right font-extrabold text-primary tabular-nums whitespace-nowrap">
                    {formatEur(o.merchantPayoutEur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function MerchantSettingsView({
  merchant,
  onSaveSettings,
}: {
  merchant: Merchant;
  onSaveSettings: (patch: {
    pickupWindowStart: string;
    pickupWindowEnd: string;
    autoZeroStockShield: boolean;
    parkingNote: string;
  }) => Promise<void>;
}) {
  const [start, setStart] = useState(merchant.pickupWindowStart);
  const [end, setEnd] = useState(merchant.pickupWindowEnd);
  const [shield, setShield] = useState(merchant.autoZeroStockShield);
  const [parkingNote, setParkingNote] = useState(merchant.parkingNote);

  return (
    <div className="space-y-5 pb-10 max-w-2xl">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
          Bakery Profile &amp; Compliance
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          {merchant.name} — {merchant.branch}
        </h1>
        <p className="text-xs text-on-surface-variant mt-0.5">
          {merchant.address} • Cyprus VAT {merchant.vatNumber}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSettings({
            pickupWindowStart: start,
            pickupWindowEnd: end,
            autoZeroStockShield: shield,
            parkingNote,
          });
        }}
        className="surface-card rounded-3xl p-5 space-y-4"
      >
        <h2 className="font-extrabold text-base text-on-surface flex items-center gap-2">
          <Clock className="w-4.5 h-4.5 text-tertiary" />
          Evening Pickup Window
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="win-start" className="block text-xs font-bold text-on-surface mb-1">
              Start Time (EET)
            </label>
            <input
              id="win-start"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="win-end" className="block text-xs font-bold text-on-surface mb-1">
              End Time (EET)
            </label>
            <input
              id="win-end"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="parking-note" className="block text-xs font-bold text-on-surface mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            Customer Arrival &amp; Parking Note
          </label>
          <input
            id="parking-note"
            type="text"
            value={parkingNote}
            onChange={(e) => setParkingNote(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-sm"
          />
        </div>

        <div className="rounded-2xl bg-primary-fixed/40 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-on-surface">Automated Zero-Stock Shield</p>
              <p className="text-xs text-on-surface-variant">
                Auto-delist listings immediately when remaining count hits 0.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={shield}
            aria-label="Toggle automated zero stock shield"
            onClick={() => setShield((v) => !v)}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
              shield ? 'bg-primary' : 'bg-surface-dim'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                shield ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="submit"
          className="min-h-[46px] px-6 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center gap-2 shadow-sm"
        >
          <Save className="w-4 h-4" />
          Save Bakery Settings
        </button>
      </form>

      {/* Verified Docs */}
      <div className="surface-card rounded-3xl p-5 space-y-3">
        <h2 className="font-extrabold text-base text-on-surface">
          Verified Cyprus Compliance Documents
        </h2>
        {merchant.kycDocs.map((doc) => (
          <div
            key={doc.id}
            className="rounded-2xl bg-surface-container-low p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileCheck2 className="w-4.5 h-4.5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-on-surface truncate">{doc.filename}</p>
                <p className="text-[11px] text-outline truncate">{doc.docType} • {doc.uploadedAt}</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-container text-[10px] font-extrabold whitespace-nowrap">
              Verified
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
