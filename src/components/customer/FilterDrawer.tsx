import { X, RotateCcw, Check } from 'lucide-react';
import type { FilterState } from '../../types';
import { formatEur } from '../../utils/commerce';

interface FilterDrawerProps {
  open: boolean;
  filters: FilterState;
  resultCount: number;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  onClose: () => void;
}

const CITIES = ['All', 'Nicosia', 'Limassol', 'Larnaca', 'Paphos'];
const CATEGORIES = ['All', 'Bakery', 'Tavern', 'Cafe', 'Deli', 'Flash'];

export function FilterDrawer({
  open,
  filters,
  resultCount,
  onChange,
  onReset,
  onClose,
}: FilterDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-drawer-title"
    >
      <div className="bg-surface w-full max-w-md h-full flex flex-col surface-card-lifted">
        <div className="px-5 py-4 border-b border-outline-variant/30 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-tertiary">
              Cyprus Rescue Search
            </p>
            <h2 id="filter-drawer-title" className="text-lg font-extrabold text-on-surface">
              Filter Surplus Offers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-surface-container flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Sort By */}
          <div className="space-y-2">
            <label htmlFor="sort-select" className="block text-xs font-extrabold uppercase tracking-wider text-outline">
              Sort By
            </label>
            <select
              id="sort-select"
              value={filters.sortBy}
              onChange={(e) => onChange({ sortBy: e.target.value as FilterState['sortBy'] })}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-white border border-outline-variant/60 text-sm font-semibold"
            >
              <option value="recommended">Recommended near you</option>
              <option value="discount_desc">Highest discount % first</option>
              <option value="price_asc">Lowest price (€) first</option>
              <option value="distance_asc">Closest walking distance</option>
              <option value="rating_desc">Top rated kitchens</option>
            </select>
          </div>

          {/* City */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-outline">
              Cyprus District
            </p>
            <div className="flex flex-wrap gap-2">
              {CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => onChange({ city })}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    filters.city === city
                      ? 'bg-primary text-white'
                      : 'bg-white border border-outline-variant/60 text-on-surface-variant'
                  }`}
                >
                  {city === 'All' ? 'All Cyprus' : city}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-outline">
              Kitchen Category
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChange({ category: cat })}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    filters.category === cat
                      ? 'bg-tertiary text-white'
                      : 'bg-white border border-outline-variant/60 text-on-surface-variant'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Max Price Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="max-price-slider" className="font-extrabold uppercase tracking-wider text-outline">
                Max Bag Price
              </label>
              <span className="font-extrabold text-secondary tabular-nums">
                Up to {formatEur(filters.maxPrice)}
              </span>
            </div>
            <input
              id="max-price-slider"
              type="range"
              min={2}
              max={25}
              step={0.5}
              value={filters.maxPrice}
              onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
              className="w-full accent-secondary"
            />
            <div className="flex justify-between text-[11px] text-outline tabular-nums">
              <span>€2.00</span>
              <span>€10.00</span>
              <span>€25.00</span>
            </div>
          </div>

          {/* Min Discount Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="min-discount-slider" className="font-extrabold uppercase tracking-wider text-outline">
                Minimum Savings
              </label>
              <span className="font-extrabold text-primary tabular-nums">
                {filters.minDiscount === 0 ? 'Any discount' : `At least -${filters.minDiscount}%`}
              </span>
            </div>
            <input
              id="min-discount-slider"
              type="range"
              min={0}
              max={75}
              step={5}
              value={filters.minDiscount}
              onChange={(e) => onChange({ minDiscount: Number(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>

          {/* Quick toggles */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-outline">
              Dietary &amp; Bag Type
            </p>
            <div className="space-y-2">
              {[
                { key: 'mysteryOnly', label: 'Mystery Bags only (3x retail guarantee)' },
                { key: 'vegetarianOnly', label: 'Vegetarian friendly options' },
                { key: 'openNow', label: 'Available / collecting today only' },
                { key: 'underFive', label: 'Budget rescues under €5.00' },
              ].map((item) => {
                const checked = Boolean(filters[item.key as keyof FilterState]);
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-outline-variant/40 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-on-surface">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => onChange({ [item.key]: e.target.checked })}
                      className="w-5 h-5 accent-primary rounded"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-outline-variant/30 bg-white flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[48px] px-4 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-5 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shadow-md"
          >
            <Check className="w-4 h-4" />
            Show {resultCount} Results
          </button>
        </div>
      </div>
    </div>
  );
}
