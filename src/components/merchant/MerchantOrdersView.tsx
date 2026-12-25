import { useState } from 'react';
import {
  Volume2,
  VolumeX,
  QrCode,
  Banknote,
  Bike,
  Store,
  CheckCircle2,
  Package,
  X,
  Sparkles,
} from 'lucide-react';
import type { Merchant, OrderRecord } from '../../types';
import { formatEur, getNextOrderStatus } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface MerchantOrdersViewProps {
  merchant: Merchant;
  orders: OrderRecord[];
  onUpdateStatus: (
    orderId: number,
    status: OrderRecord['status'],
    shelfLabel?: string,
  ) => Promise<void>;
  onVerifyPin: (pin: string) => Promise<OrderRecord | null>;
}

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'to_pack', label: 'To Pack' },
  { key: 'ready', label: 'Ready' },
  { key: 'collected', label: 'Handed Over' },
] as const;

export function MerchantOrdersView({
  merchant,
  orders,
  onUpdateStatus,
  onVerifyPin,
}: MerchantOrdersViewProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all');
  const [soundOn, setSoundOn] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [shelfDrafts, setShelfDrafts] = useState<Record<number, string>>({});

  const storeOrders = orders.filter((o) => o.merchantId === merchant.id && o.status !== 'cancelled');
  const toPackCount = storeOrders.filter((o) => o.status === 'confirmed' || o.status === 'packing').length;
  const readyCount = storeOrders.filter((o) => o.status === 'ready').length;

  const filtered = storeOrders.filter((o) => {
    if (tab === 'to_pack') return o.status === 'confirmed' || o.status === 'packing';
    if (tab === 'ready') return o.status === 'ready';
    if (tab === 'collected') return o.status === 'collected';
    return true;
  });

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const cleaned = pinInput.replace(/\D/g, '');
    if (cleaned.length < 4) {
      setPinError('Enter the 4-digit pickup PIN shown on the customer pass.');
      return;
    }
    const matched = await onVerifyPin(cleaned);
    if (!matched) {
      setPinError(`No pending order matched PIN #${cleaned}. Try an active order PIN such as 7824.`);
      return;
    }
    setPinInput('');
    setScannerOpen(false);
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            {merchant.name} • {merchant.branch}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Live Orders Queue
          </h1>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Mute order chimes' : 'Enable order chimes'}
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 border whitespace-nowrap ${
              soundOn
                ? 'bg-primary-fixed/60 border-primary/30 text-on-primary-container'
                : 'bg-white border-outline-variant/60 text-outline'
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundOn ? 'Chime On' : 'Muted'}
          </button>

          <button
            type="button"
            onClick={() => {
              setPinError(null);
              setScannerOpen(true);
            }}
            className="min-h-[44px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            Scan QR / Enter PIN
          </button>
        </div>
      </div>

      {/* Receiver Active Strip */}
      <div className="rounded-3xl p-4 bg-primary text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-primary-fixed animate-pulse" />
          <div>
            <p className="text-sm font-extrabold">Order Receiver Active</p>
            <p className="text-xs text-primary-fixed/90">
              Pickup Slot {merchant.pickupWindowStart} – {merchant.pickupWindowEnd} • Auto-syncing counter shelf assignments
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
          <span className="px-3 py-1 rounded-full bg-white/15">{toPackCount} To Pack</span>
          <span className="px-3 py-1 rounded-full bg-white/15">{readyCount} Ready</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[40px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
              tab === item.key
                ? 'bg-primary text-white'
                : 'bg-white border border-outline-variant/50 text-on-surface-variant'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Order Cards */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <Package className="w-9 h-9 text-outline mx-auto" />
          <p className="font-bold text-on-surface">No orders in this queue column</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const firstItem = order.itemsSummary[0];
            const isCash =
              order.paymentMethod === 'cash_pickup' || order.paymentMethod === 'cash_delivery';
            const nextStatus = getNextOrderStatus(order.status);
            const shelfVal = shelfDrafts[order.id] ?? order.shelfLabel;

            const actionLabel =
              order.status === 'confirmed'
                ? 'Start Packing'
                : order.status === 'packing'
                  ? 'Mark Ready for Pickup'
                  : order.status === 'ready'
                    ? 'Verify & Hand Over'
                    : 'Handed Over';

            return (
              <article key={order.id} className="surface-card rounded-3xl p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-on-surface tabular-nums">
                        {order.orderCode}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-extrabold text-secondary tabular-nums">
                        PIN #{order.pinCode}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-on-surface mt-0.5">
                      {order.customerName} • <span className="text-outline font-normal">{order.timeAgoLabel}</span>
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize whitespace-nowrap shrink-0 ${
                      order.status === 'ready'
                        ? 'bg-primary text-white'
                        : order.status === 'collected'
                          ? 'bg-primary-fixed text-on-primary-container'
                          : 'bg-secondary-fixed text-on-secondary-fixed'
                    }`}
                  >
                    {order.status === 'collected' ? 'Handed Over' : order.status}
                  </span>
                </div>

                {/* Items */}
                <div className="flex items-center gap-3 bg-surface-container-low rounded-2xl p-2.5">
                  <SafeImage
                    src={firstItem?.photoUrl}
                    alt={firstItem?.title ?? 'Order bag'}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    {order.itemsSummary.map((line, i) => (
                      <p key={i} className="font-bold text-on-surface truncate">
                        {line.qty}× {line.title}
                      </p>
                    ))}
                    <p className="text-outline mt-0.5 tabular-nums">
                      Total {formatEur(order.totalEur)} • Your net {formatEur(order.merchantPayoutEur)} (75%)
                    </p>
                  </div>
                </div>

                {/* Fulfilment & Cash Reminders */}
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-bold text-on-surface">
                    {order.fulfilmentType === 'courier' ? (
                      <>
                        <Bike className="w-3.5 h-3.5 text-secondary" />
                        Eco-Courier Transfer
                      </>
                    ) : (
                      <>
                        <Store className="w-3.5 h-3.5 text-primary" />
                        Counter Collection
                      </>
                    )}
                  </span>

                  {isCash ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-extrabold">
                      <Banknote className="w-3.5 h-3.5 text-secondary" />
                      Collect {formatEur(order.totalEur)} Cash
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed/70 text-on-primary-container text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Paid Online
                    </span>
                  )}
                </div>

                {/* Shelf assignment + Progress CTA */}
                <div className="pt-2 border-t border-surface-container flex items-center gap-2">
                  <select
                    aria-label={`Assign shelf for ${order.orderCode}`}
                    value={shelfVal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setShelfDrafts((prev) => ({ ...prev, [order.id]: val }));
                      onUpdateStatus(order.id, order.status, val);
                    }}
                    className="min-h-[42px] px-3 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs font-bold text-on-surface shrink-0"
                  >
                    <option value="Shelf A-1">Shelf A-1</option>
                    <option value="Shelf A-2">Shelf A-2</option>
                    <option value="Shelf A-3">Shelf A-3</option>
                    <option value="Shelf B-1">Shelf B-1</option>
                    <option value="Courier A-4">Courier A-4</option>
                    <option value="Counter B">Counter B</option>
                  </select>

                  {nextStatus ? (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, nextStatus, shelfVal)}
                      className={`flex-1 min-h-[42px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                        nextStatus === 'collected'
                          ? 'bg-primary hover:bg-primary-hover text-white'
                          : 'bg-secondary hover:bg-secondary-hover text-white'
                      }`}
                    >
                      {actionLabel}
                    </button>
                  ) : (
                    <span className="flex-1 text-center text-xs font-extrabold text-primary flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Completed
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* QR / PIN Pass Scanner Modal */}
      {scannerOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-scanner-title"
        >
          <form
            onSubmit={handleVerify}
            className="bg-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 surface-card-lifted"
          >
            <div className="flex items-center justify-between">
              <h2 id="pin-scanner-title" className="text-lg font-extrabold text-on-surface flex items-center gap-2">
                <QrCode className="w-5 h-5 text-primary" />
                Verify Customer Pickup Pass
              </h2>
              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                aria-label="Close pass verifier"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-3xl bg-on-surface text-white p-6 text-center space-y-2 relative overflow-hidden">
              <div className="w-28 h-28 mx-auto rounded-2xl border-2 border-dashed border-primary-fixed/80 flex items-center justify-center">
                <QrCode className="w-12 h-12 text-primary-fixed" />
              </div>
              <p className="text-xs font-semibold text-primary-fixed">
                Enter the 4-digit counter PIN to verify handover
              </p>
            </div>

            <div>
              <label htmlFor="counter-pin-input" className="block text-xs font-bold text-on-surface mb-1">
                4-Digit Counter PIN
              </label>
              <input
                id="counter-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 7824"
                className="w-full min-h-[52px] px-4 rounded-2xl bg-white border border-outline-variant text-center text-2xl font-extrabold tracking-[0.35em] tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {storeOrders.filter((o) => o.status !== 'collected').length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-outline font-semibold">Quick test PINs:</span>
                {storeOrders
                  .filter((o) => o.status !== 'collected')
                  .slice(0, 3)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setPinInput(o.pinCode)}
                      className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-primary-fixed font-extrabold text-on-surface tabular-nums"
                    >
                      #{o.pinCode}
                    </button>
                  ))}
              </div>
            )}

            {pinError && (
              <p role="alert" className="text-xs font-bold text-error">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-full bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              Confirm Verification &amp; Hand Over
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
