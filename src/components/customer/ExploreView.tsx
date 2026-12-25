import {
  Search,
  SlidersHorizontal,
  Map as MapIcon,
  List,
  Clock,
  Star,
  Heart,
  Leaf,
  Zap,
  ShoppingBag,
  Sparkles,
  MapPin,
  ChevronRight,
  Plus,
} from 'lucide-react';
import type { FilterState, Listing, Merchant } from '../../types';
import { formatEur } from '../../utils/commerce';
import { CITY_LABELS, t, type Lang } from '../../utils/i18n';
import { SafeImage } from '../shared/SafeImage';

interface ExploreViewProps {
  lang: Lang;
  listings: Listing[];
  merchants: Merchant[];
  favoriteMerchantIds: Set<number>;
  filters: FilterState;
  onChangeFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onOpenFilterDrawer: () => void;
  onOpenMap: () => void;
  onSelectListing: (listing: Listing) => void;
  onQuickAdd: (listing: Listing) => void;
  onToggleFavorite: (merchantId: number) => void;
}

const CITIES = ['All', 'Nicosia', 'Limassol', 'Larnaca', 'Paphos'] as const;
const CATEGORIES = ['All', 'Bakery', 'Tavern', 'Cafe', 'Deli', 'Flash'] as const;

export function ExploreView({
  lang,
  listings,
  merchants,
  favoriteMerchantIds,
  filters,
  onChangeFilters,
  onResetFilters,
  onOpenFilterDrawer,
  onOpenMap,
  onSelectListing,
  onQuickAdd,
  onToggleFavorite,
}: ExploreViewProps) {
  const merchantMap = new Map(merchants.map((m) => [m.id, m]));
  const activeListings = listings.filter((l) => l.isActive && l.stockQty > 0);
  const featured = activeListings.filter((l) => l.isFeatured).slice(0, 4);

  const totalBagsAvailable = activeListings.reduce((sum, l) => sum + l.stockQty, 0);

  const activeFilterCount =
    (filters.openNow ? 1 : 0) +
    (filters.mysteryOnly ? 1 : 0) +
    (filters.underFive ? 1 : 0) +
    (filters.vegetarianOnly ? 1 : 0) +
    (filters.category !== 'All' ? 1 : 0) +
    (filters.minDiscount > 0 ? 1 : 0) +
    (filters.maxPrice < 25 ? 1 : 0);

  return (
    <div className="space-y-4 sm:space-y-6 pb-8">
      {/* Warm Mediterranean Hero + Search */}
      <section className="hero-glow rounded-3xl p-4 sm:p-7 border border-outline-variant/30 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-56 h-56 rounded-full bg-primary-fixed/40 blur-2xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3.5 sm:gap-5">
          <div className="space-y-1.5 sm:space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-primary-fixed/80 text-on-primary-container text-[11px] sm:text-xs font-bold sm:whitespace-nowrap">
              <Leaf className="w-3.5 h-3.5 shrink-0" />
              <span>{t(lang, 'impactHeadline')}</span>
            </div>
            <h1 className="text-[22px] sm:text-4xl font-extrabold text-on-surface tracking-tight leading-[1.12]">
              {lang === 'el'
                ? 'Φρέσκες σακούλες ημέρας από αγαπημένους φούρνους της Κύπρου'
                : 'Rescue fresh daily surplus from Cypriot bakeries & taverns'}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              {t(lang, 'impactSub')} •{' '}
              <span className="font-bold text-secondary tabular-nums whitespace-nowrap">
                {totalBagsAvailable} {lang === 'el' ? 'διαθέσιμες σήμερα' : 'bags available today'}
              </span>
            </p>
          </div>

          {/* Mini stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 lg:w-auto shrink-0">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-outline-variant/30">
              <p className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-outline whitespace-nowrap">
                Food Saved
              </p>
              <p className="text-[15px] sm:text-lg font-extrabold text-primary tabular-nums whitespace-nowrap">
                8,420 kg
              </p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-outline-variant/30">
              <p className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-outline whitespace-nowrap">
                Avg Savings
              </p>
              <p className="text-[15px] sm:text-lg font-extrabold text-secondary tabular-nums whitespace-nowrap">
                -70%
              </p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border border-outline-variant/30">
              <p className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-outline whitespace-nowrap">
                CO₂e Avoided
              </p>
              <p className="text-[15px] sm:text-lg font-extrabold text-tertiary tabular-nums whitespace-nowrap">
                19.8 t
              </p>
            </div>
          </div>
        </div>

        {/* Search + Map/List Toggle + Filter Drawer Trigger */}
        <div className="relative z-10 mt-3.5 sm:mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-outline absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => onChangeFilters({ query: e.target.value })}
              placeholder={t(lang, 'searchPlaceholder')}
              aria-label="Search surplus bags and bakeries"
              className="w-full min-h-[48px] pl-11 pr-4 rounded-full bg-white border border-outline-variant/60 text-sm text-on-surface placeholder:text-outline shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex p-1 rounded-full bg-white border border-outline-variant/60 shadow-sm">
              <button
                type="button"
                aria-pressed="true"
                className="min-h-[40px] px-3.5 rounded-full bg-primary text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <List className="w-3.5 h-3.5" />
                {t(lang, 'list')}
              </button>
              <button
                type="button"
                onClick={onOpenMap}
                className="min-h-[40px] px-3.5 rounded-full text-on-surface-variant hover:text-on-surface text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <MapIcon className="w-3.5 h-3.5" />
                {t(lang, 'map')}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenFilterDrawer}
              className="min-h-[48px] px-4 rounded-full bg-white border border-outline-variant/60 hover:bg-surface-container-low text-on-surface text-xs font-bold flex items-center gap-2 shadow-sm whitespace-nowrap transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4 text-primary" />
              <span>{t(lang, 'filters')}</span>
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-secondary text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* City Selector & Quick Filter Chips */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CITIES.map((city) => {
            const active = filters.city === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => onChangeFilters({ city })}
                className={`min-h-[40px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                  active
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-white border border-outline-variant/50 text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
                }`}
              >
                {CITY_LABELS[city]?.[lang] ?? city}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => onChangeFilters({ openNow: !filters.openNow })}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
              filters.openNow
                ? 'bg-primary-fixed text-on-primary-container border border-primary/30'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-primary" />
            {t(lang, 'openNow')}
          </button>

          <button
            type="button"
            onClick={() => onChangeFilters({ mysteryOnly: !filters.mysteryOnly })}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
              filters.mysteryOnly
                ? 'bg-secondary-fixed text-on-secondary-fixed border border-secondary/30'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-secondary" />
            {t(lang, 'mysteryBags')}
          </button>

          <button
            type="button"
            onClick={() => onChangeFilters({ underFive: !filters.underFive })}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              filters.underFive
                ? 'bg-secondary-fixed text-on-secondary-fixed border border-secondary/30'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            {t(lang, 'under5')}
          </button>

          <button
            type="button"
            onClick={() => onChangeFilters({ vegetarianOnly: !filters.vegetarianOnly })}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
              filters.vegetarianOnly
                ? 'bg-primary-fixed text-on-primary-container border border-primary/30'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Leaf className="w-3.5 h-3.5 text-primary" />
            {t(lang, 'vegetarian')}
          </button>

          <span className="h-5 w-px bg-outline-variant/60 mx-1 shrink-0" />

          {CATEGORIES.map((cat) => {
            const active = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChangeFilters({ category: cat })}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-tertiary text-white'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {cat === 'All' ? (lang === 'el' ? 'Όλα' : 'All types') : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Mystery Bags */}
      {featured.length > 0 && filters.query === '' && filters.city === 'All' && filters.category === 'All' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-secondary" />
              <h2 className="text-lg sm:text-xl font-extrabold text-on-surface tracking-tight">
                {t(lang, 'featuredBags')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenMap}
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1 whitespace-nowrap min-h-[36px]"
            >
              {t(lang, 'viewMap')}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((item) => {
              const merchant = merchantMap.get(item.merchantId);
              const cover = item.photos.find((p) => p.isCover)?.url ?? item.photos[0]?.url;
              const isFav = merchant ? favoriteMerchantIds.has(merchant.id) : false;

              return (
                <article
                  key={item.id}
                  className="surface-card rounded-3xl overflow-hidden flex flex-col group transition-transform hover:-translate-y-0.5"
                >
                  <div className="relative h-44 p-2 pb-0">
                    <button
                      type="button"
                      onClick={() => onSelectListing(item)}
                      className="block w-full h-full rounded-2xl overflow-hidden relative text-left"
                      aria-label={`View details for ${item.title} at ${merchant?.name ?? 'partner'}`}
                    >
                      <SafeImage
                        src={cover}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        eager
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-secondary-bright text-white text-[11px] font-extrabold tabular-nums whitespace-nowrap shadow-sm">
                        -{item.discountPct}%
                      </span>
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-on-surface text-[11px] font-bold flex items-center gap-1 tabular-nums">
                        <Star className="w-3 h-3 text-secondary-bright fill-secondary-bright" />
                        {item.rating.toFixed(1)}
                      </span>
                      <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                        {item.stockQty} {t(lang, 'bagsLeft')}
                      </span>
                    </button>
                    {merchant && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(merchant.id)}
                        aria-label={isFav ? `Remove ${merchant.name} from favorites` : `Save ${merchant.name} to favorites`}
                        className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                      >
                        <Heart
                          className={`w-4 h-4 ${isFav ? 'fill-secondary text-secondary' : 'text-on-surface-variant'}`}
                        />
                      </button>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-tertiary truncate">
                        {merchant?.name} • {merchant?.city}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectListing(item)}
                        className="text-left mt-0.5 font-extrabold text-base text-on-surface hover:text-secondary transition-colors line-clamp-1"
                      >
                        {lang === 'el' && item.titleEl ? item.titleEl : item.title}
                      </button>
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-fixed/55 text-tertiary text-[11px] font-bold whitespace-nowrap">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{item.pickupDateLabel} {item.pickupWindow}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-container">
                      <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                        <span className="text-lg font-extrabold text-secondary tabular-nums">
                          {formatEur(item.salePrice)}
                        </span>
                        <span className="text-xs text-outline line-through tabular-nums">
                          {formatEur(item.retailPrice)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        aria-label={`Add ${item.title} to cart`}
                        className="min-h-[40px] px-3.5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t(lang, 'buyNow')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Rescue Right Now Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-on-surface tracking-tight">
              {t(lang, 'rescueNow')}
            </h2>
            <p className="text-xs text-on-surface-variant">
              <span className="font-bold tabular-nums">{listings.length}</span>{' '}
              {lang === 'el' ? 'καταχωρήσεις ταιριάζουν' : 'surplus offers found'}
            </p>
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-bold text-secondary hover:underline whitespace-nowrap min-h-[36px]"
            >
              {t(lang, 'clearFilters')}
            </button>
          )}
        </div>

        {listings.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-primary-fixed/60 text-primary mx-auto flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <p className="text-base font-bold text-on-surface">{t(lang, 'noResults')}</p>
            <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
              Try expanding to All Cyprus or resetting your price &amp; dietary filters to discover fresh evening bags.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] px-5 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
            >
              {t(lang, 'clearFilters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map((item) => {
              const merchant = merchantMap.get(item.merchantId);
              const cover = item.photos.find((p) => p.isCover)?.url ?? item.photos[0]?.url;
              const isSoldOut = !item.isActive || item.stockQty <= 0;
              const isFav = merchant ? favoriteMerchantIds.has(merchant.id) : false;

              return (
                <article
                  key={item.id}
                  className={`surface-card rounded-3xl p-3.5 flex gap-3.5 items-stretch transition-all ${
                    isSoldOut ? 'opacity-65' : 'hover:shadow-md'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectListing(item)}
                    className="relative w-28 sm:w-32 shrink-0 rounded-2xl overflow-hidden bg-surface-container"
                    aria-label={`Open ${item.title}`}
                  >
                    <SafeImage src={cover} alt={item.title} className="w-full h-full object-cover" />
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                        isSoldOut
                          ? 'bg-on-surface/80 text-white'
                          : 'bg-secondary-bright text-white'
                      }`}
                    >
                      {isSoldOut ? t(lang, 'soldOut') : `-${item.discountPct}%`}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-bold text-primary truncate">
                          {merchant?.name}
                        </p>
                        {merchant && (
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(merchant.id)}
                            aria-label={`Toggle favorite ${merchant.name}`}
                            className="p-1 -m-1 text-outline hover:text-secondary shrink-0"
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'fill-secondary text-secondary' : ''}`} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectListing(item)}
                        className="text-left font-extrabold text-sm sm:text-base text-on-surface hover:text-secondary line-clamp-1"
                      >
                        {lang === 'el' && item.titleEl ? item.titleEl : item.title}
                      </button>
                      <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-tertiary shrink-0" />
                        <span>
                          {merchant?.district}, {merchant?.city} • {merchant?.distanceKm.toFixed(1)} km
                        </span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low text-[11px] font-semibold text-tertiary whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          {item.pickupWindow}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-on-surface tabular-nums">
                          <Star className="w-3 h-3 text-secondary-bright fill-secondary-bright" />
                          {item.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-surface-container">
                      <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                        <span className="text-base font-extrabold text-secondary tabular-nums">
                          {formatEur(item.salePrice)}
                        </span>
                        <span className="text-xs text-outline line-through tabular-nums">
                          {formatEur(item.retailPrice)}
                        </span>
                      </div>

                      {isSoldOut ? (
                        <span className="px-3 py-1.5 rounded-full bg-surface-container text-outline text-[11px] font-bold whitespace-nowrap">
                          {t(lang, 'soldOut')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onQuickAdd(item)}
                          className="min-h-[38px] px-3.5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold whitespace-nowrap transition-colors"
                        >
                          {item.stockQty === 1 ? 'Last 1!' : `${item.stockQty} ${t(lang, 'bagsLeft')}`} • +
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Map Teaser Banner */}
      <section className="surface-card rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-fixed/40 via-white to-secondary-fixed/35">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0">
            <MapIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-on-surface">
              Explore Old Town Nicosia, Limassol Marina &amp; Finikoudes Map
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Spot live surplus price pins within walking distance and reserve in one tap.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMap}
          className="min-h-[44px] px-5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold whitespace-nowrap flex items-center gap-2 shrink-0 transition-colors"
        >
          <MapPin className="w-4 h-4" />
          {t(lang, 'viewMap')}
        </button>
      </section>
    </div>
  );
}
