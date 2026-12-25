import { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Plus,
  Minus,
  Lock,
  RotateCcw,
  Pencil,
  Star,
  Trash2,
  X,
  ImagePlus,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import type { DiscountPolicy, Listing, ListingPhoto, Merchant } from '../../types';
import { GALLERY_PRESETS, PHOTOS } from '../../data/media';
import {
  calculateDiscountPct,
  checkDiscountPolicyCompliance,
  formatEur,
  isSafeImageUrl,
} from '../../utils/commerce';
import { SafeImage } from '../shared/SafeImage';

interface MerchantInventoryViewProps {
  merchant: Merchant;
  listings: Listing[];
  policies: DiscountPolicy[];
  initialModalKind: 'mystery_bag' | 'individual' | null;
  onClearInitialModal: () => void;
  onAdjustStock: (listing: Listing, delta: number) => Promise<void>;
  onToggleLock: (listing: Listing) => Promise<void>;
  onSaveListing: (
    editingId: number | null,
    payload: {
      merchantId: number;
      title: string;
      titleEl: string;
      description: string;
      kind: 'mystery_bag' | 'individual';
      category: 'Bakery' | 'Tavern' | 'Deli' | 'Cafe' | 'Flash';
      retailPrice: number;
      salePrice: number;
      stockQty: number;
      pickupWindow: string;
      shelfCode: string;
      foodWeightKg: number;
      likelyItems: string[];
      allergens: string[];
      dietaryTags: string[];
      photos: ListingPhoto[];
    },
  ) => Promise<void>;
}

export function MerchantInventoryView({
  merchant,
  listings,
  policies,
  initialModalKind,
  onClearInitialModal,
  onAdjustStock,
  onToggleLock,
  onSaveListing,
}: MerchantInventoryViewProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'mystery_bag' | 'individual' | 'locked'>('all');
  const [modalOpen, setModalOpen] = useState(Boolean(initialModalKind));
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [kind, setKind] = useState<'mystery_bag' | 'individual'>(initialModalKind ?? 'mystery_bag');
  const [title, setTitle] = useState('');
  const [titleEl, setTitleEl] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'Bakery' | 'Tavern' | 'Deli' | 'Cafe' | 'Flash'>('Bakery');
  const [retailPrice, setRetailPrice] = useState('15.00');
  const [salePrice, setSalePrice] = useState('4.50');
  const [stockQty, setStockQty] = useState('6');
  const [pickupWindow, setPickupWindow] = useState(`${merchant.pickupWindowStart} – ${merchant.pickupWindowEnd}`);
  const [shelfCode, setShelfCode] = useState('A-1');
  const [foodWeightKg, setFoodWeightKg] = useState('1.8');
  const [likelyItemsText, setLikelyItemsText] = useState('Sourdough Loaf, Warm Eliopita, Sesame Koulouri');
  const [allergensText, setAllergensText] = useState('Gluten, Sesame, Dairy');
  const [photos, setPhotos] = useState<ListingPhoto[]>([
    { id: 'init-1', url: PHOTOS.bakeryCounterBrownBags, alt: 'Artisan bakery counter bags', isCover: true },
  ]);
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openNewModal = (newKind: 'mystery_bag' | 'individual') => {
    setEditingId(null);
    setKind(newKind);
    setTitle('');
    setTitleEl('');
    setDescription(
      newKind === 'mystery_bag'
        ? 'Curated evening assortment of fresh-baked Cypriot artisan loaves and warm savory pastries.'
        : 'Fresh single-batch surplus item packed in recyclable brown kraft paper.',
    );
    setCategory('Bakery');
    setRetailPrice(newKind === 'mystery_bag' ? '15.00' : '6.00');
    setSalePrice(newKind === 'mystery_bag' ? '4.50' : '2.00');
    setStockQty('5');
    setPickupWindow(`${merchant.pickupWindowStart} – ${merchant.pickupWindowEnd}`);
    setShelfCode('A-2');
    setFoodWeightKg(newKind === 'mystery_bag' ? '2.0' : '0.8');
    setLikelyItemsText(newKind === 'mystery_bag' ? 'Sourdough Loaf, Eliopita, Tahinopita' : '1x Fresh Stone-Baked Loaf');
    setAllergensText('Gluten, Dairy, Sesame');
    setPhotos([
      {
        id: `ph-${Date.now()}`,
        url: newKind === 'mystery_bag' ? PHOTOS.bakeryCounterBrownBags : PHOTOS.oliveHalloumiLoaf,
        alt: 'Surplus cover photo',
        isCover: true,
      },
    ]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (listing: Listing) => {
    setEditingId(listing.id);
    setKind(listing.kind);
    setTitle(listing.title);
    setTitleEl(listing.titleEl);
    setDescription(listing.description);
    setCategory((listing.category as typeof category) || 'Bakery');
    setRetailPrice(listing.retailPrice.toFixed(2));
    setSalePrice(listing.salePrice.toFixed(2));
    setStockQty(String(listing.stockQty));
    setPickupWindow(listing.pickupWindow);
    setShelfCode(listing.shelfCode);
    setFoodWeightKg(String(listing.foodWeightKg));
    setLikelyItemsText(listing.likelyItems.join(', '));
    setAllergensText(listing.allergens.join(', '));
    setPhotos(
      listing.photos.length > 0
        ? listing.photos
        : [{ id: 'def', url: PHOTOS.zorbasSpread, alt: listing.title, isCover: true }],
    );
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    onClearInitialModal();
  };

  const merchantListings = listings.filter((l) => l.merchantId === merchant.id);
  const lockedCount = merchantListings.filter((l) => !l.isActive || l.stockQty === 0).length;

  const visible = merchantListings.filter((l) => {
    if (tab === 'mystery_bag' && l.kind !== 'mystery_bag') return false;
    if (tab === 'individual' && l.kind !== 'individual') return false;
    if (tab === 'locked' && l.isActive && l.stockQty > 0) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return l.title.toLowerCase().includes(q) || l.category.toLowerCase().includes(q);
    }
    return true;
  });

  const liveDiscount = calculateDiscountPct(Number(retailPrice), Number(salePrice));
  const matchingPolicy = policies.find((p) => p.categoryKey === category);
  const policyStatus = matchingPolicy
    ? checkDiscountPolicyCompliance(liveDiscount, matchingPolicy)
    : { compliant: true, message: 'OK' };

  const addPhotoPreset = (url: string, label: string) => {
    if (photos.length >= 10) {
      setFormError('Maximum 10 photos per product listing.');
      return;
    }
    setFormError(null);
    setPhotos((prev) => [
      ...prev,
      { id: `p-${Date.now()}-${prev.length}`, url, alt: label, isCover: prev.length === 0 },
    ]);
  };

  const addCustomPhoto = () => {
    if (photos.length >= 10) {
      setFormError('Maximum 10 photos per product listing.');
      return;
    }
    if (!isSafeImageUrl(customPhotoUrl)) {
      setFormError('Please paste a valid https:// image URL.');
      return;
    }
    setFormError(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        url: customPhotoUrl.trim(),
        alt: title || 'Custom bakery photo',
        isCover: prev.length === 0,
      },
    ]);
    setCustomPhotoUrl('');
  };

  const setCoverPhoto = (id: string) => {
    setPhotos((prev) => prev.map((p) => ({ ...p, isCover: p.id === id })));
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && !next.some((p) => p.isCover)) {
        next[0] = { ...next[0], isCover: true };
      }
      return next;
    });
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const retail = Number(retailPrice);
    const sale = Number(salePrice);
    const qtyNum = Math.max(0, Math.floor(Number(stockQty)));

    if (title.trim().length < 2) {
      setFormError('Please enter a product title.');
      return;
    }
    if (!Number.isFinite(retail) || !Number.isFinite(sale) || retail <= 0 || sale <= 0 || sale >= retail) {
      setFormError('Sale price must be greater than €0 and lower than retail value.');
      return;
    }
    if (photos.length === 0) {
      setFormError('Add at least 1 cover photo to publish.');
      return;
    }

    await onSaveListing(editingId, {
      merchantId: merchant.id,
      title: title.trim(),
      titleEl: titleEl.trim(),
      description: description.trim() || 'Fresh surplus item packed today.',
      kind,
      category,
      retailPrice: retail,
      salePrice: sale,
      stockQty: qtyNum,
      pickupWindow: pickupWindow.trim() || '19:30 – 21:00',
      shelfCode: shelfCode.trim() || 'A-1',
      foodWeightKg: Math.max(0.2, Number(foodWeightKg) || 1.5),
      likelyItems: likelyItemsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      allergens: allergensText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dietaryTags: ['Vegetarian'],
      photos,
    });
    closeModal();
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            {merchant.name} • {merchant.branch}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Product Inventory
          </h1>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => openNewModal('individual')}
            className="min-h-[44px] px-4 rounded-full bg-white border border-outline-variant/60 hover:bg-surface-container-low text-on-surface text-xs font-bold whitespace-nowrap"
          >
            + Product
          </button>
          <button
            type="button"
            onClick={() => openNewModal('mystery_bag')}
            className="min-h-[44px] px-4 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Mystery Bag
          </button>
        </div>
      </div>

      {/* Zero-Stock Shield Info Banner */}
      <div className="rounded-3xl p-4 bg-primary-fixed/45 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-on-primary-container">
              Automated Zero-Stock Shield Active
            </p>
            <p className="text-xs text-on-primary-container/85">
              Decrementing any bag to <strong>0</strong> automatically delists it from Cyprus buyers to avoid overselling. Restock above 0 to re-list immediately.
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-white text-primary text-xs font-extrabold whitespace-nowrap self-start sm:self-center tabular-nums">
          {lockedCount} auto-locked
        </span>
      </div>

      {/* Search & Filter Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bakery bags or products..."
            aria-label="Search inventory"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-full bg-white border border-outline-variant/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { key: 'all' as const, label: `All (${merchantListings.length})` },
            { key: 'mystery_bag' as const, label: 'Mystery Bags' },
            { key: 'individual' as const, label: 'Individual' },
            { key: 'locked' as const, label: `Auto-Locked (${lockedCount})` },
          ].map((tItem) => (
            <button
              key={tItem.key}
              type="button"
              onClick={() => setTab(tItem.key)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                tab === tItem.key
                  ? 'bg-primary text-white'
                  : 'bg-white border border-outline-variant/50 text-on-surface-variant'
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((item) => {
          const cover = item.photos.find((p) => p.isCover)?.url ?? item.photos[0]?.url;
          const isLocked = !item.isActive || item.stockQty === 0;

          return (
            <article
              key={item.id}
              className={`surface-card rounded-3xl p-4 space-y-3.5 transition-all ${
                isLocked ? 'border-error/30 bg-surface-container-low/70' : ''
              }`}
            >
              <div className="flex gap-3.5 items-start">
                <div className="relative w-22 h-22 rounded-2xl overflow-hidden shrink-0 bg-surface-container">
                  <SafeImage src={cover} alt={item.title} className="w-full h-full object-cover" />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold tabular-nums">
                    {item.photos.length}/10
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 ${
                        isLocked
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-primary-fixed text-on-primary-container'
                      }`}
                    >
                      {isLocked && <Lock className="w-3 h-3" />}
                      {isLocked ? 'Zero-Stock Locked • Auto-Delisted' : 'Live on Marketplace'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.title}`}
                      className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>

                  <h2 className="font-extrabold text-base text-on-surface truncate mt-1">
                    {item.title}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {item.kind === 'mystery_bag' ? 'Mystery Bag' : 'Individual'} • Shelf{' '}
                    <strong>{item.shelfCode}</strong> • {item.pickupWindow}
                  </p>

                  <div className="flex items-baseline gap-2 mt-1.5 whitespace-nowrap">
                    <span className="text-lg font-extrabold text-secondary tabular-nums">
                      {formatEur(item.salePrice)}
                    </span>
                    <span className="text-xs text-outline line-through tabular-nums">
                      {formatEur(item.retailPrice)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-extrabold tabular-nums">
                      -{item.discountPct}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Stock Stepper & Lock/Restock Controls */}
              <div className="pt-3 border-t border-surface-container flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-outline">Stock:</span>
                  <div className="inline-flex items-center rounded-full bg-white border border-outline-variant/60 p-0.5">
                    <button
                      type="button"
                      disabled={item.stockQty <= 0}
                      onClick={() => onAdjustStock(item, -1)}
                      aria-label={`Decrease stock for ${item.title}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container disabled:opacity-35"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span
                      data-testid={`stock-qty-${item.id}`}
                      className={`w-9 text-center text-sm font-extrabold tabular-nums ${
                        item.stockQty === 0 ? 'text-error' : 'text-on-surface'
                      }`}
                    >
                      {item.stockQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item, 1)}
                      aria-label={`Increase stock for ${item.title}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isLocked ? (
                  <button
                    type="button"
                    onClick={() => onAdjustStock(item, item.stockQty === 0 ? 4 : 0)}
                    className="min-h-[40px] px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restock (+4)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleLock(item)}
                    className="min-h-[40px] px-3.5 rounded-full bg-surface-container hover:bg-error-container hover:text-error text-on-surface-variant text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Zero-Lock
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Listing Modal with 10-Photo Gallery */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="listing-modal-title"
        >
          <form
            onSubmit={handleSave}
            className="bg-surface w-full sm:max-w-2xl max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-3xl surface-card-lifted overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface">
              <h2 id="listing-modal-title" className="text-lg font-extrabold text-on-surface">
                {editingId ? 'Edit Surplus Listing' : 'Create Surplus Listing'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close listing editor"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-surface-container flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Listing Type Toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface-container">
                <button
                  type="button"
                  onClick={() => setKind('mystery_bag')}
                  className={`min-h-[42px] rounded-full text-xs font-bold transition-all ${
                    kind === 'mystery_bag' ? 'bg-white text-secondary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  Mystery Bag
                </button>
                <button
                  type="button"
                  onClick={() => setKind('individual')}
                  className={`min-h-[42px] rounded-full text-xs font-bold transition-all ${
                    kind === 'individual' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  Individual Product
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-title" className="block text-xs font-bold text-on-surface mb-1">
                    Title (English)
                  </label>
                  <input
                    id="inv-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Evening Artisan Bread Bag"
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-title-el" className="block text-xs font-bold text-on-surface mb-1">
                    Title (Greek / Ελληνικά)
                  </label>
                  <input
                    id="inv-title-el"
                    type="text"
                    value={titleEl}
                    onChange={(e) => setTitleEl(e.target.value)}
                    placeholder="Βραδινή Τσάντα Φούρνου"
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="inv-cat" className="block text-xs font-bold text-on-surface mb-1">
                    Category
                  </label>
                  <select
                    id="inv-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as typeof category)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  >
                    <option value="Bakery">Bakery</option>
                    <option value="Tavern">Tavern</option>
                    <option value="Cafe">Cafe</option>
                    <option value="Deli">Deli</option>
                    <option value="Flash">Flash</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inv-retail" className="block text-xs font-bold text-on-surface mb-1">
                    Retail (€)
                  </label>
                  <input
                    id="inv-retail"
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="inv-sale" className="block text-xs font-bold text-on-surface mb-1">
                    Surplus (€)
                  </label>
                  <input
                    id="inv-sale"
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="inv-stock" className="block text-xs font-bold text-on-surface mb-1">
                    Stock Qty
                  </label>
                  <input
                    id="inv-stock"
                    type="number"
                    min="0"
                    max="200"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Live Discount & Governance Indicator */}
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2 ${
                  policyStatus.compliant
                    ? 'bg-primary-fixed/50 text-on-primary-container'
                    : 'bg-secondary-fixed text-on-secondary-fixed'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {!policyStatus.compliant && <AlertTriangle className="w-4 h-4 text-secondary shrink-0" />}
                  {policyStatus.compliant
                    ? `Live Discount: -${liveDiscount}% • Compliant with Cyprus policy`
                    : policyStatus.message}
                </span>
                <span className="tabular-nums whitespace-nowrap">
                  Your 75% net: {formatEur((Number(salePrice) || 0) * 0.75)}
                </span>
              </div>

              {/* Product Photo Gallery (Up to 10 Photos) */}
              <div className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-on-surface flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-primary" />
                    Product Photo Gallery
                  </p>
                  <span className="text-xs font-extrabold text-secondary tabular-nums">
                    {photos.length} / 10 photos
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className={`relative rounded-xl overflow-hidden border-2 bg-surface-container ${
                        photo.isCover ? 'border-secondary' : 'border-transparent'
                      }`}
                    >
                      <SafeImage src={photo.url} alt={photo.alt} className="w-full h-24 object-cover" />
                      {photo.isCover && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-secondary text-white text-[9px] font-extrabold">
                          COVER
                        </span>
                      )}
                      <div className="p-1 bg-white/95 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setCoverPhoto(photo.id)}
                          aria-label={`Set photo ${idx + 1} as cover`}
                          className={`p-1 rounded ${photo.isCover ? 'text-secondary' : 'text-outline hover:text-secondary'}`}
                        >
                          <Star className={`w-3.5 h-3.5 ${photo.isCover ? 'fill-secondary' : ''}`} />
                        </button>
                        <div className="flex items-center">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePhoto(idx, -1)}
                            aria-label="Move photo left"
                            className="p-1 text-outline hover:text-on-surface disabled:opacity-30"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === photos.length - 1}
                            onClick={() => movePhoto(idx, 1)}
                            aria-label="Move photo right"
                            className="p-1 text-outline hover:text-on-surface disabled:opacity-30"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePhoto(photo.id)}
                          aria-label={`Delete photo ${idx + 1}`}
                          className="p-1 text-outline hover:text-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Add Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-outline">Quick-add bakery studio photos:</p>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {GALLERY_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={photos.length >= 10}
                        onClick={() => addPhotoPreset(preset.url, preset.label)}
                        className="px-2.5 py-1.5 rounded-full bg-surface-container-low hover:bg-primary-fixed text-[11px] font-bold text-on-surface whitespace-nowrap shrink-0 disabled:opacity-40"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom URL input */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customPhotoUrl}
                    onChange={(e) => setCustomPhotoUrl(e.target.value)}
                    placeholder="Or paste https:// photo URL..."
                    aria-label="Custom photo URL"
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/50"
                  />
                  <button
                    type="button"
                    onClick={addCustomPhoto}
                    disabled={photos.length >= 10}
                    className="min-h-[40px] px-3.5 rounded-xl bg-primary text-white text-xs font-bold whitespace-nowrap disabled:opacity-40"
                  >
                    Add Photo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="inv-window" className="block text-xs font-bold text-on-surface mb-1">
                    Pickup Window
                  </label>
                  <input
                    id="inv-window"
                    type="text"
                    value={pickupWindow}
                    onChange={(e) => setPickupWindow(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-shelf" className="block text-xs font-bold text-on-surface mb-1">
                    Counter Shelf
                  </label>
                  <input
                    id="inv-shelf"
                    type="text"
                    value={shelfCode}
                    onChange={(e) => setShelfCode(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-weight" className="block text-xs font-bold text-on-surface mb-1">
                    Est. Weight (kg)
                  </label>
                  <input
                    id="inv-weight"
                    type="number"
                    step="0.1"
                    min="0.2"
                    value={foodWeightKg}
                    onChange={(e) => setFoodWeightKg(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inv-desc" className="block text-xs font-bold text-on-surface mb-1">
                  Description
                </label>
                <textarea
                  id="inv-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-white border border-outline-variant/60 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-likely" className="block text-xs font-bold text-on-surface mb-1">
                    Likely Items (comma-separated)
                  </label>
                  <input
                    id="inv-likely"
                    type="text"
                    value={likelyItemsText}
                    onChange={(e) => setLikelyItemsText(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="inv-allergens" className="block text-xs font-bold text-on-surface mb-1">
                    Allergens (comma-separated)
                  </label>
                  <input
                    id="inv-allergens"
                    type="text"
                    value={allergensText}
                    onChange={(e) => setAllergensText(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-white border border-outline-variant/60 text-sm"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-bold text-error">
                  {formError}
                </p>
              )}
            </div>

            <div className="p-4 bg-white border-t border-outline-variant/30 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[46px] px-5 rounded-full bg-surface-container text-on-surface font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[46px] px-6 rounded-full bg-secondary hover:bg-secondary-hover text-white font-bold text-sm shadow-md"
              >
                {editingId ? 'Save Changes' : 'Publish Surplus Listing'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
