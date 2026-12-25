import { useMemo, useState } from 'react';
import {
  Search,
  Map as MapIcon,
  List,
  Plus,
  Minus,
  Crosshair,
  Clock,
  Heart,
  Navigation,
  ShoppingBag,
  BadgeCheck,
  Bike,
  Store,
  Zap,
} from 'lucide-react';
import type { Listing, Merchant } from '../../types';
import { formatEur } from '../../utils/commerce';
import { t, type Lang } from '../../utils/i18n';
import { SafeImage } from '../shared/SafeImage';

interface MapDiscoveryViewProps {
  lang: Lang;
  merchants: Merchant[];
  listings: Listing[];
  favoriteMerchantIds: Set<number>;
  ecoCourierFeeEur: number;
  onBackToList: () => void;
  onSelectListing: (listing: Listing) => void;
  onReserveNow: (listing: Listing, fulfilment: 'pickup' | 'courier') => void;
  onToggleFavorite: (merchantId: number) => void;
}

const DISTRICTS = [
  { key: 'All', label: 'All Cyprus', sub: '28 Bags' },
  { key: 'Nicosia', label: 'Nicosia Old Town', sub: 'Ledras & Eleftheria' },
  { key: 'Limassol', label: 'Limassol Marina', sub: 'Old Port' },
  { key: 'Larnaca', label: 'Larnaca Finikoudes', sub: 'Seafront' },
  { key: 'Paphos', label: 'Kato Paphos', sub: 'Harbour Walk' },
] as const;

export function MapDiscoveryView({
  lang,
  merchants,
  listings,
  favoriteMerchantIds,
  ecoCourierFeeEur,
  onBackToList,
  onSelectListing,
  onReserveNow,
  onToggleFavorite,
}: MapDiscoveryViewProps) {
  const [district, setDistrict] = useState<string>('All');
  const [searchText, setSearchText] = useState('Ledras & Eleftheria, Nicosia');
  const [zoom, setZoom] = useState<number>(1);
  const [fulfilment, setFulfilment] = useState<'pickup' | 'courier'>('pickup');
  const [selectedMerchantId, setSelectedMerchantId] = useState<number>(merchants[0]?.id ?? 1);
  const [filterUnderFive, setFilterUnderFive] = useState(false);

  const visiblePins = useMemo(() => {
    return merchants
      .filter((m) => district === 'All' || m.city === district)
      .map((merchant) => {
        const merchantListings = listings.filter(
          (l) => l.merchantId === merchant.id && l.isActive && l.stockQty > 0,
        );
        const filtered = filterUnderFive
          ? merchantListings.filter((l) => l.salePrice <= 5)
          : merchantListings;
        const primaryListing = filtered[0] ?? merchantListings[0] ?? null;
        const totalStock = merchantListings.reduce((sum, l) => sum + l.stockQty, 0);
        return { merchant, primaryListing, totalStock, matchesFilter: filtered.length > 0 };
      })
      .filter((p) => !filterUnderFive || p.matchesFilter);
  }, [merchants, listings, district, filterUnderFive]);

  const activePin =
    visiblePins.find((p) => p.merchant.id === selectedMerchantId) ?? visiblePins[0] ?? null;

  const activeListing = activePin?.primaryListing ?? null;
  const activeMerchant = activePin?.merchant ?? null;
  const displayPrice = activeListing
    ? activeListing.salePrice + (fulfilment === 'courier' ? ecoCourierFeeEur : 0)
    : 0;
  const totalBagsAcross = listings
    .filter((l) => l.isActive && l.stockQty > 0)
    .reduce((sum, l) => sum + l.stockQty, 0);

  return (
    <div className="space-y-4 pb-8">
      {/* Top Search & Map/List Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-outline absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Search Cyprus neighborhood"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-full bg-white border border-outline-variant/60 text-sm text-on-surface shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterUnderFive((v) => !v)}
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
              filterUnderFive
                ? 'bg-secondary text-white'
                : 'bg-white border border-outline-variant/60 text-on-surface-variant'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Under €5
          </button>
          <div className="inline-flex p-1 rounded-full bg-white border border-outline-variant/60 shadow-sm shrink-0">
            <button
              type="button"
              onClick={onBackToList}
              className="min-h-[38px] px-3.5 rounded-full text-on-surface-variant hover:text-on-surface text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <List className="w-3.5 h-3.5" />
              {t(lang, 'list')}
            </button>
            <button
              type="button"
              aria-pressed="true"
              className="min-h-[38px] px-3.5 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              {t(lang, 'map')}
            </button>
          </div>
        </div>
      </div>

      {/* Main Map + Side / Bottom Merchant Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Stylized SVG Mediterranean Map */}
        <div className="lg:col-span-7 xl:col-span-8 relative h-[430px] sm:h-[500px] rounded-3xl overflow-hidden border border-outline-variant/40 bg-[#f4efe5] shadow-sm">
          <div
            className="w-full h-full transition-transform duration-300 origin-center"
            style={{ transform: `scale(${zoom})` }}
          >
            <svg
              viewBox="0 0 800 560"
              className="w-full h-full object-cover"
              role="img"
              aria-label="Stylized Cyprus and Old Town Nicosia rescue map"
            >
              {/* Warm limestone land canvas */}
              <rect width="800" height="560" fill="#f5efe3" />
              {/* Venetian wall park ring */}
              <path
                d="M 110 120 Q 400 20 690 120 Q 750 280 640 430 Q 400 520 150 410 Q 50 280 110 120 Z"
                fill="#e2eadf"
                stroke="#cfe0ca"
                strokeWidth="12"
              />
              {/* Inner old town quarter */}
              <path
                d="M 165 150 Q 400 72 630 150 Q 675 270 595 385 Q 400 455 200 370 Q 120 270 165 150 Z"
                fill="#f8f4ec"
              />
              {/* Sea strip indicator bottom corner */}
              <path
                d="M 0 475 Q 240 450 480 495 T 800 470 L 800 560 L 0 560 Z"
                fill="#dce9e7"
                opacity="0.7"
              />
              {/* Primary avenues */}
              <path d="M 380 40 L 385 280 L 495 540" stroke="#ffffff" strokeWidth="14" fill="none" strokeLinecap="round" />
              <path d="M 372 110 L 375 265" stroke="#f0d5c3" strokeWidth="10" fill="none" strokeLinecap="round" />
              <path d="M 60 225 Q 350 250 740 205" stroke="#ffffff" strokeWidth="12" fill="none" />
              <path d="M 190 340 Q 420 355 680 315" stroke="#ffffff" strokeWidth="11" fill="none" />
              <path d="M 340 295 Q 445 322 545 292" stroke="#df9d77" strokeWidth="6" fill="none" strokeLinecap="round" />
              {/* Subtle city blocks */}
              <rect x="240" y="160" width="60" height="36" rx="8" fill="#ede7dc" />
              <rect x="430" y="145" width="76" height="42" rx="8" fill="#ede7dc" />
              <rect x="455" y="220" width="84" height="40" rx="8" fill="#ede7dc" />
              <rect x="225" y="258" width="72" height="48" rx="8" fill="#ede7dc" />
              {/* Labels */}
              <text x="385" y="92" textAnchor="middle" fill="#727973" fontSize="13" fontWeight="800" letterSpacing="2">
                OLD TOWN NICOSIA
              </text>
              <text x="374" y="198" textAnchor="middle" fill="#8e4d2a" fontSize="11" fontWeight="700" letterSpacing="1.5">
                LEDRAS STREET
              </text>
              <text x="485" y="308" textAnchor="middle" fill="#727973" fontSize="11" fontWeight="700" letterSpacing="1.2">
                ELEFTHERIA SQ
              </text>
              <text x="580" y="420" textAnchor="middle" fill="#727973" fontSize="11" fontWeight="700" letterSpacing="1.2">
                MAKARIOU AVE
              </text>
              <text x="160" y="515" textAnchor="middle" fill="#426650" fontSize="11" fontWeight="700" letterSpacing="1.4">
                COASTAL CORRIDOR • LIMASSOL / LARNACA / PAPHOS
              </text>
              {/* Current user pulsing beacon */}
              <circle cx="315" cy="272" r="20" fill="#426650" opacity="0.18" />
              <circle cx="315" cy="272" r="8" fill="#426650" stroke="#ffffff" strokeWidth="3" />
            </svg>
          </div>

          {/* Static Sold-Out context pill */}
          <div className="absolute top-4 right-16 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm text-[11px] font-bold text-outline border border-outline-variant/40 whitespace-nowrap">
            Sold Out • 1 nearby
          </div>

          {/* Clickable Merchant Price Pins */}
          {visiblePins.map(({ merchant, primaryListing, totalStock }) => {
            const isSelected = activeMerchant?.id === merchant.id;
            const pinColor = isSelected
              ? 'bg-secondary text-white scale-110 ring-4 ring-secondary/25 z-20'
              : totalStock === 1
                ? 'bg-secondary-container text-on-secondary-fixed z-10'
                : 'bg-primary text-white z-10';

            return (
              <button
                key={merchant.id}
                type="button"
                onClick={() => setSelectedMerchantId(merchant.id)}
                aria-label={`${merchant.name}, ${primaryListing ? formatEur(primaryListing.salePrice) : 'Sold out'}, ${totalStock} bags left`}
                style={{ left: `${merchant.mapX}%`, top: `${merchant.mapY}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-extrabold shadow-md flex items-center gap-1.5 whitespace-nowrap transition-all ${pinColor}`}
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">
                  {primaryListing ? formatEur(primaryListing.salePrice) : '—'} • {totalStock}
                </span>
              </button>
            );
          })}

          {/* Zoom & Recenter Controls */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-20">
            <div className="px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-extrabold text-tertiary text-center shadow-sm whitespace-nowrap tabular-nums">
              {zoom > 1 ? '1.5 km' : '3 km'}
            </div>
            <div className="flex flex-col bg-white rounded-2xl shadow-md border border-outline-variant/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in map"
                className="w-10 h-10 flex items-center justify-center hover:bg-surface-container text-on-surface"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="h-px bg-surface-container" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out map"
                className="w-10 h-10 flex items-center justify-center hover:bg-surface-container text-on-surface"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setDistrict('All');
              }}
              aria-label="Recenter map to current location"
              className="w-10 h-10 rounded-full bg-white shadow-md border border-outline-variant/30 flex items-center justify-center text-secondary hover:bg-surface-container"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Selected Merchant Sheet / Card */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col justify-between gap-4">
          {activeMerchant && activeListing ? (
            <div className="surface-card-lifted rounded-3xl p-5 space-y-4">
              <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto lg:hidden" />

              <div className="flex gap-3.5 items-start">
                <div className="relative w-22 h-22 rounded-2xl overflow-hidden shrink-0">
                  <SafeImage
                    src={activeListing.photos.find((p) => p.isCover)?.url ?? activeMerchant.coverUrl}
                    alt={activeMerchant.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-secondary text-white text-[10px] font-extrabold tabular-nums whitespace-nowrap">
                    -{activeListing.discountPct}%
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-extrabold text-lg text-on-surface truncate">
                      {activeMerchant.name}
                    </h2>
                    {activeMerchant.kycStatus === 'verified' && (
                      <BadgeCheck className="w-4.5 h-4.5 text-primary shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-tertiary font-semibold truncate">
                    {activeMerchant.district} • {activeMerchant.distanceKm.toFixed(1)} km ({activeMerchant.walkMin} min)
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                      <span className="text-xl font-extrabold text-secondary tabular-nums">
                        {formatEur(activeListing.salePrice)}
                      </span>
                      <span className="text-xs text-outline line-through tabular-nums">
                        {formatEur(activeListing.retailPrice)}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-extrabold whitespace-nowrap tabular-nums">
                      {activeListing.stockQty} bags left
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-surface-container-low px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-tertiary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline">
                      {t(lang, 'pickupWindow')}
                    </p>
                    <p className="text-xs font-bold text-on-surface truncate">
                      {activeListing.pickupDateLabel} {activeListing.pickupWindow}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-tertiary-fixed/70 text-tertiary text-[11px] font-bold whitespace-nowrap shrink-0">
                  {activeListing.startsInLabel}
                </span>
              </div>

              {/* Fulfilment Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfilment('pickup')}
                  className={`min-h-[48px] px-3 rounded-2xl border text-left flex items-center justify-between gap-1.5 transition-all ${
                    fulfilment === 'pickup'
                      ? 'bg-primary-fixed/60 border-primary text-on-primary-container'
                      : 'bg-surface-container-low border-transparent text-on-surface-variant'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    Pickup
                  </span>
                  <span className="text-[11px] font-extrabold text-primary whitespace-nowrap">
                    FREE
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfilment('courier')}
                  className={`min-h-[48px] px-3 rounded-2xl border text-left flex items-center justify-between gap-1.5 transition-all ${
                    fulfilment === 'courier'
                      ? 'bg-primary-fixed/60 border-primary text-on-primary-container'
                      : 'bg-surface-container-low border-transparent text-on-surface-variant'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                    <Bike className="w-3.5 h-3.5 shrink-0" />
                    Eco-Bike
                  </span>
                  <span className="text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                    +{formatEur(ecoCourierFeeEur)}
                  </span>
                </button>
              </div>

              {/* Action Row */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectListing(activeListing)}
                  aria-label={`View full details for ${activeListing.title}`}
                  className="min-w-[46px] min-h-[46px] rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface"
                >
                  <Navigation className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeMerchant.id)}
                  aria-label={`Favorite ${activeMerchant.name}`}
                  className="min-w-[46px] min-h-[46px] rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favoriteMerchantIds.has(activeMerchant.id)
                        ? 'fill-secondary text-secondary'
                        : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onReserveNow(activeListing, fulfilment)}
                  className="flex-1 min-h-[48px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md whitespace-nowrap transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">Buy Now • {formatEur(displayPrice)}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="surface-card rounded-3xl p-6 text-center text-sm text-on-surface-variant">
              Select a price pin on the map to preview tonight&apos;s surplus bag.
            </div>
          )}

          {/* Other nearby list */}
          <div className="surface-card rounded-3xl p-4 space-y-2.5 flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase tracking-wider text-outline">
                Explore Other Districts
              </span>
              <span className="font-bold text-secondary tabular-nums whitespace-nowrap">
                {totalBagsAcross} Bags in Cyprus
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {DISTRICTS.map((d) => {
                const active = district === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setDistrict(d.key)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-white'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
