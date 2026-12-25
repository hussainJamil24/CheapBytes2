import { useState } from 'react';
import { Ticket, Star, CheckCircle2, Clock, RotateCcw, ShoppingBag, Leaf } from 'lucide-react';
import type { OrderRecord } from '../../types';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface OrdersHistoryViewProps {
  orders: OrderRecord[];
  onOpenPass: (order: OrderRecord) => void;
  onRateOrder: (order: OrderRecord) => void;
  onExplore: () => void;
}

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

export function OrdersHistoryView({
  orders,
  onOpenPass,
  onRateOrder,
  onExplore,
}: OrdersHistoryViewProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all');

  const filtered = orders.filter((o) => {
    if (tab === 'active') return o.status === 'confirmed' || o.status === 'packing' || o.status === 'ready';
    if (tab === 'completed') return o.status === 'collected';
    if (tab === 'cancelled') return o.status === 'cancelled';
    return true;
  });

  const totalSaved = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.savingsEur, 0);
  const totalKg = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.foodKg, 0);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight">
            My Orders &amp; Rescues
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Track live pickup passes, rate past rescues, and monitor your guaranteed refunds.
          </p>
        </div>
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-primary-fixed/55 text-on-primary-container text-xs font-bold self-start">
          <Leaf className="w-4 h-4 text-primary" />
          <span className="tabular-nums">{totalKg.toFixed(1)} kg rescued</span>
          <span className="text-outline">•</span>
          <span className="text-secondary tabular-nums">{formatEur(totalSaved)} saved</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <ShoppingBag className="w-9 h-9 text-outline mx-auto" />
          <p className="font-bold text-on-surface">No rescues in this category yet</p>
          <button
            type="button"
            onClick={onExplore}
            className="min-h-[44px] px-5 rounded-full bg-secondary text-white text-xs font-bold"
          >
            Discover Bags Nearby
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const firstItem = order.itemsSummary[0];
            const isActive =
              order.status === 'confirmed' || order.status === 'packing' || order.status === 'ready';
            const isCancelled = order.status === 'cancelled';

            const badgeStyle =
              order.status === 'ready'
                ? 'bg-primary text-white'
                : isActive
                  ? 'bg-secondary-fixed text-on-secondary-fixed'
                  : order.status === 'collected'
                    ? 'bg-primary-fixed text-on-primary-container'
                    : 'bg-error-container text-on-error-container';

            return (
              <article key={order.id} className="surface-card rounded-3xl p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-surface-container shrink-0">
                      <SafeImage
                        src={firstItem?.photoUrl}
                        alt={order.merchantName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-outline tabular-nums">
                        {order.orderCode} • {order.timeAgoLabel}
                      </p>
                      <h2 className="font-extrabold text-base text-on-surface truncate">
                        {order.merchantName}
                      </h2>
                      <p className="text-xs text-on-surface-variant truncate">
                        {firstItem?.title ?? 'Surplus Mystery Bag'}
                        {order.itemsSummary.length > 1 ? ` +${order.itemsSummary.length - 1} more` : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize whitespace-nowrap shrink-0 ${badgeStyle}`}
                  >
                    {order.status === 'collected' ? 'Rescued' : order.status}
                  </span>
                </div>

                <div className="rounded-2xl bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-tertiary font-semibold truncate">
                    {isCancelled ? (
                      <RotateCcw className="w-3.5 h-3.5 text-error shrink-0" />
                    ) : order.status === 'collected' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{order.pickupWindow}</span>
                  </span>
                  <span className="font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                    {formatEur(order.totalEur)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {isCancelled ? (
                    <span className="text-xs font-semibold text-primary">
                      100% Instant Refunded (CheapBytes Guarantee)
                    </span>
                  ) : (
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      Saved <strong className="text-secondary">{formatEur(order.savingsEur)}</strong> •{' '}
                      {order.foodKg.toFixed(1)} kg food
                    </span>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => onOpenPass(order)}
                        className="min-h-[40px] px-3.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        Open Pass
                      </button>
                    )}
                    {order.status === 'collected' && !order.rated && (
                      <button
                        type="button"
                        onClick={() => onRateOrder(order)}
                        className="min-h-[40px] px-3.5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Rate Rescue
                      </button>
                    )}
                    {order.rated && (
                      <span className="px-3 py-1.5 rounded-full bg-primary-fixed/60 text-on-primary-container text-[11px] font-bold flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Rated (+25 pts)
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
