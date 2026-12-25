import {
  Euro,
  TrendingUp,
  Store,
  FileCheck2,
  Wallet,
  Trees,
  Cloud,
  Download,
  Sliders,
  ShieldCheck,
} from 'lucide-react';
import type { Merchant, OrderRecord, PayoutBatch } from '../../types';
import { PHOTOS } from '../../data/media';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface AdminOverviewViewProps {
  merchants: Merchant[];
  orders: OrderRecord[];
  payoutBatches: PayoutBatch[];
  commissionRatePct: number;
  onGoMerchantsPending: () => void;
  onGoDiscounts: () => void;
  onGoFinance: () => void;
  onApproveBatch: (batchId: number) => Promise<void>;
  onExportVat: () => void;
}

export function AdminOverviewView({
  merchants,
  orders,
  payoutBatches,
  commissionRatePct,
  onGoMerchantsPending,
  onGoDiscounts,
  onGoFinance,
  onApproveBatch,
  onExportVat,
}: AdminOverviewViewProps) {
  const pendingMerchants = merchants.filter((m) => m.kycStatus !== 'verified');
  const pendingBatch = payoutBatches.find((b) => b.status === 'pending') ?? null;

  const baseGmv = 24850.0;
  const extraGmv = orders
    .filter((o) => o.status !== 'cancelled' && o.timeAgoLabel === 'Just now')
    .reduce((sum, o) => sum + o.subtotalEur, 0);
  const totalGmv = baseGmv + extraGmv;
  const netCut = totalGmv * (commissionRatePct / 100);
  const bakerPool = totalGmv - netCut;

  const urgentCount = (pendingMerchants.length > 0 ? 1 : 0) + (pendingBatch ? 1 : 0);

  return (
    <div className="space-y-5 pb-10">
      {/* Live Ticker Strip */}
      <div className="rounded-full bg-white border border-outline-variant/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shadow-sm">
        <span className="font-bold text-on-surface flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
          <span>4 Cyprus Hubs Active • 1,420 Shoppers • 42 Kitchens</span>
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-container text-[11px] font-extrabold whitespace-nowrap inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          99.8% Compliance
        </span>
      </div>

      {/* Top Row: GMV Card + Cyprus Impact Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* GMV & Commission Split */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-outline">
                Cyprus GMV (October)
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                  {formatEur(totalGmv)}
                </h1>
                <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-container text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                  <TrendingUp className="w-3.5 h-3.5" />
                  +22.4%
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
              <Euro className="w-6 h-6" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-container-low p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl bg-secondary text-white font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums">
                  {commissionRatePct}%
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-on-surface-variant">
                    CheapBytes Net Cut
                  </p>
                  <p className="text-xl font-extrabold text-secondary tabular-nums whitespace-nowrap">
                    {formatEur(netCut)}
                  </p>
                </div>
              </div>
              <div className="text-right text-[10px] text-outline shrink-0 leading-tight">
                <p className="font-bold text-on-surface-variant">Auto-withheld</p>
                <p>0 Disputes</p>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-container-low p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-tertiary" />
                  Baker Payout Pool
                </p>
                <p className="text-xl font-extrabold text-on-surface tabular-nums whitespace-nowrap mt-0.5">
                  {formatEur(bakerPool)}
                </p>
                <p className="text-[11px] text-primary font-semibold mt-0.5 tabular-nums">
                  {100 - commissionRatePct}% Net to partner shops
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dark Sage Cyprus Impact Metric */}
        <div className="lg:col-span-5 rounded-3xl p-5 sm:p-6 bg-primary text-white flex flex-col justify-between gap-4 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Trees className="w-5 h-5 text-primary-fixed" />
              Cyprus Impact Metric
            </h2>
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
              Live Island Total
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary-fixed">
                Surplus Rescued
              </p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">
                8,420 <span className="text-xs font-bold">kg</span>
              </p>
              <p className="text-[11px] text-white/75 mt-0.5">Across 42 Cypriot bakeries</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary-fixed flex items-center gap-1">
                <Cloud className="w-3 h-3" />
                CO₂e Diverted
              </p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">
                19.8 <span className="text-xs font-bold">t</span>
              </p>
              <p className="text-[11px] text-white/75 mt-0.5">Landfill emissions saved</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary-fixed">October Milestone (Target: 10,000 kg)</span>
              <span className="tabular-nums whitespace-nowrap">84.2%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full w-[84.2%] rounded-full bg-primary-fixed" />
            </div>
          </div>
        </div>
      </div>

      {/* Urgent Queue */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-on-surface">Urgent Queue</h2>
          <span
            className={`text-xs font-extrabold uppercase tracking-wider whitespace-nowrap ${
              urgentCount > 0 ? 'text-error' : 'text-primary'
            }`}
          >
            {urgentCount > 0 ? `• ${urgentCount} Actions Required` : '• All Clear'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pendingMerchants.length > 0 ? (
            <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-on-surface truncate">
                    {pendingMerchants.length} Partner KYC Documents
                  </p>
                  <p className="text-xs text-on-surface-variant truncate">
                    {pendingMerchants.map((m) => `${m.name} (${m.city})`).join(', ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoMerchantsPending}
                className="min-h-[40px] px-4 rounded-full bg-surface-container hover:bg-primary hover:text-white text-on-surface text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Verify
              </button>
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-4 flex items-center gap-3 text-xs font-bold text-primary">
              <ShieldCheck className="w-5 h-5" />
              All partner kitchen KYC dossiers are verified!
            </div>
          )}

          {pendingBatch ? (
            <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-on-surface truncate">
                    Bi-Weekly Payout {pendingBatch.batchCode}
                  </p>
                  <p className="text-xs text-secondary font-semibold truncate tabular-nums">
                    {formatEur(pendingBatch.netPayoutEur)} ready • {pendingBatch.dueLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onApproveBatch(pendingBatch.id)}
                className="min-h-[40px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Approve
              </button>
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-4 flex items-center gap-3 text-xs font-bold text-primary">
              <Wallet className="w-5 h-5" />
              October SEPA payout batch has been approved &amp; settled.
            </div>
          )}
        </div>
      </section>

      {/* Regional Breakdown + Live Rescue Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 surface-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-on-surface">Regional Breakdown</h2>
            <span className="text-xs font-semibold text-outline">October GMV</span>
          </div>
          <div className="space-y-4">
            {[
              { city: 'Nicosia (Lefkosia)', shops: '18 Active Merchant Bakeries', gmv: 12400, share: 49.9, color: 'bg-primary' },
              { city: 'Limassol (Lemesos)', shops: '14 Active Merchant Bakeries', gmv: 8150, share: 32.8, color: 'bg-secondary' },
              { city: 'Larnaca & Paphos', shops: '10 Active Merchant Bakeries', gmv: 4300, share: 17.3, color: 'bg-tertiary' },
            ].map((row) => (
              <div key={row.city} className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-on-surface">{row.city}</p>
                    <p className="text-xs text-on-surface-variant">{row.shops}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                      {formatEur(row.gmv)}
                    </p>
                    <p className="text-[11px] text-outline tabular-nums whitespace-nowrap">
                      {row.share}% share
                    </p>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                  <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 surface-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary" />
              Live Rescue Feed
            </h2>
            <span className="text-xs font-semibold text-outline whitespace-nowrap">
              {commissionRatePct}% Cut Calculated
            </span>
          </div>

          <div className="space-y-2.5">
            {orders
              .filter((o) => o.status !== 'cancelled')
              .slice(0, 4)
              .map((o) => {
                const initials = o.merchantName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                return (
                  <div
                    key={o.id}
                    className="rounded-2xl bg-surface-container-low p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white border border-outline-variant/30 flex items-center justify-center text-xs font-extrabold text-on-surface shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface truncate">
                          {o.merchantName} • {o.merchantBranch}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">
                          {o.itemsSummary[0]?.title ?? 'Surplus Box'} • {o.timeAgoLabel}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 whitespace-nowrap">
                      <p className="text-sm font-extrabold text-on-surface tabular-nums">
                        {formatEur(o.subtotalEur)}
                      </p>
                      <p className="text-[11px] font-bold text-secondary tabular-nums">
                        +{formatEur(o.commissionEur)} cut
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      </div>

      {/* Top Partner Highlights + Super Admin Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-7 grid grid-cols-2 gap-3.5">
          {[
            { title: 'Nicosia Old Town', sub: '98% Rescue Rate', img: PHOTOS.nicosiaOldTownHub },
            { title: 'Limassol Marina', sub: 'Top Volume Hub', img: PHOTOS.limassolMarinaHub },
          ].map((hub) => (
            <div key={hub.title} className="relative h-36 rounded-3xl overflow-hidden shadow-sm">
              <SafeImage src={hub.img} alt={hub.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                <p className="font-extrabold text-sm leading-tight">{hub.title}</p>
                <p className="text-[11px] text-primary-fixed font-semibold">{hub.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-outline">
            Super Admin Controls
          </p>
          <button
            type="button"
            onClick={onGoFinance}
            className="w-full min-h-[50px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md whitespace-nowrap"
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">Run Merchant Payouts ({formatEur(bakerPool)})</span>
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onGoDiscounts}
              className="min-h-[44px] px-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-primary" />
              Global Discounts
            </button>
            <button
              type="button"
              onClick={onExportVat}
              className="min-h-[44px] px-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              Cyprus Tax VAT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
