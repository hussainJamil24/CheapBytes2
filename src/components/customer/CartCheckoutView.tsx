import { useState } from 'react';
import {
  ShoppingCart,
  Ticket,
  Leaf,
  Store,
  Bike,
  Clock,
  Trash2,
  Minus,
  Plus,
  CreditCard,
  Banknote,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Copy,
  CalendarPlus,
  ScanFace,
  ChevronRight,
  Star,
  MapPin,
} from 'lucide-react';
import type { CartItem, Listing, Merchant, OrderRecord, UserProfile } from '../../types';
import { calculateCheckoutTotals, formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';
import { QrCodeSvg } from '../shared/QrCodeSvg';

interface CartCheckoutViewProps {
  cart: CartItem[];
  listings: Listing[];
  merchants: Merchant[];
  activePassOrder: OrderRecord | null;
  profile: UserProfile;
  commissionRatePct: number;
  ecoCourierFeeEur: number;
  fulfilmentType: 'pickup' | 'courier';
  subView: 'cart' | 'pass';
  onChangeSubView: (view: 'cart' | 'pass') => void;
  onChangeFulfilment: (f: 'pickup' | 'courier') => void;
  onUpdateQty: (listingId: number, delta: number) => void;
  onRemoveItem: (listingId: number) => void;
  onCompleteOrder: (paymentMethod: OrderRecord['paymentMethod']) => Promise<OrderRecord | null>;
  onExploreMore: () => void;
  onOpenRate: (order: OrderRecord) => void;
  onNotify: (msg: string) => void;
}

const STEPPER_STAGES = [
  { key: 'confirmed', label: 'Confirmed', desc: 'Reserved & bakery notified' },
  { key: 'packing', label: 'Packing', desc: 'Warm items being boxed' },
  { key: 'ready', label: 'Ready', desc: 'Waiting at pickup shelf' },
  { key: 'collected', label: 'Collected', desc: 'Rescue complete!' },
] as const;

export function CartCheckoutView({
  cart,
  listings,
  merchants,
  activePassOrder,
  profile,
  commissionRatePct,
  ecoCourierFeeEur,
  fulfilmentType,
  subView,
  onChangeSubView,
  onChangeFulfilment,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
  onExploreMore,
  onOpenRate,
  onNotify,
}: CartCheckoutViewProps) {
  const [paymentMethod, setPaymentMethod] = useState<OrderRecord['paymentMethod']>('apple_pay');
  const [applePayOpen, setApplePayOpen] = useState(false);
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const listingMap = new Map(listings.map((l) => [l.id, l]));
  const merchantMap = new Map(merchants.map((m) => [m.id, m]));

  const detailedItems = cart
    .map((ci) => {
      const listing = listingMap.get(ci.listingId);
      if (!listing) return null;
      return {
        ...ci,
        listing,
        merchant: merchantMap.get(listing.merchantId) ?? null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const totals = calculateCheckoutTotals(
    detailedItems.map((d) => ({
      listingId: d.listingId,
      qty: d.qty,
      salePrice: d.listing.salePrice,
      retailPrice: d.listing.retailPrice,
      foodWeightKg: d.listing.foodWeightKg,
      co2OffsetKg: d.listing.co2OffsetKg,
    })),
    { fulfilmentType, ecoCourierFeeEur, commissionRatePct },
  );

  const uniqueHubs = new Set(detailedItems.map((d) => d.listing.merchantId)).size;

  const handleConfirm = async (method: OrderRecord['paymentMethod']) => {
    setIsAuthorizing(true);
    try {
      const created = await onCompleteOrder(method);
      if (created) {
        setApplePayOpen(false);
        onChangeSubView('pass');
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const passStageIdx = activePassOrder
    ? Math.max(
        0,
        STEPPER_STAGES.findIndex((s) => s.key === activePassOrder.status),
      )
    : 0;

  return (
    <div className="space-y-5 pb-10">
      {/* Sub-view Switcher (Cart vs Active Pickup Pass) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight">
            {subView === 'cart' ? 'Cart & Checkout' : 'Order Pickup Pass'}
          </h1>
          <p className="text-xs text-on-surface-variant">
            {subView === 'cart'
              ? 'Zero platform eco-fees. Instant reservation sent straight to the bakery counter.'
              : 'Show this QR code or 4-digit PIN when collecting your surplus bag.'}
          </p>
        </div>
        <div className="inline-flex p-1 rounded-full bg-surface-container self-start">
          <button
            type="button"
            onClick={() => onChangeSubView('cart')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
              subView === 'cart' ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Cart ({totals.itemCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeSubView('pass')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
              subView === 'pass' ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            Pickup Pass
          </button>
        </div>
      </div>

      {subView === 'pass' ? (
        activePassOrder ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Digital QR Pass Card */}
            <div className="lg:col-span-6 surface-card-lifted rounded-3xl overflow-hidden">
              <div className="bg-primary text-white p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary-fixed">
                    Digital Pickup Token
                  </p>
                  <h2 className="text-xl font-extrabold mt-0.5 tabular-nums">
                    {activePassOrder.orderCode}
                  </h2>
                  <p className="text-xs text-primary-fixed/90 mt-0.5">
                    {activePassOrder.merchantName} • {activePassOrder.merchantBranch}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold capitalize whitespace-nowrap">
                  {activePassOrder.status}
                </span>
              </div>

              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <QrCodeSvg value={`${activePassOrder.orderCode}|PIN:${activePassOrder.pinCode}`} size={184} />

                <div className="w-full rounded-2xl bg-surface-container-low p-4 border border-dashed border-outline-variant">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-outline">
                    Counter Verification PIN
                  </p>
                  <div className="flex items-center justify-center gap-3 mt-1">
                    <span className="text-3xl font-extrabold tracking-[0.2em] text-secondary tabular-nums">
                      #{activePassOrder.pinCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activePassOrder.pinCode).catch(() => {});
                        onNotify(`Copied counter PIN #${activePassOrder.pinCode}`);
                      }}
                      aria-label="Copy counter PIN"
                      className="min-w-[40px] min-h-[40px] rounded-full bg-white border border-outline-variant/50 flex items-center justify-center text-on-surface hover:bg-surface-container"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Assigned: <strong className="text-on-surface">{activePassOrder.shelfLabel}</strong> •{' '}
                    {activePassOrder.pickupWindow}
                  </p>
                </div>

                {(activePassOrder.paymentMethod === 'cash_pickup' ||
                  activePassOrder.paymentMethod === 'cash_delivery') && (
                  <div className="w-full rounded-2xl bg-secondary-fixed/70 border border-secondary/25 px-4 py-3 text-xs font-bold text-on-secondary-fixed flex items-center justify-center gap-2">
                    <Banknote className="w-4 h-4 text-secondary shrink-0" />
                    Please bring {formatEur(activePassOrder.totalEur)} cash at handover.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={() => onNotify('Pickup reminder saved to your Cyprus calendar.')}
                    className="min-h-[44px] px-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <CalendarPlus className="w-4 h-4 text-primary" />
                    Add to Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => onNotify('Pass added to Apple / Google Wallet preview.')}
                    className="min-h-[44px] px-3 rounded-full bg-on-surface text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Ticket className="w-4 h-4" />
                    Save to Wallet
                  </button>
                </div>
              </div>
            </div>

            {/* Live Status Stepper + Savings Receipt */}
            <div className="lg:col-span-6 space-y-4">
              <div className="surface-card rounded-3xl p-5 space-y-4">
                <h3 className="font-extrabold text-base text-on-surface">Live Order Progress</h3>
                <ol className="space-y-3">
                  {STEPPER_STAGES.map((stage, idx) => {
                    const done = idx <= passStageIdx && activePassOrder.status !== 'cancelled';
                    const isCurrent = idx === passStageIdx && activePassOrder.status !== 'cancelled';
                    return (
                      <li key={stage.key} className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            done
                              ? 'bg-primary text-white'
                              : 'bg-surface-container text-outline'
                          } ${isCurrent ? 'ring-4 ring-primary-fixed' : ''}`}
                        >
                          {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>
                        <div className="pt-0.5">
                          <p className={`text-sm font-bold ${done ? 'text-on-surface' : 'text-outline'}`}>
                            {stage.label}
                          </p>
                          <p className="text-xs text-on-surface-variant">{stage.desc}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Planet Hero Savings Card */}
              <div className="rounded-3xl p-5 bg-gradient-to-br from-primary-fixed/75 via-primary-fixed/40 to-secondary-fixed/50 border border-primary/20 space-y-3">
                <div className="flex items-center gap-2 text-primary font-extrabold text-xs uppercase tracking-wider">
                  <Leaf className="w-4 h-4" />
                  Planet Hero Savings
                </div>
                <p className="text-lg font-extrabold text-on-surface">
                  You rescued <span className="text-primary tabular-nums">{activePassOrder.foodKg.toFixed(1)} kg</span> of food &amp; saved{' '}
                  <span className="text-secondary tabular-nums">{formatEur(activePassOrder.savingsEur)}</span>!
                </p>
                <div className="flex flex-wrap gap-3 text-xs font-bold text-on-surface-variant">
                  <span className="px-3 py-1 rounded-full bg-white/80 tabular-nums">
                    {activePassOrder.co2Kg.toFixed(1)} kg CO₂e avoided
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/80 tabular-nums">
                    Paid {formatEur(activePassOrder.totalEur)} (retail {formatEur(activePassOrder.retailTotalEur)})
                  </span>
                </div>
              </div>

              {!activePassOrder.rated && (
                <button
                  type="button"
                  onClick={() => onOpenRate(activePassOrder)}
                  className="w-full min-h-[48px] rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Star className="w-4 h-4" />
                  Rate Your Rescue &amp; Earn +25 Points
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="surface-card rounded-3xl p-10 text-center space-y-3">
            <Ticket className="w-10 h-10 text-outline mx-auto" />
            <p className="font-bold text-on-surface">No active pickup pass yet</p>
            <p className="text-xs text-on-surface-variant">Reserve a mystery bag to unlock your instant QR code &amp; counter PIN.</p>
            <button
              type="button"
              onClick={onExploreMore}
              className="min-h-[44px] px-5 rounded-full bg-secondary text-white text-xs font-bold"
            >
              Browse Surplus Bags
            </button>
          </div>
        )
      ) : detailedItems.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-secondary-fixed/60 text-secondary mx-auto flex items-center justify-center">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <p className="text-lg font-extrabold text-on-surface">Your rescue cart is empty</p>
          <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
            Add warm surplus mystery bags from Nicosia, Limassol, Larnaca, or Paphos bakeries at up to 75% off.
          </p>
          <button
            type="button"
            onClick={onExploreMore}
            className="min-h-[46px] px-6 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm"
          >
            Explore Surplus Offers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Milestone + Bags + Map + Payment */}
          <div className="lg:col-span-7 space-y-4">
            {/* Rescuer Milestone Banner */}
            <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-primary-fixed/70 via-primary-fixed/40 to-surface-container-low border border-primary/15 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-primary shadow-sm shrink-0">
                <Leaf className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                  Rescuer Milestone • {totals.itemCount} {totals.itemCount === 1 ? 'Bag' : 'Bags'}
                </p>
                <p className="text-base sm:text-lg font-extrabold text-on-surface leading-snug">
                  Saving <span className="text-primary tabular-nums">{totals.foodKg.toFixed(1)} kg</span> of food &amp;{' '}
                  <span className="text-secondary tabular-nums">{formatEur(totals.savingsEur)}</span> today!
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                  {totals.co2Kg.toFixed(1)} kg CO₂e offset • Cyprus Surplus
                </p>
              </div>
            </div>

            {/* Fulfilment Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-surface-container">
              <button
                type="button"
                onClick={() => onChangeFulfilment('pickup')}
                className={`min-h-[46px] rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                  fulfilmentType === 'pickup'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant'
                }`}
              >
                <Store className="w-4 h-4 shrink-0" />
                Shop Collection
              </button>
              <button
                type="button"
                onClick={() => onChangeFulfilment('courier')}
                className={`min-h-[46px] rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                  fulfilmentType === 'courier'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant'
                }`}
              >
                <Bike className="w-4 h-4 shrink-0" />
                Cyprus Couriers (+{formatEur(ecoCourierFeeEur)})
              </button>
            </div>

            {/* Cart Items List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-base text-on-surface">Your Surplus Bags</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                    {totals.itemCount} items
                  </span>
                </div>
                <span className="text-xs font-bold text-tertiary flex items-center gap-1 whitespace-nowrap tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  Held for 11:42
                </span>
              </div>

              {detailedItems.map(({ listing, merchant, qty }) => {
                const cover = listing.photos.find((p) => p.isCover)?.url ?? listing.photos[0]?.url;
                return (
                  <div key={listing.id} className="surface-card rounded-3xl p-3.5 flex gap-3.5 items-center">
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                      <SafeImage src={cover} alt={listing.title} className="w-full h-full object-cover" />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-secondary text-white text-[10px] font-extrabold tabular-nums">
                        -{listing.discountPct}%
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-tertiary truncate">
                          {merchant?.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(listing.id)}
                          aria-label={`Remove ${listing.title} from cart`}
                          className="p-1.5 -m-1 text-outline hover:text-error rounded-full"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h3 className="font-extrabold text-sm sm:text-base text-on-surface truncate">
                        {listing.title}
                      </h3>
                      <p className="text-[11px] text-tertiary font-semibold truncate mt-0.5">
                        {listing.pickupDateLabel} {listing.pickupWindow} • {merchant?.district}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                          <span className="text-base font-extrabold text-secondary tabular-nums">
                            {formatEur(listing.salePrice * qty)}
                          </span>
                          <span className="text-xs text-outline line-through tabular-nums">
                            {formatEur(listing.retailPrice * qty)}
                          </span>
                        </div>
                        <div className="inline-flex items-center rounded-full bg-surface-container-low border border-outline-variant/50 p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(listing.id, -1)}
                            aria-label={`Decrease quantity for ${listing.title}`}
                            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-extrabold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={qty >= listing.stockQty}
                            onClick={() => onUpdateQty(listing.id, 1)}
                            aria-label={`Increase quantity for ${listing.title}`}
                            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pickup Hubs Mini Card */}
            <div className="surface-card rounded-3xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-on-surface flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  Pickup Centers in Cyprus
                </span>
                <span className="font-bold text-primary whitespace-nowrap">
                  {uniqueHubs} {uniqueHubs === 1 ? 'Hub' : 'Hubs'} Today
                </span>
              </div>
              <div className="h-24 rounded-2xl bg-[#eef2ea] border border-outline-variant/30 relative overflow-hidden">
                <svg viewBox="0 0 500 100" className="w-full h-full" aria-hidden="true">
                  <rect width="500" height="100" fill="#f3eee3" />
                  <path d="M 0 55 Q 240 25 500 65" stroke="#ffffff" strokeWidth="10" fill="none" />
                  <path d="M 180 0 L 210 100" stroke="#e8c8b4" strokeWidth="7" fill="none" />
                  <circle cx="195" cy="48" r="9" fill="#9d4400" stroke="#fff" strokeWidth="2.5" />
                  <circle cx="315" cy="54" r="9" fill="#426650" stroke="#fff" strokeWidth="2.5" />
                </svg>
                <span className="absolute bottom-2 left-2.5 px-3 py-1 rounded-full bg-white/95 text-[11px] font-bold text-on-surface shadow-sm">
                  Within 1.4 km of your current location
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Payment Method + Receipt Breakdown + CTAs */}
          <div className="lg:col-span-5 space-y-4">
            {/* Payment Method */}
            <div className="surface-card rounded-3xl p-4 sm:p-5 space-y-3">
              <h2 className="font-extrabold text-base text-on-surface">Payment Method</h2>

              {[
                {
                  id: 'apple_pay' as const,
                  title: 'Card Online • Apple Pay',
                  sub: 'Bank of Cyprus Visa •••• 4092 • Fast-Pass',
                  icon: CreditCard,
                },
                {
                  id: 'cash_pickup' as const,
                  title: 'Cash on Collection',
                  sub: 'Pay in cash directly at store counter',
                  icon: Banknote,
                },
                {
                  id: 'cash_delivery' as const,
                  title: 'Cash on Delivery',
                  sub: 'Eco-courier collects upon doorstep arrival',
                  icon: Bike,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    aria-pressed={active}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      active
                        ? 'bg-primary-fixed/40 border-primary'
                        : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-primary shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-on-surface truncate">{opt.title}</p>
                      <p className="text-[11px] text-on-surface-variant truncate">{opt.sub}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active ? 'border-primary bg-primary' : 'border-outline'
                      }`}
                    >
                      {active && <span className="w-2 h-2 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Receipt & Savings Breakdown */}
            <div className="surface-card rounded-3xl p-5 space-y-3">
              <h3 className="font-extrabold text-sm text-on-surface">
                Receipt &amp; Savings Breakdown
              </h3>
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">Items Subtotal</dt>
                  <dd className="font-bold text-on-surface tabular-nums whitespace-nowrap">
                    {formatEur(totals.subtotalEur)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">Regular Retail Value</dt>
                  <dd className="text-outline line-through tabular-nums whitespace-nowrap">
                    {formatEur(totals.retailTotalEur)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-primary font-semibold">Surplus Savings</dt>
                  <dd className="font-extrabold text-primary tabular-nums whitespace-nowrap">
                    -{formatEur(totals.savingsEur)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">Platform Eco-Fee</dt>
                  <dd className="font-bold text-primary whitespace-nowrap">FREE (€0.00)</dd>
                </div>
                {totals.deliveryFeeEur > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-on-surface-variant">Eco-Courier Delivery</dt>
                    <dd className="font-bold text-on-surface tabular-nums whitespace-nowrap">
                      {formatEur(totals.deliveryFeeEur)}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="pt-3 border-t border-surface-container flex items-center justify-between gap-3">
                <div>
                  <p className="text-base font-extrabold text-on-surface">Total to Pay</p>
                  <p className="text-[11px] text-outline tabular-nums">
                    Incl. Cyprus VAT 5% ({formatEur(totals.vatLowEur)})
                    {totals.vatStdEur > 0 ? ` & 19% (${formatEur(totals.vatStdEur)})` : ''}
                  </p>
                </div>
                <span className="text-2xl font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                  {formatEur(totals.totalEur)}
                </span>
              </div>

              <div className="rounded-2xl bg-surface-container-low p-3 flex items-start gap-2.5 text-[11px] text-on-surface-variant">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-on-surface">The CheapBytes Guarantee:</strong> If food is not wholesome or has run out, you receive an unconditional 100% instant refund.
                </span>
              </div>

              <div className="pt-1 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-outline">
                  <span>{totals.itemCount} Mystery Bags reserved</span>
                  <span className="flex items-center gap-1 font-semibold text-primary">
                    <Lock className="w-3 h-3" />
                    256-Bit SSL
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setApplePayOpen(true)}
                  className="w-full min-h-[50px] rounded-full bg-on-surface hover:bg-black text-white font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shadow-md transition-colors"
                >
                  <span>Pay with</span>
                  <span className="font-extrabold tracking-tight">Apple Pay</span>
                </button>

                <button
                  type="button"
                  disabled={isAuthorizing}
                  onClick={() => handleConfirm(paymentMethod)}
                  className="w-full min-h-[50px] rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shadow-md transition-colors disabled:opacity-60"
                >
                  <span className="tabular-nums">
                    {isAuthorizing
                      ? 'Confirming reservation...'
                      : `Confirm & Reserve (${formatEur(totals.totalEur)})`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Apple Pay One-Tap Biometric Simulation Bottom Sheet */}
      {applePayOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apple-pay-title"
        >
          <div className="bg-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 surface-card-lifted">
            <div className="w-10 h-1 rounded-full bg-outline-variant/60 mx-auto" />
            <div className="flex items-center justify-between">
              <h2 id="apple-pay-title" className="text-lg font-extrabold text-on-surface">
                Apple Pay
              </h2>
              <button
                type="button"
                onClick={() => setApplePayOpen(false)}
                className="text-sm font-bold text-primary hover:underline whitespace-nowrap min-h-[40px] px-2"
              >
                Cancel
              </button>
            </div>

            <div className="surface-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-7 rounded-lg bg-gradient-to-br from-on-surface via-[#3e3124] to-secondary flex items-center justify-end px-1.5 text-[9px] font-extrabold text-white shrink-0">
                  VISA
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-on-surface truncate">
                    Bank of Cyprus Debit
                  </p>
                  <p className="text-[11px] text-primary font-semibold">
                    Visa •••• 4092 • Ready
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-outline shrink-0" />
            </div>

            <div className="surface-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">{profile.fullName}</p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {profile.phone} • {profile.city}, Cyprus
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-outline shrink-0" />
            </div>

            <div className="rounded-2xl bg-surface-container-low p-4 space-y-2 text-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-tertiary">
                Pay CheapBytes Cyprus
              </p>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">
                  Surplus Bags ({totals.itemCount})
                </span>
                <span className="font-bold tabular-nums whitespace-nowrap">
                  {formatEur(totals.subtotalEur)}
                </span>
              </div>
              {totals.deliveryFeeEur > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-variant">Eco-Courier</span>
                  <span className="font-bold tabular-nums whitespace-nowrap">
                    {formatEur(totals.deliveryFeeEur)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-secondary font-bold">
                <span>Surplus Savings Offset</span>
                <span className="tabular-nums whitespace-nowrap">
                  -{formatEur(totals.savingsEur)}
                </span>
              </div>
              <div className="pt-2 border-t border-outline-variant/40 flex justify-between items-baseline text-sm font-extrabold text-on-surface">
                <span>Total Amount</span>
                <span className="text-lg tabular-nums whitespace-nowrap">
                  {formatEur(totals.totalEur)}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-container-low p-5 flex flex-col items-center text-center space-y-3">
              <div className="relative w-16 h-16 rounded-2xl bg-on-surface text-white flex items-center justify-center">
                <ScanFace className="w-9 h-9" />
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center absolute -bottom-1 -right-1 border-2 border-surface">
                  <CheckCircle2 className="w-3 h-3" />
                </span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-on-surface">
                  Confirm with Face ID
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  Tap below to simulate one-tap biometric authorization.
                </p>
              </div>
              <button
                type="button"
                disabled={isAuthorizing}
                onClick={() => handleConfirm('apple_pay')}
                className="w-full min-h-[48px] px-4 rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <ScanFace className="w-4 h-4 shrink-0" />
                {isAuthorizing ? 'Authorizing...' : 'Simulate Face ID Success & Authorize'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
