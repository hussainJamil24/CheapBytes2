import { useState } from 'react';
import {
  Croissant,
  Clock,
  PlusCircle,
  PlusSquare,
  SlidersHorizontal,
  Euro,
  ShoppingBag,
  ReceiptText,
  Star,
  TrendingUp,
} from 'lucide-react';
import type { Listing, Merchant, OrderRecord } from '../../types';
import { formatEur } from '../../utils/commerce';

interface MerchantDashboardViewProps {
  merchant: Merchant;
  listings: Listing[];
  orders: OrderRecord[];
  commissionRatePct: number;
  onToggleOperational: (next: boolean) => void;
  onQuickCreate: (kind: 'mystery_bag' | 'individual') => void;
  onGoInventory: () => void;
  onGoOrders: () => void;
}

const DATA_4W = [
  { label: 'W1', sold: 164, revenue: 820, heightPct: 54 },
  { label: 'W2', sold: 205, revenue: 1040, heightPct: 68 },
  { label: 'W3', sold: 188, revenue: 940, heightPct: 62 },
  { label: 'W4', sold: 289, revenue: 1480.5, heightPct: 92, peak: true },
];

const DATA_12W = [
  { label: 'Aug', sold: 612, revenue: 3060, heightPct: 60 },
  { label: 'Sep', sold: 718, revenue: 3590, heightPct: 74 },
  { label: 'Oct W1-2', sold: 410, revenue: 2050, heightPct: 58 },
  { label: 'Oct W3-4', sold: 477, revenue: 2420, heightPct: 92, peak: true },
];

export function MerchantDashboardView({
  merchant,
  listings,
  orders,
  commissionRatePct,
  onToggleOperational,
  onQuickCreate,
  onGoInventory,
  onGoOrders,
}: MerchantDashboardViewProps) {
  const [range, setRange] = useState<'4W' | '12W'>('4W');

  const pendingOrders = orders.filter(
    (o) => o.merchantId === merchant.id && (o.status === 'confirmed' || o.status === 'packing' || o.status === 'ready'),
  );
  const activeStock = listings
    .filter((l) => l.merchantId === merchant.id && l.isActive)
    .reduce((sum, l) => sum + l.stockQty, 0);

  const series = range === '4W' ? DATA_4W : DATA_12W;
  const totalRevenue = range === '4W' ? merchant.monthlyGmv : 11120.0;
  const netBakerPayout = totalRevenue * ((100 - commissionRatePct) / 100);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Partner Kitchen Portal • {merchant.city}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Merchant Dashboard
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-fixed text-on-primary-container text-xs font-bold self-start whitespace-nowrap">
          <span className={`w-2 h-2 rounded-full ${merchant.isOperational ? 'bg-primary' : 'bg-outline'}`} />
          {merchant.isOperational ? 'Pickup Active' : 'Store Paused'} • {activeStock} bags live
        </span>
      </div>

      {/* Store Operational Banner + Fast Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 surface-card rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-13 h-13 rounded-2xl bg-surface-container-low flex items-center justify-center text-primary shrink-0">
                <Croissant className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${merchant.isOperational ? 'bg-primary' : 'bg-error'}`} />
                  {merchant.isOperational ? 'Store Operational' : 'Orders Paused'}
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-on-surface truncate">
                  {merchant.name} — {merchant.branch}
                </h2>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={merchant.isOperational}
              aria-label="Toggle store operational status"
              onClick={() => onToggleOperational(!merchant.isOperational)}
              className={`w-14 h-8 rounded-full p-1 transition-colors shrink-0 ${
                merchant.isOperational ? 'bg-primary' : 'bg-surface-dim'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  merchant.isOperational ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="rounded-2xl bg-tertiary-fixed/40 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-tertiary shrink-0">
                <Clock className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-on-surface-variant font-semibold">
                  Today&apos;s Pickup Window
                </p>
                <p className="text-sm font-extrabold text-on-surface tabular-nums">
                  {merchant.pickupWindowStart} – {merchant.pickupWindowEnd}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-extrabold whitespace-nowrap shrink-0">
              In 1h 45m
            </span>
          </div>
        </div>

        {/* Fast Actions */}
        <div className="lg:col-span-6 surface-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-on-surface">
              Fast Actions
            </h2>
            <span className="text-xs font-bold text-primary">
              {merchant.branch} Inventory v2
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => onQuickCreate('mystery_bag')}
              className="rounded-2xl bg-secondary hover:bg-secondary-hover text-white p-3.5 flex flex-col items-center justify-center gap-2 text-center shadow-sm transition-colors min-h-[96px]"
            >
              <PlusCircle className="w-6 h-6" />
              <span className="text-xs font-extrabold leading-tight">+ Mystery Bag</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickCreate('individual')}
              className="rounded-2xl bg-surface-container-low hover:bg-surface-container text-on-surface p-3.5 flex flex-col items-center justify-center gap-2 text-center border border-outline-variant/40 transition-colors min-h-[96px]"
            >
              <PlusSquare className="w-6 h-6 text-primary" />
              <span className="text-xs font-extrabold leading-tight">+ Product</span>
            </button>
            <button
              type="button"
              onClick={onGoInventory}
              className="rounded-2xl bg-surface-container-low hover:bg-surface-container text-on-surface p-3.5 flex flex-col items-center justify-center gap-2 text-center border border-outline-variant/40 transition-colors min-h-[96px]"
            >
              <SlidersHorizontal className="w-6 h-6 text-tertiary" />
              <span className="text-xs font-extrabold leading-tight">Stock Sync</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2x2 / 4-col KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-3xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
              <Euro className="w-5 h-5" />
            </div>
            <span className="text-xs font-extrabold text-primary flex items-center gap-0.5 whitespace-nowrap">
              <TrendingUp className="w-3.5 h-3.5" />
              +18.4%
            </span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-extrabold text-on-surface tabular-nums">
              {formatEur(totalRevenue)}
            </p>
            <p className="text-xs text-on-surface-variant">
              Gross Sales ({formatEur(netBakerPayout)} net 75%)
            </p>
          </div>
        </div>

        <div className="surface-card rounded-3xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed/70 text-tertiary flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-container text-[10px] font-extrabold whitespace-nowrap">
              +24% mo
            </span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-extrabold text-on-surface tabular-nums">
              {range === '4W' ? '846 Sold' : '2,217 Sold'}
            </p>
            <p className="text-xs text-on-surface-variant">Surplus Products Rescued</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoOrders}
          className="text-left surface-card rounded-3xl p-4 space-y-2.5 hover:border-secondary/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
              <ReceiptText className="w-5 h-5" />
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-extrabold text-secondary tabular-nums">
              {pendingOrders.length} Orders
            </p>
            <p className="text-xs text-on-surface-variant">Pending for Today&apos;s Slot →</p>
          </div>
        </button>

        <div className="surface-card rounded-3xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-secondary-fixed/70 text-secondary-bright flex items-center justify-center">
              <Star className="w-5 h-5 fill-secondary-bright" />
            </div>
            <span className="text-xs font-extrabold text-tertiary whitespace-nowrap">Top 5%</span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-extrabold text-on-surface tabular-nums flex items-center gap-1">
              {merchant.rating.toFixed(1)}
              <Star className="w-4 h-4 text-secondary-bright fill-secondary-bright" />
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {merchant.reviewCount} Verified Buyers
            </p>
          </div>
        </div>
      </div>

      {/* Single Clean Monthly Sales Performance & Category Breakdown Chart */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-on-surface">
              Monthly Sales Performance &amp; Reports
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {range === '4W'
                ? '846 Products Sold this Month • +24% vs last month'
                : '2,217 Products Sold (12-Week Quarter) • +31% growth'}
            </p>
          </div>
          <div className="inline-flex p-1 rounded-full bg-surface-container self-start">
            {(['4W', '12W'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`min-h-[36px] px-4 rounded-full text-xs font-extrabold transition-colors ${
                  range === key ? 'bg-white text-on-surface shadow-sm' : 'text-on-surface-variant'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-surface-container-low p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold text-outline">Daily Average Sales</p>
            <p className="text-lg font-extrabold text-on-surface tabular-nums">
              {range === '4W' ? '€142.60' : '€132.40'}{' '}
              <span className="text-xs font-normal text-outline">/ day</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold text-outline">Peak Saturday Sales</p>
            <p className="text-lg font-extrabold text-secondary tabular-nums">
              {range === '4W' ? '€850.00 (W4)' : '€920.00 (Oct)'}
            </p>
          </div>
        </div>

        {/* Visual Bar + Trend Chart */}
        <div className="relative pt-8 pb-2">
          <div className="grid grid-cols-4 gap-3 sm:gap-6 items-end h-44 px-2 sm:px-6 border-b border-surface-container">
            {series.map((bar) => (
              <div key={bar.label} className="flex flex-col items-center justify-end h-full relative">
                {bar.peak && (
                  <span className="mb-2 px-2.5 py-0.5 rounded-full bg-secondary text-white text-[10px] font-extrabold whitespace-nowrap shadow-sm">
                    Peak €{range === '4W' ? '850' : '920'}
                  </span>
                )}
                <div
                  className={`w-full max-w-[72px] rounded-t-2xl transition-all duration-500 relative ${
                    bar.peak ? 'bg-primary' : 'bg-primary-container'
                  }`}
                  style={{ height: `${bar.heightPct}%` }}
                >
                  <span className="w-3 h-3 rounded-full bg-secondary border-2 border-white absolute -top-1.5 left-1/2 -translate-x-1/2 shadow-sm" />
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3 sm:gap-6 px-2 sm:px-6 pt-3 text-center">
            {series.map((bar) => (
              <div key={bar.label}>
                <p
                  className={`text-xs sm:text-sm font-extrabold tabular-nums ${
                    bar.peak ? 'text-primary' : 'text-on-surface'
                  }`}
                >
                  {formatEur(bar.revenue)}
                </p>
                <p className="text-[11px] text-on-surface-variant tabular-nums">
                  {bar.label} ({bar.sold} sold)
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Category Sales Breakdown */}
        <div className="space-y-3 pt-2 border-t border-surface-container">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-outline">
            Category Sales Breakdown
          </p>
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-on-surface flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-secondary inline-block" />
                  Mystery Bags: 512 sold
                </span>
                <span className="font-extrabold text-on-surface tabular-nums">
                  €2,304.00 (54%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full w-[54%] rounded-full bg-secondary" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-on-surface flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-primary inline-block" />
                  Individual Products: 334 sold
                </span>
                <span className="font-extrabold text-on-surface tabular-nums">
                  €1,976.50 (46%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full w-[46%] rounded-full bg-primary" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
