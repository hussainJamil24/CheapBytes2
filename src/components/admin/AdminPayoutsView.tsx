import { useState } from 'react';
import {
  Download,
  ChevronDown,
  Wallet,
  CheckCircle2,
  Clock,
  CreditCard,
  Banknote,
  ShieldCheck,
} from 'lucide-react';
import type { OrderRecord, PayoutBatch } from '../../types';
import { buildCsvContent, formatEur } from '../../utils/commerce';

interface AdminPayoutsViewProps {
  orders: OrderRecord[];
  payoutBatches: PayoutBatch[];
  commissionRatePct: number;
  onApproveBatch: (id: number) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminPayoutsView({
  orders,
  payoutBatches,
  commissionRatePct,
  onApproveBatch,
  onNotify,
}: AdminPayoutsViewProps) {
  const [payFilter, setPayFilter] = useState<'all' | 'online' | 'cash'>('all');
  const [fulfilFilter, setFulfilFilter] = useState<'all' | 'pickup' | 'courier'>('all');
  const [expandedId, setExpandedId] = useState<number | null>(orders[0]?.id ?? null);

  const visibleOrders = orders.filter((o) => {
    const isCash = o.paymentMethod === 'cash_pickup' || o.paymentMethod === 'cash_delivery';
    if (payFilter === 'online' && isCash) return false;
    if (payFilter === 'cash' && !isCash) return false;
    if (fulfilFilter !== 'all' && o.fulfilmentType !== fulfilFilter) return false;
    return true;
  });

  const activeOrders = visibleOrders.filter((o) => o.status !== 'cancelled');
  const ledgerGmv = activeOrders.reduce((s, o) => s + o.subtotalEur, 0);
  const ledgerCut = activeOrders.reduce((s, o) => s + o.commissionEur, 0);

  const exportCsv = () => {
    const csv = buildCsvContent(
      [
        'Order Code',
        'Merchant',
        'City',
        'Fulfilment',
        'Payment Method',
        'Subtotal EUR',
        'Delivery Fee EUR',
        'Commission EUR',
        'Baker Payout EUR',
        'VAT Ref',
        'Reconciled',
      ],
      visibleOrders.map((o) => [
        o.orderCode,
        o.merchantName,
        o.customerCity,
        o.fulfilmentType,
        o.paymentMethod,
        o.subtotalEur.toFixed(2),
        o.deliveryFeeEur.toFixed(2),
        o.commissionEur.toFixed(2),
        o.merchantPayoutEur.toFixed(2),
        o.auditMeta.cyprusVatRef,
        o.auditMeta.reconciled,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cheapbytes-cyprus-payout-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported Cyprus payout audit ledger CSV.');
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Finance &amp; Reconciliation • {commissionRatePct}% / {100 - commissionRatePct}% Split
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Merchant Payouts &amp; Ledger
          </h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="min-h-[44px] px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 self-start whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Audit CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Monthly Island GMV
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-on-surface tabular-nums mt-1">
            {formatEur(24850 + ledgerGmv)}
          </p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Net {commissionRatePct}% Commission
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-secondary tabular-nums mt-1">
            {formatEur(6212.5 + ledgerCut)}
          </p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Visible Orders
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-primary tabular-nums mt-1">
            {visibleOrders.length}
          </p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Open Disputes
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-primary tabular-nums mt-1 flex items-center gap-1.5">
            0
            <ShieldCheck className="w-4.5 h-4.5" />
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {[
            { key: 'all' as const, label: 'All Payments' },
            { key: 'online' as const, label: 'Card / Apple Pay' },
            { key: 'cash' as const, label: 'Cash (SEPA Offset)' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPayFilter(item.key)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                payFilter === item.key
                  ? 'bg-primary text-white'
                  : 'bg-white border border-outline-variant/50 text-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 rounded-full bg-surface-container">
          {(['all', 'pickup', 'courier'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFulfilFilter(f)}
              className={`min-h-[34px] px-3 rounded-full text-xs font-bold capitalize transition-colors ${
                fulfilFilter === f ? 'bg-white text-on-surface shadow-sm' : 'text-on-surface-variant'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Transaction Ledger */}
      <div className="space-y-2.5">
        {visibleOrders.map((o) => {
          const isOpen = expandedId === o.id;
          const isCash = o.paymentMethod === 'cash_pickup' || o.paymentMethod === 'cash_delivery';
          return (
            <div key={o.id} className="surface-card rounded-2xl overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpandedId(isOpen ? null : o.id)}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isCash
                        ? 'bg-secondary-fixed text-secondary'
                        : 'bg-primary-fixed text-primary'
                    }`}
                  >
                    {isCash ? <Banknote className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-on-surface tabular-nums">
                        {o.orderCode}
                      </span>
                      <span className="text-xs font-semibold text-on-surface-variant truncate">
                        {o.merchantName}
                      </span>
                    </div>
                    <p className="text-[11px] text-outline">
                      {o.paymentMethod.replace('_', ' ')} • {o.fulfilmentType} • {o.timeAgoLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right whitespace-nowrap">
                    <p className="text-sm font-extrabold text-on-surface tabular-nums">
                      {formatEur(o.subtotalEur)}
                    </p>
                    <p className="text-[11px] font-bold text-secondary tabular-nums">
                      Cut {formatEur(o.commissionEur)} • Net {formatEur(o.merchantPayoutEur)}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-outline transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-surface-container bg-surface-container-low/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      Settlement Ref
                    </p>
                    <p className="font-mono text-[11px] font-semibold text-on-surface mt-0.5 break-all">
                      {o.auditMeta.stripeIntentId}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      Channel
                    </p>
                    <p className="font-semibold text-on-surface mt-0.5">
                      {o.auditMeta.settlementChannel}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      Cyprus VAT Allocation
                    </p>
                    <p className="font-semibold text-on-surface mt-0.5 tabular-nums">
                      5%: {formatEur(o.vatLowEur)} • 19%: {formatEur(o.vatStdEur)} ({o.auditMeta.cyprusVatRef})
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      Reconciliation
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        o.auditMeta.reconciled
                          ? 'bg-primary-fixed text-on-primary-container'
                          : 'bg-secondary-fixed text-on-secondary-fixed'
                      }`}
                    >
                      {o.auditMeta.reconciled ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Settled
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" />
                          SEPA Offset Pending
                        </>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* SEPA Payout Batches */}
      <section className="space-y-3 pt-2">
        <h2 className="text-base font-extrabold text-on-surface flex items-center gap-2">
          <Wallet className="w-4.5 h-4.5 text-primary" />
          SEPA B2B Payout Batches
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {payoutBatches.map((batch) => (
            <div key={batch.id} className="surface-card rounded-3xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-on-surface">{batch.batchCode}</p>
                  <p className="text-xs text-on-surface-variant">{batch.periodLabel}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase whitespace-nowrap ${
                    batch.status === 'settled'
                      ? 'bg-primary-fixed text-on-primary-container'
                      : 'bg-secondary-fixed text-on-secondary-fixed'
                  }`}
                >
                  {batch.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-container-low p-3 text-xs">
                <div>
                  <p className="text-[10px] text-outline font-bold">GMV</p>
                  <p className="font-extrabold tabular-nums">{formatEur(batch.grossGmvEur)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-outline font-bold">25% Fee</p>
                  <p className="font-extrabold text-secondary tabular-nums">
                    {formatEur(batch.commissionEur)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-outline font-bold">Net SEPA</p>
                  <p className="font-extrabold text-primary tabular-nums">
                    {formatEur(batch.netPayoutEur)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-outline">{batch.dueLabel}</span>
                {batch.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => onApproveBatch(batch.id)}
                    className="min-h-[40px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-xs whitespace-nowrap"
                  >
                    Approve &amp; Disburse
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
