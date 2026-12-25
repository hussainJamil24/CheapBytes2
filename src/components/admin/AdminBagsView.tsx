import { Lock, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import type { DiscountPolicy, Listing, Merchant } from '../../types';
import { checkDiscountPolicyCompliance, formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface AdminBagsViewProps {
  listings: Listing[];
  merchants: Merchant[];
  policies: DiscountPolicy[];
  onToggleLock: (listing: Listing) => Promise<void>;
  onRestock: (listing: Listing) => Promise<void>;
}

export function AdminBagsView({
  listings,
  merchants,
  policies,
  onToggleLock,
  onRestock,
}: AdminBagsViewProps) {
  const merchantMap = new Map(merchants.map((m) => [m.id, m]));
  const liveCount = listings.filter((l) => l.isActive && l.stockQty > 0).length;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Island-Wide Surplus Catalog Audit
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Active Mystery Bags ({liveCount} Live)
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {listings.map((item) => {
          const merchant = merchantMap.get(item.merchantId);
          const policy = policies.find((p) => p.categoryKey === item.category);
          const compliance = policy
            ? checkDiscountPolicyCompliance(item.discountPct, policy)
            : { compliant: true, message: 'Compliant' };
          const locked = !item.isActive || item.stockQty === 0;
          const cover = item.photos.find((p) => p.isCover)?.url ?? item.photos[0]?.url;

          return (
            <article key={item.id} className="surface-card rounded-3xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <SafeImage
                  src={cover}
                  alt={item.title}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-tertiary truncate">
                    {merchant?.name} • {merchant?.city}
                  </p>
                  <h2 className="text-sm font-extrabold text-on-surface truncate">{item.title}</h2>
                  <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                    <strong className="text-secondary">{formatEur(item.salePrice)}</strong>{' '}
                    <span className="line-through text-outline">{formatEur(item.retailPrice)}</span>{' '}
                    (-{item.discountPct}%)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-extrabold ${
                    compliance.compliant
                      ? 'bg-primary-fixed text-on-primary-container'
                      : 'bg-secondary-fixed text-on-secondary-fixed'
                  }`}
                >
                  {compliance.compliant ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  {compliance.compliant ? 'Policy OK' : 'Below Floor'}
                </span>
                <span className="font-bold text-on-surface tabular-nums">
                  Stock: {item.stockQty}
                </span>
              </div>

              <div className="pt-2 border-t border-surface-container flex justify-end">
                {locked ? (
                  <button
                    type="button"
                    onClick={() => onRestock(item)}
                    className="min-h-[38px] px-3.5 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Re-enable (+3)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleLock(item)}
                    className="min-h-[38px] px-3.5 rounded-full bg-surface-container hover:bg-error-container hover:text-error text-on-surface-variant text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Delist Bag
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
