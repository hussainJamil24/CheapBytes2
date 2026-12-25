import { useState } from 'react';
import {
  Search,
  BadgeCheck,
  MapPin,
  Star,
  Clock,
  ShieldCheck,
  FileText,
  HelpCircle,
  CheckCircle2,
  Eye,
  Wallet,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { KycDocument, Listing, Merchant } from '../../types';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface AdminMerchantsViewProps {
  merchants: Merchant[];
  listings: Listing[];
  commissionRatePct: number;
  initialStatusFilter?: 'all' | 'verified' | 'pending' | 'high_volume';
  onUpdateKyc: (merchantId: number, status: 'verified' | 'info_requested') => Promise<void>;
  onGoFinance: () => void;
  onGoBags: () => void;
  onNotify: (msg: string) => void;
}

export function AdminMerchantsView({
  merchants,
  listings,
  commissionRatePct,
  initialStatusFilter = 'all',
  onUpdateKyc,
  onGoFinance,
  onGoBags,
  onNotify,
}: AdminMerchantsViewProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending' | 'high_volume'>(
    initialStatusFilter,
  );
  const [inspectDoc, setInspectDoc] = useState<{ merchantName: string; doc: KycDocument } | null>(
    null,
  );

  const verifiedCount = merchants.filter((m) => m.kycStatus === 'verified').length;
  const pendingCount = merchants.filter((m) => m.kycStatus !== 'verified').length;

  const totalNetIntake = merchants.reduce(
    (s, m) => s + m.monthlyGmv * (commissionRatePct / 100),
    0,
  );
  const totalFoodKg = merchants.reduce((s, m) => s + m.foodOffsetKg, 0);

  const filtered = merchants.filter((m) => {
    if (city !== 'All' && m.city !== city) return false;
    if (statusFilter === 'verified' && m.kycStatus !== 'verified') return false;
    if (statusFilter === 'pending' && m.kycStatus === 'verified') return false;
    if (statusFilter === 'high_volume' && m.monthlyGmv < 1400) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        m.vatNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5 pb-10">
      {/* Header Banner */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-primary-fixed/40 via-white to-surface-container-low flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary" />
            Merchant Network Live
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            42 Partner Kitchens{' '}
            <span className="text-sm font-bold text-outline">
              ({verifiedCount} verified featured)
            </span>
          </h1>
          <p className="text-xs text-on-surface-variant">
            Live audit of surplus bags, {commissionRatePct}% take-rate, and EU 852/2004 food hygiene records.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 shrink-0">
          <div className="rounded-2xl bg-surface-container-low px-4 py-3 border border-outline-variant/30">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
              Net {commissionRatePct}% Intake
            </p>
            <p className="text-xl font-extrabold text-secondary tabular-nums whitespace-nowrap">
              {formatEur(totalNetIntake)}
            </p>
          </div>
          <div className="rounded-2xl bg-surface-container-low px-4 py-3 border border-outline-variant/30">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
              Food Rescued
            </p>
            <p className="text-xl font-extrabold text-primary tabular-nums whitespace-nowrap">
              {totalFoodKg.toLocaleString()} kg
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-outline absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bakery, business name, Cyprus VAT, city..."
            aria-label="Search merchant network"
            className="w-full min-h-[46px] pl-11 pr-4 rounded-full bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Nicosia', 'Limassol', 'Larnaca', 'Paphos'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`min-h-[38px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                city === c
                  ? 'bg-primary text-white'
                  : 'bg-white border border-outline-variant/50 text-on-surface-variant'
              }`}
            >
              {c === 'All' ? 'All Cyprus' : c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all' as const, label: `All (${merchants.length})` },
            { key: 'verified' as const, label: `Verified (${verifiedCount})` },
            { key: 'pending' as const, label: `Pending Review (${pendingCount})` },
            { key: 'high_volume' as const, label: 'High Volume' },
          ].map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setStatusFilter(s.key)}
              className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                statusFilter === s.key
                  ? 'bg-secondary-fixed text-on-secondary-fixed border border-secondary/30'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compliance Meter */}
      <div className="surface-card rounded-3xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-extrabold text-base text-on-surface flex items-center gap-2">
              <Wallet className="w-4.5 h-4.5 text-primary" />
              Commission &amp; Payout Policy
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Standard Platform Rule: <strong>{commissionRatePct}% fee</strong> auto-deducted at Stripe checkout, or billed bi-weekly via SEPA B2B for cash-on-collection pickups.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-container text-xs font-extrabold whitespace-nowrap shrink-0">
            98.6% Healthy
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-on-surface">Merchant Compliance Index</span>
            <span className="text-primary tabular-nums">98.6% Target Met</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
            <div className="h-full w-[98.6%] rounded-full bg-primary" />
          </div>
          <div className="flex justify-between text-[11px] text-outline">
            <span>0 Disputed Claims</span>
            <span>Cyprus VAT Audit Clean</span>
          </div>
        </div>
      </div>

      {/* Merchant Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((m) => {
          const cutEur = m.monthlyGmv * (commissionRatePct / 100);
          const bagCount = listings.filter((l) => l.merchantId === m.id).length;
          const isPending = m.kycStatus !== 'verified';

          return (
            <article
              key={m.id}
              className={`surface-card rounded-3xl p-5 space-y-4 ${
                isPending ? 'border-secondary/35 bg-gradient-to-b from-secondary-fixed/20 to-white' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {m.kycStatus === 'verified' ? (
                  <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-container text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified Partner
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap">
                    <span className="w-2 h-2 rounded-full bg-secondary" />
                    {m.kycStatus === 'info_requested' ? 'Info Requested' : 'Pending Verification'}
                  </span>
                )}
                <span className="text-xs font-bold text-outline tabular-nums">
                  {isPending ? 'Action Required' : m.vatNumber}
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <SafeImage
                  src={m.coverUrl}
                  alt={m.name}
                  className="w-18 h-18 rounded-2xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-extrabold text-on-surface truncate">{m.name}</h3>
                  <p className="text-xs text-tertiary font-semibold flex items-center gap-1 truncate mt-0.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {m.branch} • {m.city}
                  </p>
                  <p className="text-[11px] text-outline mt-1">{m.appliedLabel}</p>
                </div>
              </div>

              {isPending ? (
                <>
                  <div className="rounded-2xl bg-surface-container-low p-3.5 space-y-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      Uploaded Documents (Cyprus RoC)
                    </p>
                    {m.kycDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl bg-white px-3 py-2 flex items-center justify-between gap-2 border border-outline-variant/30"
                      >
                        <span className="text-xs font-semibold text-on-surface flex items-center gap-2 min-w-0 truncate">
                          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                          <span className="truncate">{doc.filename}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectDoc({ merchantName: m.name, doc })}
                          className="text-xs font-extrabold text-secondary hover:underline whitespace-nowrap shrink-0 px-1"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onUpdateKyc(m.id, 'info_requested')}
                      className="min-h-[46px] px-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <HelpCircle className="w-4 h-4" />
                      Request Info
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateKyc(m.id, 'verified')}
                      className="min-h-[46px] px-3 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve &amp; Onboard
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-surface-container-low p-3.5 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                        Monthly GMV
                      </p>
                      <p className="text-lg font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                        {formatEur(m.monthlyGmv)}
                      </p>
                      <p className="text-[11px] font-bold text-secondary tabular-nums">
                        {commissionRatePct}% Cut: {formatEur(cutEur)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                        Surplus Rescued
                      </p>
                      <p className="text-lg font-extrabold text-primary tabular-nums whitespace-nowrap">
                        {m.bagsRescued} bags
                      </p>
                      <p className="text-[11px] text-primary/85 font-semibold tabular-nums">
                        {m.foodOffsetKg} kg offset
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span className="flex items-center gap-1 font-bold text-on-surface tabular-nums">
                      <Star className="w-3.5 h-3.5 text-secondary-bright fill-secondary-bright" />
                      {m.rating.toFixed(1)} ({m.reviewCount} reviews)
                    </span>
                    <span className="flex items-center gap-1 text-primary font-semibold tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {m.onTimeRate.toFixed(1)}% on-time pickup
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (m.kycDocs[0]) {
                          setInspectDoc({ merchantName: m.name, doc: m.kycDocs[0] });
                        } else {
                          onNotify(`${m.name} compliance dossier is verified.`);
                        }
                      }}
                      className="min-h-[42px] px-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Audit
                    </button>
                    <button
                      type="button"
                      onClick={onGoFinance}
                      className="min-h-[42px] px-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      Payouts
                    </button>
                    <button
                      type="button"
                      onClick={onGoBags}
                      className="min-h-[42px] px-2.5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Bags ({bagCount})
                    </button>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      {/* Document Inspector Modal */}
      {inspectDoc && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-inspect-title"
        >
          <div className="bg-surface w-full max-w-md rounded-3xl p-5 space-y-4 surface-card-lifted">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <h2 id="doc-inspect-title" className="text-base font-extrabold text-on-surface truncate">
                  {inspectDoc.doc.docType}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectDoc(null)}
                aria-label="Close document preview"
                className="min-w-[40px] min-h-[40px] rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-outline-variant/40 p-4 space-y-2 text-xs">
              <p className="font-bold text-outline uppercase tracking-wider text-[10px]">
                Partner Applicant
              </p>
              <p className="text-sm font-extrabold text-on-surface">{inspectDoc.merchantName}</p>
              <p className="font-mono text-[11px] bg-surface-container-low px-2.5 py-1.5 rounded-lg text-on-surface">
                {inspectDoc.doc.filename}
              </p>
              <p className="text-on-surface-variant leading-relaxed pt-1">
                {inspectDoc.doc.summary}
              </p>
              <p className="text-[11px] text-outline">Uploaded: {inspectDoc.doc.uploadedAt}</p>
            </div>

            <button
              type="button"
              onClick={() => setInspectDoc(null)}
              className="w-full min-h-[46px] rounded-full bg-primary text-white font-bold text-sm"
            >
              Done Inspecting
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
