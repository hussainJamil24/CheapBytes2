import { useState } from 'react';
import {
  ArrowLeft,
  Star,
  Heart,
  Leaf,
  HelpCircle,
  Info,
  Store,
  Bike,
  Clock,
  MapPin,
  ShieldCheck,
  Minus,
  Plus,
  ShoppingBag,
  Navigation,
} from 'lucide-react';
import type { Listing, Merchant, ReviewRecord } from '../../types';
import { formatEur } from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface BagDetailModalProps {
  listing: Listing | null;
  merchant: Merchant | null;
  reviews: ReviewRecord[];
  isFavorite: boolean;
  ecoCourierFeeEur: number;
  onClose: () => void;
  onToggleFavorite: (merchantId: number) => void;
  onOpenMap: () => void;
  onAddToCart: (listing: Listing, qty: number, fulfilment: 'pickup' | 'courier', goToCart: boolean) => void;
}

export function BagDetailModal({
  listing,
  merchant,
  reviews,
  isFavorite,
  ecoCourierFeeEur,
  onClose,
  onToggleFavorite,
  onOpenMap,
  onAddToCart,
}: BagDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [fulfilment, setFulfilment] = useState<'pickup' | 'courier'>('pickup');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  if (!listing || !merchant) return null;

  const photos = listing.photos.length > 0 ? listing.photos : [{ id: 'fallback', url: merchant.coverUrl, alt: listing.title, isCover: true }];
  const currentPhoto = photos[Math.min(activePhotoIdx, photos.length - 1)];
  const isSoldOut = !listing.isActive || listing.stockQty <= 0;
  const maxQty = Math.max(1, listing.stockQty);
  const safeQty = Math.min(qty, maxQty);
  const totalEur = listing.salePrice * safeQty + (fulfilment === 'courier' ? ecoCourierFeeEur : 0);
  const merchantReview = reviews.find((r) => r.merchantId === merchant.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-detail-title"
    >
      <div className="bg-surface w-full sm:max-w-2xl max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-3xl surface-card-lifted overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-surface/95 backdrop-blur-md border-b border-outline-variant/30 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to marketplace"
              className="min-w-[44px] min-h-[44px] rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 id="bag-detail-title" className="text-base sm:text-lg font-extrabold text-on-surface truncate">
              {listing.kind === 'mystery_bag' ? 'Mystery Bag Details' : 'Surplus Product Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(merchant.id)}
            aria-label={isFavorite ? 'Remove store from favorites' : 'Add store to favorites'}
            className="min-w-[44px] min-h-[44px] rounded-full bg-white border border-outline-variant/40 flex items-center justify-center text-on-surface shrink-0"
          >
            <Heart className={`w-4.5 h-4.5 ${isFavorite ? 'fill-secondary text-secondary' : ''}`} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Hero Photo & Gallery Thumbnails */}
          <div className="space-y-2.5">
            <div className="relative h-60 sm:h-72 rounded-3xl overflow-hidden bg-surface-container">
              <SafeImage
                src={currentPhoto.url}
                alt={currentPhoto.alt || listing.title}
                className="w-full h-full object-cover"
                eager
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />

              <span
                className={`absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap shadow-sm flex items-center gap-1.5 ${
                  isSoldOut ? 'bg-on-surface text-white' : 'bg-secondary-container text-on-secondary-fixed'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isSoldOut ? 'bg-error' : 'bg-secondary'}`} />
                {isSoldOut ? 'Sold Out • Auto-Locked' : `Only ${listing.stockQty} left`}
              </span>

              <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-white/95 text-on-surface text-xs font-bold flex items-center gap-1 tabular-nums shadow-sm">
                <Star className="w-3.5 h-3.5 text-secondary-bright fill-secondary-bright" />
                {listing.rating.toFixed(1)}
                <span className="text-outline font-medium">({listing.reviewCount})</span>
              </span>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-primary-fixed">
                  <Leaf className="w-3 h-3" />
                  Surplus Rescue • {listing.category}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight mt-0.5">
                  {listing.title}
                </h3>
              </div>
            </div>

            {photos.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    aria-label={`View photo ${idx + 1} of ${photos.length}`}
                    className={`w-16 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      idx === activePhotoIdx
                        ? 'border-secondary scale-[1.02]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={photo.url} alt={photo.alt} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Merchant Row */}
          <div className="surface-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-surface-container flex items-center justify-center font-extrabold text-secondary text-base shrink-0">
                {merchant.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-on-surface truncate">{merchant.name}</p>
                <p className="text-xs text-on-surface-variant truncate">
                  {merchant.branch} • {merchant.district}
                </p>
                <p className="text-[11px] text-tertiary font-semibold mt-0.5">
                  {merchant.distanceKm.toFixed(1)} km away ({merchant.walkMin} min walk)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMap();
              }}
              className="min-h-[40px] px-3.5 rounded-full bg-surface-container-low hover:bg-surface-container text-primary text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" />
              Directions
            </button>
          </div>

          {/* Price & Planet Impact */}
          <div className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5 whitespace-nowrap">
                <span className="text-3xl font-extrabold text-secondary tabular-nums">
                  {formatEur(listing.salePrice)}
                </span>
                <span className="text-sm text-outline line-through tabular-nums">
                  {formatEur(listing.retailPrice)}
                </span>
              </div>
              <span className="px-3.5 py-1 rounded-full bg-secondary-container text-on-secondary-fixed text-xs font-extrabold tabular-nums whitespace-nowrap">
                {listing.discountPct}% OFF
              </span>
            </div>

            <div className="rounded-2xl bg-primary-fixed/45 px-3.5 py-2.5 flex items-center gap-3 text-on-primary-container">
              <div className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center text-primary shrink-0">
                <Leaf className="w-4 h-4" />
              </div>
              <p className="text-xs leading-relaxed">
                <span className="font-bold">Planet Impact:</span> Rescuing this bag saves{' '}
                <span className="font-bold tabular-nums">~{listing.foodWeightKg.toFixed(1)} kg</span> of food &amp;{' '}
                <span className="font-bold tabular-nums">~{listing.co2OffsetKg.toFixed(1)} kg CO₂e</span>!
              </p>
            </div>
          </div>

          {/* What is inside */}
          <div className="surface-card rounded-2xl p-4 space-y-3">
            <h4 className="font-extrabold text-sm text-tertiary flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              {listing.kind === 'mystery_bag' ? 'What is a Mystery Bag?' : 'About this surplus bake'}
            </h4>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {listing.description}
            </p>
            {listing.likelyItems.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                  Likely Items Today
                </p>
                <div className="flex flex-wrap gap-2">
                  {listing.likelyItems.map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1.5 rounded-full bg-surface-container-low text-xs font-semibold text-on-surface"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="pt-2 border-t border-surface-container flex items-center gap-2 text-xs text-on-surface-variant">
              <Info className="w-4 h-4 text-outline shrink-0" />
              <span>
                {listing.dietaryTags.length > 0 ? `${listing.dietaryTags.join(', ')}. ` : ''}
                Contains: <strong className="text-on-surface">{listing.allergens.join(', ') || 'Ask counter staff'}</strong>.
              </span>
            </div>
          </div>

          {/* Fulfilment Method */}
          <div className="surface-card rounded-2xl p-4 space-y-3">
            <h4 className="font-extrabold text-sm text-on-surface">Fulfilment Method</h4>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface-container-low">
              <button
                type="button"
                onClick={() => setFulfilment('pickup')}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  fulfilment === 'pickup'
                    ? 'bg-white text-on-surface shadow-sm'
                    : 'text-on-surface-variant'
                }`}
              >
                <Store className="w-4 h-4 text-primary shrink-0" />
                Pickup (Free)
              </button>
              <button
                type="button"
                onClick={() => setFulfilment('courier')}
                className={`min-h-[46px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  fulfilment === 'courier'
                    ? 'bg-white text-on-surface shadow-sm'
                    : 'text-on-surface-variant'
                }`}
              >
                <Bike className="w-4 h-4 text-secondary shrink-0" />
                Eco-Courier (+{formatEur(ecoCourierFeeEur)})
              </button>
            </div>

            <div className="rounded-2xl bg-tertiary-fixed/35 px-3.5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-tertiary">
                  Pickup Window
                </p>
                <p className="text-sm font-extrabold text-on-surface">
                  {listing.pickupDateLabel}, {listing.pickupWindow}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  Present your digital QR code or 4-digit counter PIN at collection.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white text-tertiary text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0">
                <Clock className="w-3 h-3" />
                {listing.startsInLabel}
              </span>
            </div>
          </div>

          {/* Store Location mini card */}
          <div className="surface-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-sm text-on-surface flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" />
                Store Location
              </h4>
              <span className="text-xs text-outline truncate">{merchant.district}</span>
            </div>
            <div className="relative h-28 rounded-2xl overflow-hidden bg-[#efeae0] border border-outline-variant/30 flex items-center justify-center">
              <svg viewBox="0 0 400 120" className="w-full h-full" aria-hidden="true">
                <rect width="400" height="120" fill="#f3eee3" />
                <path d="M 0 62 Q 200 45 400 72" stroke="#ffffff" strokeWidth="10" fill="none" />
                <path d="M 195 0 L 205 120" stroke="#f0d5c3" strokeWidth="8" fill="none" />
                <circle cx="200" cy="58" r="24" fill="#9d4400" opacity="0.16" />
                <circle cx="200" cy="58" r="14" fill="#9d4400" />
              </svg>
              <span className="absolute bottom-2 left-2.5 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-on-surface shadow-sm">
                {merchant.address}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant">{merchant.parkingNote}</p>
          </div>

          {/* Community Verified Quote */}
          <div className="rounded-2xl bg-surface-container-low p-4 border border-outline-variant/30">
            <p className="text-xs font-extrabold text-primary flex items-center gap-1.5 mb-1">
              <ShieldCheck className="w-4 h-4" />
              Community Verified
            </p>
            <p className="text-xs italic text-on-surface-variant leading-relaxed">
              &ldquo;
              {merchantReview?.note ??
                'Saved 2 giant sourdough loaves and 4 warm cheese pies last Tuesday! Best bakery deal in Nicosia.'}
              &rdquo;
            </p>
            <p className="text-[11px] font-bold text-on-surface mt-1.5">
              — {merchantReview?.authorName ?? 'Elena M., Phaneromeni'}
            </p>
          </div>
        </div>

        {/* Sticky Bottom CTA Bar */}
        <div className="p-4 bg-white border-t border-outline-variant/30 flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center rounded-full bg-surface-container-low border border-outline-variant/50 p-1 shrink-0">
            <button
              type="button"
              disabled={isSoldOut || safeQty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-white disabled:opacity-40"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center font-extrabold text-sm tabular-nums">{safeQty}</span>
            <button
              type="button"
              disabled={isSoldOut || safeQty >= maxQty}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              aria-label="Increase quantity"
              className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-white disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={isSoldOut}
            onClick={() => {
              onAddToCart(listing, safeQty, fulfilment, false);
              onClose();
            }}
            className="hidden sm:inline-flex min-h-[48px] px-4 rounded-full bg-primary-fixed hover:bg-primary-fixed-dim text-on-primary-container font-bold text-xs items-center justify-center whitespace-nowrap transition-colors disabled:opacity-45"
          >
            Add to Cart
          </button>

          <button
            type="button"
            disabled={isSoldOut}
            onClick={() => {
              onAddToCart(listing, safeQty, fulfilment, true);
              onClose();
            }}
            className="flex-1 min-h-[48px] px-5 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md whitespace-nowrap transition-colors disabled:opacity-45"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              {isSoldOut ? 'Currently Sold Out' : `Buy Now • ${formatEur(totalEur)}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
