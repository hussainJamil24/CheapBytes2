import { useState } from 'react';
import {
  Search,
  Download,
  ChevronDown,
  MessageSquare,
  Ban,
  CheckCircle2,
  X,
  Send,
} from 'lucide-react';
import type { BootstrapPayload, OrderRecord } from '../../types';
import { buildCsvContent, formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

type CustomerRow = BootstrapPayload['customers'][number];

interface AdminCustomersViewProps {
  customers: CustomerRow[];
  orders: OrderRecord[];
  onToggleStatus: (customerId: number, nextStatus: 'active' | 'suspended') => Promise<void>;
  onSendSms: (customerId: number, recipientName: string, message: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminCustomersView({
  customers,
  orders,
  onToggleStatus,
  onSendSms,
  onNotify,
}: AdminCustomersViewProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All');
  const [segment, setSegment] = useState('All');
  const [expandedUid, setExpandedUid] = useState<string | null>(customers[0]?.uid ?? null);
  const [smsTarget, setSmsTarget] = useState<CustomerRow | null>(null);
  const [smsText, setSmsText] = useState(
    'Hello from CheapBytes Cyprus! Your pickup window opens at 19:30 EET tonight.',
  );
  const [suspendTarget, setSuspendTarget] = useState<CustomerRow | null>(null);

  const filtered = customers.filter((c) => {
    if (city !== 'All' && c.city !== city) return false;
    if (segment !== 'All' && c.segment !== segment) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.segment.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportCsv = () => {
    const csv = buildCsvContent(
      ['Name', 'City', 'Segment', 'Tier', 'Food Saved kg', 'Status', 'Orders', 'Total EUR'],
      filtered.map((c) => [
        c.fullName,
        c.city,
        c.segment,
        c.tierLabel,
        c.foodSavedKg.toFixed(1),
        c.status,
        c.orderCount,
        c.totalSpentEur.toFixed(2),
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cheapbytes-cyprus-rescuers.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported Cyprus rescuer directory CSV.');
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            Live Dispatch Audit &amp; Directory
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Customer Directory
          </h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="min-h-[44px] px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 self-start whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Directory CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Active Shoppers
          </p>
          <p className="text-2xl font-extrabold text-on-surface tabular-nums mt-1">1,420</p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Repeat Rescuers
          </p>
          <p className="text-2xl font-extrabold text-primary tabular-nums mt-1">78.4%</p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Avg CSAT Score
          </p>
          <p className="text-2xl font-extrabold text-secondary tabular-nums mt-1">4.9 / 5</p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
            Food Rescued
          </p>
          <p className="text-2xl font-extrabold text-primary tabular-nums mt-1">8,420 kg</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-outline absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rescuer name, city, or segment..."
            aria-label="Search customers"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-full bg-white border border-outline-variant/60 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter customers by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="min-h-[40px] px-3.5 rounded-full bg-white border border-outline-variant/60 text-xs font-bold"
          >
            <option value="All">All Cities</option>
            <option value="Nicosia">Nicosia</option>
            <option value="Limassol">Limassol</option>
            <option value="Larnaca">Larnaca</option>
            <option value="Paphos">Paphos</option>
          </select>
          <select
            aria-label="Filter customers by segment"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="min-h-[40px] px-3.5 rounded-full bg-white border border-outline-variant/60 text-xs font-bold"
          >
            <option value="All">All Segments</option>
            <option value="VIP Rescuer">VIP Rescuer</option>
            <option value="Frequent">Frequent</option>
            <option value="Student">Student</option>
          </select>
        </div>
      </div>

      {/* Directory Rows */}
      <div className="space-y-3">
        {filtered.map((customer) => {
          const isOpen = expandedUid === customer.uid;
          const custOrders = orders.filter((o) => o.userUid === customer.uid);
          const isSuspended = customer.status === 'suspended';

          return (
            <div key={customer.id} className="surface-card rounded-3xl overflow-hidden">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedUid(isOpen ? null : customer.uid)}
                  className="flex items-center gap-3.5 text-left min-w-0 flex-1"
                >
                  <SafeImage
                    src={customer.avatarUrl}
                    alt={customer.fullName}
                    variant="avatar"
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-extrabold text-on-surface truncate">
                        {customer.fullName}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isSuspended
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-primary-fixed text-on-primary-container'
                        }`}
                      >
                        {isSuspended ? 'Suspended' : customer.segment}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      {customer.city} • {customer.maskedContact}
                    </p>
                    <p className="text-[11px] text-primary font-semibold tabular-nums mt-0.5">
                      {customer.foodSavedKg.toFixed(1)} kg rescued • {custOrders.length} recent orders
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setSmsTarget(customer)}
                    className="min-h-[40px] px-3.5 rounded-full bg-surface-container hover:bg-primary-fixed text-on-surface text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-primary" />
                    SMS Notice
                  </button>
                  <button
                    type="button"
                    onClick={() => setSuspendTarget(customer)}
                    className={`min-h-[40px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                      isSuspended
                        ? 'bg-primary text-white'
                        : 'bg-surface-container hover:bg-error-container hover:text-error text-on-surface-variant'
                    }`}
                  >
                    {isSuspended ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Reinstate
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        Suspend
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedUid(isOpen ? null : customer.uid)}
                    aria-label={`Toggle order history for ${customer.fullName}`}
                    className="min-w-[36px] min-h-[36px] rounded-full hover:bg-surface-container flex items-center justify-center"
                  >
                    <ChevronDown
                      className={`w-4 h-4 text-outline transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-surface-container bg-surface-container-low/50 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                    Recent Order History
                  </p>
                  {custOrders.length === 0 ? (
                    <p className="text-xs text-outline">No orders logged in this billing window.</p>
                  ) : (
                    custOrders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs border border-outline-variant/30"
                      >
                        <div className="min-w-0">
                          <span className="font-extrabold text-on-surface tabular-nums">
                            {o.orderCode}
                          </span>{' '}
                          <span className="text-on-surface-variant">
                            • {o.merchantName} ({o.pickupWindow})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="capitalize text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-container">
                            {o.status}
                          </span>
                          <span className="font-extrabold tabular-nums">
                            {formatEur(o.totalEur)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* SMS Notice Modal */}
      {smsTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sms-modal-title"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!smsText.trim()) return;
              await onSendSms(smsTarget.id, smsTarget.fullName, smsText.trim());
              setSmsTarget(null);
            }}
            className="bg-surface w-full max-w-md rounded-3xl p-5 space-y-4 surface-card-lifted"
          >
            <div className="flex items-center justify-between">
              <h2 id="sms-modal-title" className="text-base font-extrabold text-on-surface">
                Send Direct SMS Notice
              </h2>
              <button
                type="button"
                onClick={() => setSmsTarget(null)}
                aria-label="Close SMS dialog"
                className="min-w-[40px] min-h-[40px] rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Recipient: <strong className="text-on-surface">{smsTarget.fullName}</strong> ({smsTarget.city})
            </p>
            <textarea
              rows={3}
              maxLength={320}
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              aria-label="SMS message body"
              className="w-full p-3 rounded-2xl bg-white border border-outline-variant/60 text-sm resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSmsTarget(null)}
                className="min-h-[44px] px-4 rounded-full bg-surface-container text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Dispatch SMS
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Suspend / Reinstate Modal */}
      {suspendTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="suspend-modal-title"
        >
          <div className="bg-surface w-full max-w-sm rounded-3xl p-5 space-y-4 surface-card-lifted">
            <h2 id="suspend-modal-title" className="text-base font-extrabold text-on-surface">
              {suspendTarget.status === 'suspended' ? 'Reinstate Rescuer Account?' : 'Suspend Rescuer Account?'}
            </h2>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {suspendTarget.status === 'suspended'
                ? `${suspendTarget.fullName} will be able to reserve mystery bags across Cyprus again.`
                : `${suspendTarget.fullName} will be temporarily prevented from creating new reservations pending support review.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="min-h-[44px] px-4 rounded-full bg-surface-container text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const next = suspendTarget.status === 'suspended' ? 'active' : 'suspended';
                  await onToggleStatus(suspendTarget.id, next);
                  setSuspendTarget(null);
                }}
                className={`min-h-[44px] px-5 rounded-full text-white text-xs font-bold ${
                  suspendTarget.status === 'suspended' ? 'bg-primary' : 'bg-error'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
