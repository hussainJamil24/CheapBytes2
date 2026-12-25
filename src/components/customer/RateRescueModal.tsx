import { useState } from 'react';
import { X, Star, Leaf, Camera, Globe, Sparkles, Check } from 'lucide-react';
import type { OrderRecord } from '../../types';
import { PHOTOS } from '../../data/media';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface RateRescueModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onSubmit: (payload: {
    orderId: number;
    orderCode: string;
    merchantId: number;
    listingId: number | null;
    rating: number;
    freshnessTag: string;
    valueTag: string;
    hospitalityTag: string;
    varietyTag: string;
    note: string;
    photoUrl: string;
    sharedToFeed: boolean;
    paidEur: number;
    retailValueEur: number;
    foodKg: number;
  }) => Promise<void>;
}

const FRESHNESS = ['Fresh out of oven', 'Perfect state', 'Good for toasting', 'Slightly dry'];
const VALUE = ['Incredible (3x+ value)', 'Solid Fair Deal', 'Modest'];
const HOSPITALITY = ['Warm Cypriot hospitality', 'Quick < 1 min handoff', 'Brief wait'];
const VARIETY = ['Generous variety & pastry mix', 'Standard mix', 'Mostly single item'];

const HAUL_PHOTO_CHOICES = [
  { label: 'Bakery Spread', url: PHOTOS.haulZorbas },
  { label: 'Meze Box', url: PHOTOS.haulMeze },
  { label: 'Halloumi Board', url: PHOTOS.haulDeli },
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement (1/5)',
  2: 'Okay Rescue (2/5)',
  3: 'Good Value (3/5)',
  4: 'Great Rescue! (4/5)',
  5: 'Outstanding Rescue! (5/5)',
};

export function RateRescueModal({ order, onClose, onSubmit }: RateRescueModalProps) {
  const [rating, setRating] = useState(5);
  const [freshnessTag, setFreshnessTag] = useState(FRESHNESS[0]);
  const [valueTag, setValueTag] = useState(VALUE[0]);
  const [hospitalityTag, setHospitalityTag] = useState(HOSPITALITY[0]);
  const [varietyTag, setVarietyTag] = useState(VARIETY[0]);
  const [photoUrl, setPhotoUrl] = useState<string>(PHOTOS.haulZorbas);
  const [note, setNote] = useState(
    'The olive pie (eliopita) and warm halloumi pastries were incredible! Easily worth €20+, collected in under 30 seconds at the counter.',
  );
  const [sharedToFeed, setSharedToFeed] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!order) return null;

  const firstItem = order.itemsSummary[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        orderId: order.id,
        orderCode: order.orderCode,
        merchantId: order.merchantId,
        listingId: firstItem?.listingId ?? null,
        rating,
        freshnessTag,
        valueTag,
        hospitalityTag,
        varietyTag,
        note: note.trim(),
        photoUrl,
        sharedToFeed,
        paidEur: order.subtotalEur,
        retailValueEur: order.retailTotalEur,
        foodKg: order.foodKg,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-rescue-title"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl surface-card-lifted overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-outline-variant/30 flex items-center justify-between bg-surface">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close rating dialog"
              className="min-w-[44px] min-h-[44px] -ml-2 rounded-full hover:bg-surface-container flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 id="rate-rescue-title" className="text-lg font-extrabold text-on-surface">
              Rate Your Rescue
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-outline-variant/40 text-xs font-bold tabular-nums">
            {order.orderCode}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Accomplished Banner */}
          <div className="rounded-3xl p-4 bg-gradient-to-r from-primary-fixed/65 via-surface-container-low to-secondary-fixed/55 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                Rescue Mission Accomplished
              </p>
              <p className="font-extrabold text-base text-on-surface truncate">
                {order.merchantName} • {order.merchantBranch}
              </p>
            </div>
          </div>

          {/* Bag Summary */}
          <div className="surface-card rounded-2xl p-3.5 flex items-center gap-3">
            <SafeImage
              src={firstItem?.photoUrl}
              alt={firstItem?.title ?? 'Surplus Bag'}
              className="w-16 h-16 rounded-xl object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-extrabold text-sm text-on-surface truncate">
                  {firstItem?.title ?? 'Daily Bake Mystery Bag'}
                </p>
                <span className="font-extrabold text-sm text-secondary tabular-nums whitespace-nowrap">
                  {formatEur(order.subtotalEur)}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                Retail value {formatEur(order.retailTotalEur)} • Saved {formatEur(order.savingsEur)}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-container text-[10px] font-extrabold tabular-nums">
                  {order.foodKg.toFixed(1)} kg rescued
                </span>
                <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-extrabold tabular-nums">
                  {order.co2Kg.toFixed(1)} kg CO₂e saved
                </span>
              </div>
            </div>
          </div>

          {/* 5-Star Rating */}
          <div className="surface-card rounded-3xl p-5 text-center space-y-3">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-tertiary">
              Your Honest Impression
            </p>
            <h3 className="text-xl font-extrabold text-on-surface">
              How was your surplus rescue?
            </h3>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  aria-label={`Rate ${num} out of 5 stars`}
                  className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-8 h-8 ${
                      num <= rating
                        ? 'text-secondary-bright fill-secondary-bright'
                        : 'text-outline-variant'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              {RATING_LABELS[rating]}
            </span>
          </div>

          {/* Category Detail Chips */}
          <div className="surface-card rounded-3xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-on-surface">Rescue Details</h4>
              <span className="text-[11px] text-outline">Tap to adjust</span>
            </div>

            {[
              { label: 'Surplus Food Freshness', items: FRESHNESS, val: freshnessTag, set: setFreshnessTag },
              { label: 'Value for Money', items: VALUE, val: valueTag, set: setValueTag },
              { label: 'Pickup & Staff Hospitality', items: HOSPITALITY, val: hospitalityTag, set: setHospitalityTag },
              { label: 'Surprise Assortment', items: VARIETY, val: varietyTag, set: setVarietyTag },
            ].map((group) => (
              <div key={group.label} className="space-y-1.5">
                <p className="text-xs font-bold text-on-surface">{group.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((chip) => {
                    const active = group.val === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => group.set(chip)}
                        className={`min-h-[36px] px-3 rounded-full text-xs font-bold transition-colors ${
                          active
                            ? 'bg-primary text-white'
                            : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Haul Photo Proof */}
          <div className="surface-card rounded-3xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm text-on-surface flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-primary" />
                Show off your rescue haul!
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-secondary text-[10px] font-extrabold">
                +15 Eco-Points
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {HAUL_PHOTO_CHOICES.map((choice) => {
                const active = photoUrl === choice.url;
                return (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={() => setPhotoUrl(choice.url)}
                    className={`relative h-20 rounded-2xl overflow-hidden border-2 transition-all ${
                      active ? 'border-primary ring-2 ring-primary-fixed' : 'border-transparent opacity-80'
                    }`}
                  >
                    <SafeImage src={choice.url} alt={choice.label} className="w-full h-full object-cover" />
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <span className="absolute bottom-1 left-1 right-1 text-[10px] font-bold text-white bg-black/55 rounded-full px-1.5 py-0.5 truncate">
                      {choice.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div className="surface-card rounded-3xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="review-note" className="font-extrabold text-on-surface">
                Surprise Details &amp; Note
              </label>
              <span className="text-outline tabular-nums">{note.length} / 500</span>
            </div>
            <textarea
              id="review-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What delicious items did you find?"
              className="w-full rounded-2xl bg-surface-container-low p-3 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
          </div>

          {/* Share to Community Feed Toggle */}
          <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4.5 h-4.5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-on-surface">Share in Cyprus Surplus Feed</p>
                <p className="text-[11px] text-on-surface-variant">
                  Inspire neighbors to rescue local bakery bags.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sharedToFeed}
              aria-label="Share review in Cyprus Surplus Feed"
              onClick={() => setSharedToFeed((v) => !v)}
              className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                sharedToFeed ? 'bg-primary' : 'bg-surface-dim'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  sharedToFeed ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-4 bg-white border-t border-outline-variant/30 space-y-2 shrink-0">
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60"
          >
            <Star className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Review & Earn 25 Rescuer Points'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[36px] text-xs font-bold text-on-surface-variant hover:text-on-surface"
          >
            Skip for Now
          </button>
        </div>
      </form>
    </div>
  );
}
