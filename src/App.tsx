import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  Map as MapIcon,
  Package,
  Percent,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  Users,
  Wallet,
  LogIn,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { apiRequest } from './lib/api';
import { BRAND_LOGO_URL, PHOTOS } from './data/media';
import type {
  BootstrapPayload,
  CartItem,
  CommunityPost,
  DiscountPolicy,
  FavoriteRecord,
  FilterState,
  Listing,
  ListingPhoto,
  Merchant,
  NotificationItem,
  OrderRecord,
  PayoutBatch,
  PlatformSettings,
  PortalRole,
  ReviewRecord,
} from './types';
import {
  applyStockDelta,
  buildCsvContent,
  calculateCheckoutTotals,
  calculateDiscountPct,
  formatOrderCode,
  generatePin4,
  normalizePhotoGallery,
  round2,
} from './utils/commerce';
import { t, type Lang } from './utils/i18n';
import { SafeImage } from './components/shared/SafeImage';
import { ToastBanner, type ToastMessage } from './components/shared/Toast';
import { AuthModal } from './components/shared/AuthModal';
import { ExploreView } from './components/customer/ExploreView';
import { MapDiscoveryView } from './components/customer/MapDiscoveryView';
import { FilterDrawer } from './components/customer/FilterDrawer';
import { BagDetailModal } from './components/customer/BagDetailModal';
import { CartCheckoutView } from './components/customer/CartCheckoutView';
import { OrdersHistoryView } from './components/customer/OrdersHistoryView';
import { RateRescueModal } from './components/customer/RateRescueModal';
import { CommunityFeedView } from './components/customer/CommunityFeedView';
import { ProfileImpactView } from './components/customer/ProfileImpactView';
import { AlertsView } from './components/customer/AlertsView';
import { MerchantDashboardView } from './components/merchant/MerchantDashboardView';
import { MerchantInventoryView } from './components/merchant/MerchantInventoryView';
import { MerchantOrdersView } from './components/merchant/MerchantOrdersView';
import {
  MerchantReportsView,
  MerchantSettingsView,
} from './components/merchant/MerchantReportsSettingsView';
import { AdminOverviewView } from './components/admin/AdminOverviewView';
import { AdminMerchantsView } from './components/admin/AdminMerchantsView';
import { AdminBagsView } from './components/admin/AdminBagsView';
import { AdminDiscountsView } from './components/admin/AdminDiscountsView';
import { AdminPayoutsView } from './components/admin/AdminPayoutsView';
import { AdminCustomersView } from './components/admin/AdminCustomersView';

type CustomerTab = 'explore' | 'map' | 'orders' | 'community' | 'cart' | 'alerts' | 'profile';
type MerchantTab = 'dashboard' | 'products' | 'orders' | 'reports' | 'settings';
type AdminTab = 'overview' | 'merchants' | 'bags' | 'discounts' | 'finance' | 'customers';

const DEFAULT_FILTERS: FilterState = {
  city: 'All',
  category: 'All',
  query: '',
  openNow: false,
  mysteryOnly: false,
  underFive: false,
  vegetarianOnly: false,
  maxPrice: 25,
  minDiscount: 0,
  fulfilment: 'all',
  sortBy: 'recommended',
};

const DEFAULT_SETTINGS: PlatformSettings = {
  id: 1,
  key: 'global',
  baseCommissionPct: 25,
  strictUrbanFloor: true,
  zeroStockAutoDelist: true,
  sepaB2bReconcile: true,
  ecoCourierFeeEur: 2.2,
};

export default function App() {
  const { profile, idToken, isAuthenticated, logOut, updateLocalProfile } = useAuth();

  const [role, setRole] = useState<PortalRole>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('explore');
  const [merchantTab, setMerchantTab] = useState<MerchantTab>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [lang, setLang] = useState<Lang>('en');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [discountPolicies, setDiscountPolicies] = useState<DiscountPolicy[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [payoutBatches, setPayoutBatches] = useState<PayoutBatch[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [customers, setCustomers] = useState<BootstrapPayload['customers']>([]);
  const [governanceVersion, setGovernanceVersion] = useState(0);

  const [cart, setCart] = useState<CartItem[]>([]);
  const cartInitializedRef = useRef(false);
  const [fulfilmentType, setFulfilmentType] = useState<'pickup' | 'courier'>('pickup');
  const [cartSubView, setCartSubView] = useState<'cart' | 'pass'>('cart');
  const [activePassOrderId, setActivePassOrderId] = useState<number | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<number | null>(null);
  const [ratingOrder, setRatingOrder] = useState<OrderRecord | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [merchantModalKind, setMerchantModalKind] = useState<'mystery_bag' | 'individual' | null>(
    null,
  );
  const [adminMerchantFilter, setAdminMerchantFilter] = useState<
    'all' | 'verified' | 'pending' | 'high_volume'
  >('all');
  const [adminMerchantFilterKey, setAdminMerchantFilterKey] = useState(0);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3800);
  }, []);

  const applyBootstrap = useCallback((data: BootstrapPayload) => {
    setMerchants(data.merchants ?? []);
    setListings(data.listings ?? []);
    setOrders(data.orders ?? []);
    setReviews(data.reviews ?? []);
    setCommunityPosts(data.communityPosts ?? []);
    setFavorites(data.favorites ?? []);
    setDiscountPolicies(data.discountPolicies ?? []);
    if (data.platformSettings) setPlatformSettings(data.platformSettings);
    setPayoutBatches(data.payoutBatches ?? []);
    setNotifications(data.notifications ?? []);
    setCustomers(data.customers ?? []);
    setGovernanceVersion((v) => v + 1);

    if (!cartInitializedRef.current && data.listings && data.listings.length > 0) {
      const dailyBake = data.listings.find(
        (l) => l.title.toLowerCase().includes('daily bake') && l.isActive && l.stockQty > 0,
      );
      const medLunch = data.listings.find(
        (l) => l.title.toLowerCase().includes('mediterranean lunch') && l.isActive && l.stockQty > 0,
      );
      const seededCart: CartItem[] = [];
      if (dailyBake) seededCart.push({ listingId: dailyBake.id, qty: 1 });
      if (medLunch) seededCart.push({ listingId: medLunch.id, qty: 1 });
      if (seededCart.length === 0) {
        const firstAvailable = data.listings.find((l) => l.isActive && l.stockQty > 0);
        if (firstAvailable) seededCart.push({ listingId: firstAvailable.id, qty: 1 });
      }
      setCart(seededCart);
      cartInitializedRef.current = true;
    }

    if (data.orders && data.orders.length > 0) {
      setActivePassOrderId((prev) => {
        if (prev !== null && data.orders.some((o) => o.id === prev)) return prev;
        const active = data.orders.find((o) => o.status !== 'collected' && o.status !== 'cancelled');
        return active?.id ?? data.orders[0].id;
      });
    }
  }, []);

  const fetchBootstrap = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }
      const res = await apiRequest<BootstrapPayload>('/api/bootstrap', {
        token: idToken,
      });
      if (res.ok && res.data) {
        applyBootstrap(res.data);
        setLoadError(null);
      } else if (!silent) {
        setLoadError('Unable to load marketplace offers right now. Please retry.');
      }
      if (!silent) setLoading(false);
    },
    [applyBootstrap, idToken],
  );

  useEffect(() => {
    void fetchBootstrap(false);
  }, [fetchBootstrap]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (authModalOpen) setAuthModalOpen(false);
      else if (ratingOrder) setRatingOrder(null);
      else if (selectedListingId !== null) setSelectedListingId(null);
      else if (filterDrawerOpen) setFilterDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, filterDrawerOpen, ratingOrder, selectedListingId]);

  const merchantMap = useMemo(() => new Map(merchants.map((m) => [m.id, m])), [merchants]);

  const activeMerchant = useMemo(() => {
    const zorbas = merchants.find((m) => m.id === (profile.merchantId ?? 1));
    return zorbas ?? merchants[0] ?? null;
  }, [merchants, profile.merchantId]);

  const favoriteMerchantIds = useMemo(
    () => new Set(favorites.map((f) => f.merchantId)),
    [favorites],
  );

  const selectedListing = useMemo(
    () => (selectedListingId !== null ? listings.find((l) => l.id === selectedListingId) ?? null : null),
    [listings, selectedListingId],
  );

  const activePassOrder = useMemo(
    () => (activePassOrderId !== null ? orders.find((o) => o.id === activePassOrderId) ?? null : null),
    [orders, activePassOrderId],
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  const unreadAlertsCount = useMemo(
    () => notifications.filter((n) => n.roleScope === role && !n.isRead).length,
    [notifications, role],
  );

  const pendingMerchantOrdersCount = useMemo(() => {
    if (!activeMerchant) return 0;
    return orders.filter(
      (o) =>
        o.merchantId === activeMerchant.id &&
        o.status !== 'collected' &&
        o.status !== 'cancelled',
    ).length;
  }, [activeMerchant, orders]);

  const pendingKycCount = useMemo(
    () => merchants.filter((m) => m.kycStatus === 'pending').length,
    [merchants],
  );

  const filteredListingCount = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return listings.filter((item) => {
      const m = merchantMap.get(item.merchantId);
      if (filters.city !== 'All' && m?.city !== filters.city) return false;
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (filters.openNow && (!m?.isOperational || !item.isActive || item.stockQty === 0)) return false;
      if (filters.mysteryOnly && item.kind !== 'mystery_bag') return false;
      if (filters.underFive && item.salePrice > 5) return false;
      if (filters.vegetarianOnly && !item.dietaryTags.some((d) => d.toLowerCase().includes('veg'))) {
        return false;
      }
      if (item.salePrice > filters.maxPrice) return false;
      if (item.discountPct < filters.minDiscount) return false;
      if (q) {
        const hay = `${item.title} ${item.titleEl} ${item.category} ${m?.name ?? ''} ${m?.city ?? ''} ${m?.district ?? ''} ${item.likelyItems.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).length;
  }, [filters, listings, merchantMap]);

  // ── Customer Handlers ──────────────────────────────────────────────────────
  const handleToggleFavorite = useCallback(
    (merchantId: number) => {
      setFavorites((prev) => {
        const exists = prev.find((f) => f.merchantId === merchantId);
        if (exists) {
          notify('Removed bakery from favorites.', 'info');
          return prev.filter((f) => f.merchantId !== merchantId);
        }
        const m = merchantMap.get(merchantId);
        notify(`Saved ${m?.name ?? 'partner'} to favorites with pickup alerts.`);
        return [
          ...prev,
          { id: Date.now(), userUid: profile.uid, merchantId, alertsEnabled: true },
        ];
      });
    },
    [merchantMap, notify, profile.uid],
  );

  const handleToggleFavoriteAlert = useCallback(
    (merchantId: number) => {
      setFavorites((prev) => {
        const exists = prev.find((f) => f.merchantId === merchantId);
        if (!exists) return prev;
        const nextVal = !exists.alertsEnabled;
        notify(nextVal ? 'Flash surplus alerts enabled.' : 'Flash surplus alerts muted.', 'info');
        return prev.map((f) => (f.merchantId === merchantId ? { ...f, alertsEnabled: nextVal } : f));
      });
    },
    [notify],
  );

  const handleAddToCart = useCallback(
    (listing: Listing, qty: number, fulfilment: 'pickup' | 'courier', goToCart: boolean) => {
      if (!listing.isActive || listing.stockQty <= 0) {
        notify('This surplus bag is currently sold out.', 'warning');
        return;
      }
      setFulfilmentType(fulfilment);
      setCart((prev) => {
        const existing = prev.find((c) => c.listingId === listing.id);
        const nextQty = Math.min(listing.stockQty, (existing?.qty ?? 0) + qty);
        if (existing) {
          return prev.map((c) => (c.listingId === listing.id ? { ...c, qty: nextQty } : c));
        }
        return [...prev, { listingId: listing.id, qty: nextQty }];
      });
      if (goToCart) {
        setSelectedListingId(null);
        setCartSubView('cart');
        setCustomerTab('cart');
      }
      notify(`Added ${qty}× ${listing.title} to your rescue cart.`);
    },
    [notify],
  );

  const handleUpdateCartQty = useCallback(
    (listingId: number, delta: number) => {
      const listing = listings.find((l) => l.id === listingId);
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.listingId !== listingId) return item;
            const max = listing ? Math.max(1, listing.stockQty) : 20;
            return { ...item, qty: Math.min(max, item.qty + delta) };
          })
          .filter((item) => item.qty > 0),
      );
    },
    [listings],
  );

  const handleRemoveCartItem = useCallback((listingId: number) => {
    setCart((prev) => prev.filter((item) => item.listingId !== listingId));
  }, []);

  const handleCompleteOrder = useCallback(
    async (paymentMethod: OrderRecord['paymentMethod']): Promise<OrderRecord | null> => {
      if (cart.length === 0) return null;

      if (isAuthenticated && idToken) {
        const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
          method: 'POST',
          token: idToken,
          body: {
            items: cart,
            fulfilmentType,
            paymentMethod,
            customerCity: profile.city || 'Nicosia',
          },
        });
        if (!res.ok || !res.data?.order) {
          notify(res.error || 'Could not complete reservation.', 'warning');
          return null;
        }
        const created = res.data.order;
        setCart([]);
        setActivePassOrderId(created.id);
        setCartSubView('pass');
        await fetchBootstrap(true);
        notify(`Order ${created.orderCode} confirmed! Show PIN ${created.pinCode} at pickup.`);
        return created;
      }

      // Preview-mode deterministic order creation (no unauthenticated 401 console spam)
      const resolvedLines = cart
        .map((c) => {
          const listing = listings.find((l) => l.id === c.listingId);
          return listing ? { listing, qty: Math.min(c.qty, Math.max(1, listing.stockQty)) } : null;
        })
        .filter((x): x is { listing: Listing; qty: number } => x !== null);

      if (resolvedLines.length === 0) return null;

      const primaryListing = resolvedLines[0].listing;
      const primaryMerchant = merchantMap.get(primaryListing.merchantId);
      const totals = calculateCheckoutTotals(
        resolvedLines.map((r) => ({
          listingId: r.listing.id,
          qty: r.qty,
          salePrice: r.listing.salePrice,
          retailPrice: r.listing.retailPrice,
          foodWeightKg: r.listing.foodWeightKg,
          co2OffsetKg: r.listing.co2OffsetKg,
        })),
        {
          fulfilmentType,
          ecoCourierFeeEur: platformSettings.ecoCourierFeeEur,
          commissionRatePct: platformSettings.baseCommissionPct,
        },
      );

      const pin = generatePin4();
      const city = primaryMerchant?.city ?? profile.city ?? 'Nicosia';
      const orderCode = formatOrderCode(pin, city);
      const newOrder: OrderRecord = {
        id: Date.now(),
        orderCode,
        pinCode: pin,
        userUid: profile.uid,
        customerName: profile.fullName,
        customerCity: city,
        merchantId: primaryListing.merchantId,
        merchantName: primaryMerchant?.name ?? 'Zorbas Bakeries',
        merchantBranch: primaryMerchant?.branch ?? 'Ledras Branch',
        fulfilmentType,
        paymentMethod,
        status: 'confirmed',
        subtotalEur: totals.subtotalEur,
        retailTotalEur: totals.retailTotalEur,
        deliveryFeeEur: totals.deliveryFeeEur,
        totalEur: totals.totalEur,
        savingsEur: totals.savingsEur,
        commissionRatePct: totals.commissionRatePct,
        commissionEur: totals.commissionEur,
        merchantPayoutEur: totals.merchantPayoutEur,
        vatLowEur: totals.vatLowEur,
        vatStdEur: totals.vatStdEur,
        foodKg: totals.foodKg,
        co2Kg: totals.co2Kg,
        pickupWindow: primaryListing.pickupWindow,
        shelfLabel: `Shelf ${primaryListing.shelfCode || 'A-1'}`,
        itemsSummary: resolvedLines.map((r) => ({
          listingId: r.listing.id,
          title: r.listing.title,
          merchantName: merchantMap.get(r.listing.merchantId)?.name ?? 'Partner Bakery',
          qty: r.qty,
          unitPriceEur: r.listing.salePrice,
          retailPriceEur: r.listing.retailPrice,
          photoUrl:
            r.listing.photos.find((p) => p.isCover)?.url ??
            r.listing.photos[0]?.url ??
            PHOTOS.zorbasSpread,
          foodWeightKg: r.listing.foodWeightKg,
        })),
        auditMeta: {
          stripeIntentId:
            paymentMethod === 'apple_pay'
              ? `ap_cy_${pin}92`
              : paymentMethod === 'card'
                ? `pi_cy_${pin}41`
                : `cash_cy_${pin}`,
          settlementChannel:
            paymentMethod === 'cash_pickup' || paymentMethod === 'cash_delivery'
              ? 'Bi-weekly cash commission invoice'
              : 'Auto-split 25% / 75% SEPA',
          cyprusVatRef: primaryMerchant?.vatNumber ?? 'CY10293848L',
          reconciled: paymentMethod === 'apple_pay' || paymentMethod === 'card',
          courierNote:
            fulfilmentType === 'courier' ? 'Eco-bike dispatch • Old Town Nicosia' : undefined,
        },
        rated: false,
        timeAgoLabel: 'Just now',
      };

      setOrders((prev) => [newOrder, ...prev]);
      setListings((prev) =>
        prev.map((l) => {
          const bought = resolvedLines.find((r) => r.listing.id === l.id);
          if (!bought) return l;
          const next = applyStockDelta(
            l.stockQty,
            -bought.qty,
            l.isActive,
            platformSettings.zeroStockAutoDelist,
          );
          return { ...l, stockQty: next.stockQty, isActive: next.isActive };
        }),
      );
      updateLocalProfile({
        foodSavedKg: round2(profile.foodSavedKg + totals.foodKg),
        co2SavedKg: round2(profile.co2SavedKg + totals.co2Kg),
        moneySavedEur: round2(profile.moneySavedEur + totals.savingsEur),
        rescuerPoints: profile.rescuerPoints + 15,
      });
      setNotifications((prev) => [
        {
          id: Date.now() + 1,
          userUid: profile.uid,
          roleScope: 'customer',
          title: `Pickup Pass Ready • ${orderCode}`,
          body: `${newOrder.merchantName} received your rescue. Show PIN ${pin} during ${newOrder.pickupWindow}.`,
          kind: 'pickup',
          isRead: false,
          timeLabel: 'Just now',
        },
        ...prev,
      ]);
      setCart([]);
      setActivePassOrderId(newOrder.id);
      setCartSubView('pass');
      notify(`Order ${orderCode} confirmed (sign in with Google to save permanently).`);
      return newOrder;
    },
    [
      cart,
      fetchBootstrap,
      fulfilmentType,
      idToken,
      isAuthenticated,
      listings,
      merchantMap,
      notify,
      platformSettings.baseCommissionPct,
      platformSettings.ecoCourierFeeEur,
      platformSettings.zeroStockAutoDelist,
      profile.city,
      profile.co2SavedKg,
      profile.foodSavedKg,
      profile.fullName,
      profile.moneySavedEur,
      profile.rescuerPoints,
      profile.uid,
      updateLocalProfile,
    ],
  );

  const handleSubmitReview = useCallback(
    async (payload: {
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
    }) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest('/api/reviews', {
          method: 'POST',
          token: idToken,
          body: payload,
        });
        if (!res.ok) {
          notify(res.error || 'Could not submit review.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify('Thank you! +25 Rescuer Points earned.');
        setRatingOrder(null);
        return;
      }

      const merchant = merchantMap.get(payload.merchantId);
      const newReview: ReviewRecord = {
        id: Date.now(),
        orderId: payload.orderId,
        orderCode: payload.orderCode,
        merchantId: payload.merchantId,
        listingId: payload.listingId,
        userUid: profile.uid,
        authorName: profile.fullName,
        rating: payload.rating,
        freshnessTag: payload.freshnessTag,
        valueTag: payload.valueTag,
        hospitalityTag: payload.hospitalityTag,
        varietyTag: payload.varietyTag,
        note: payload.note,
        photoUrl: payload.photoUrl,
        sharedToFeed: payload.sharedToFeed,
      };
      setReviews((prev) => [newReview, ...prev]);
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.orderId ? { ...o, rated: true } : o)),
      );
      if (payload.sharedToFeed) {
        const newPost: CommunityPost = {
          id: Date.now() + 2,
          userUid: profile.uid,
          authorName: profile.fullName,
          authorAvatar: profile.avatarUrl,
          authorBadge: `${profile.tierLabel} • ${payload.rating}★ Rescue`,
          city: merchant?.city ?? profile.city ?? 'Nicosia',
          merchantId: payload.merchantId,
          merchantName: merchant?.name ?? 'Partner Bakery',
          title: `${payload.rating}★ Haul from ${merchant?.name ?? 'Partner Bakery'}`,
          caption: payload.note || `${payload.freshnessTag} • ${payload.valueTag}`,
          photoUrl: payload.photoUrl || PHOTOS.sourdoughKoulouri,
          paidEur: payload.paidEur,
          retailValueEur: payload.retailValueEur,
          foodKg: payload.foodKg,
          co2Kg: round2(payload.foodKg * 2),
          itemizedReveal: [
            { name: payload.freshnessTag, qty: '1x', estValueEur: round2(payload.retailValueEur * 0.5), tag: 'Fresh' },
            { name: payload.varietyTag, qty: '1x', estValueEur: round2(payload.retailValueEur * 0.5), tag: 'Verified' },
          ],
          likesCount: 1,
          reactions: { '🥖': 1, '🔥': 0, '💚': 1 },
          likedBy: [profile.uid],
          bookmarkedBy: [],
          verifiedReply: null,
          timeAgoLabel: 'Just now',
          comments: [],
        };
        setCommunityPosts((prev) => [newPost, ...prev]);
      }
      updateLocalProfile({ rescuerPoints: profile.rescuerPoints + 25 });
      setRatingOrder(null);
      notify('Review posted! +25 Rescuer Points earned (sign in to save permanently).');
    },
    [
      fetchBootstrap,
      idToken,
      isAuthenticated,
      merchantMap,
      notify,
      profile.avatarUrl,
      profile.city,
      profile.fullName,
      profile.rescuerPoints,
      profile.tierLabel,
      profile.uid,
      updateLocalProfile,
    ],
  );

  const handleTogglePostLike = useCallback(
    async (postId: number, emoji?: string) => {
      setCommunityPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          if (emoji) {
            const reactions = { ...post.reactions, [emoji]: (post.reactions[emoji] ?? 0) + 1 };
            return { ...post, reactions, likesCount: post.likesCount + 1 };
          }
          const already = post.likedBy.includes(profile.uid);
          return {
            ...post,
            likedBy: already
              ? post.likedBy.filter((u) => u !== profile.uid)
              : [...post.likedBy, profile.uid],
            likesCount: Math.max(0, post.likesCount + (already ? -1 : 1)),
          };
        }),
      );
      if (isAuthenticated && idToken) {
        await apiRequest(`/api/community/posts/${postId}/like`, {
          method: 'POST',
          token: idToken,
          body: { emoji },
        });
      }
    },
    [idToken, isAuthenticated, profile.uid],
  );

  const handleTogglePostBookmark = useCallback(
    (postId: number) => {
      setCommunityPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const saved = post.bookmarkedBy.includes(profile.uid);
          return {
            ...post,
            bookmarkedBy: saved
              ? post.bookmarkedBy.filter((u) => u !== profile.uid)
              : [...post.bookmarkedBy, profile.uid],
          };
        }),
      );
    },
    [profile.uid],
  );

  const handleAddComment = useCallback(
    async (postId: number, body: string) => {
      const clean = body.trim();
      if (!clean) return;
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/community/posts/${postId}/comments`, {
          method: 'POST',
          token: idToken,
          body: { body: clean },
        });
        if (res.ok) {
          await fetchBootstrap(true);
          notify('Comment added to Cyprus haul.');
          return;
        }
        notify(res.error || 'Could not post comment.', 'warning');
        return;
      }
      setCommunityPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [
                  ...post.comments,
                  {
                    id: Date.now(),
                    postId,
                    userUid: profile.uid,
                    authorName: profile.fullName,
                    authorAvatar: profile.avatarUrl,
                    isMerchant: false,
                    body: clean,
                    timeAgoLabel: 'Just now',
                  },
                ],
              }
            : post,
        ),
      );
      notify('Comment posted (sign in to save permanently).');
    },
    [fetchBootstrap, idToken, isAuthenticated, notify, profile.avatarUrl, profile.fullName, profile.uid],
  );

  const handleCreatePost = useCallback(
    async (payload: {
      merchantId: number;
      city: string;
      title: string;
      caption: string;
      photoUrl: string;
      paidEur: number;
      retailValueEur: number;
      foodKg: number;
      itemizedReveal: Array<{ name: string; qty: string; estValueEur: number; tag: string }>;
    }) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest('/api/community/posts', {
          method: 'POST',
          token: idToken,
          body: payload,
        });
        if (res.ok) {
          await fetchBootstrap(true);
          notify('Your rescue haul is now live in the Cyprus feed!');
          return;
        }
        notify(res.error || 'Could not publish haul.', 'warning');
        return;
      }
      const merchant = merchantMap.get(payload.merchantId);
      const newPost: CommunityPost = {
        id: Date.now(),
        userUid: profile.uid,
        authorName: profile.fullName,
        authorAvatar: profile.avatarUrl,
        authorBadge: profile.tierLabel,
        city: payload.city,
        merchantId: payload.merchantId,
        merchantName: merchant?.name ?? 'Partner Bakery',
        title: payload.title,
        caption: payload.caption,
        photoUrl: payload.photoUrl,
        paidEur: payload.paidEur,
        retailValueEur: payload.retailValueEur,
        foodKg: payload.foodKg,
        co2Kg: round2(payload.foodKg * 2),
        itemizedReveal: payload.itemizedReveal,
        likesCount: 1,
        reactions: { '🥖': 1, '🔥': 0, '💚': 1 },
        likedBy: [profile.uid],
        bookmarkedBy: [],
        verifiedReply: null,
        timeAgoLabel: 'Just now',
        comments: [],
      };
      setCommunityPosts((prev) => [newPost, ...prev]);
      notify('Rescue haul shared to community feed (sign in to save permanently).');
    },
    [
      fetchBootstrap,
      idToken,
      isAuthenticated,
      merchantMap,
      notify,
      profile.avatarUrl,
      profile.fullName,
      profile.tierLabel,
      profile.uid,
    ],
  );

  // ── Merchant Handlers ──────────────────────────────────────────────────────
  const handleToggleMerchantOperational = useCallback(
    async (next: boolean) => {
      if (!activeMerchant) return;
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/merchant/${activeMerchant.id}/settings`, {
          method: 'PATCH',
          token: idToken,
          body: { isOperational: next },
        });
        if (!res.ok) {
          notify(res.error || 'Merchant or Admin role required to save settings.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify(next ? 'Store pickup slot set to Operational.' : 'Store pickup slot paused.', 'info');
        return;
      }
      setMerchants((prev) =>
        prev.map((m) => (m.id === activeMerchant.id ? { ...m, isOperational: next } : m)),
      );
      notify(next ? 'Store operational for tonight’s pickup.' : 'Store temporarily paused.', 'info');
    },
    [activeMerchant, fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleAdjustStock = useCallback(
    async (listing: Listing, delta: number) => {
      const merchant = merchantMap.get(listing.merchantId);
      const shield = (merchant?.autoZeroStockShield ?? true) && platformSettings.zeroStockAutoDelist;
      const outcome = applyStockDelta(listing.stockQty, delta, listing.isActive, shield);

      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/merchant/listings/${listing.id}`, {
          method: 'PATCH',
          token: idToken,
          body: { stockDelta: delta },
        });
        if (!res.ok) {
          notify(res.error || 'Merchant or Admin role required to update inventory.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setListings((prev) =>
          prev.map((l) =>
            l.id === listing.id
              ? { ...l, stockQty: outcome.stockQty, isActive: outcome.isActive }
              : l,
          ),
        );
      }

      if (outcome.autoLocked) {
        notify(`Zero-Stock Shield locked "${listing.title}" automatically.`, 'warning');
      } else if (outcome.autoRelisted) {
        notify(`Restocked "${listing.title}" (${outcome.stockQty}) and re-listed live!`);
      } else {
        notify(`Updated "${listing.title}" stock to ${outcome.stockQty}.`, 'info');
      }
    },
    [fetchBootstrap, idToken, isAuthenticated, merchantMap, notify, platformSettings.zeroStockAutoDelist],
  );

  const handleToggleListingLock = useCallback(
    async (listing: Listing) => {
      const nextActive = !listing.isActive;
      if (nextActive && listing.stockQty === 0) {
        await handleAdjustStock(listing, 4);
        return;
      }
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/merchant/listings/${listing.id}`, {
          method: 'PATCH',
          token: idToken,
          body: { isActive: nextActive },
        });
        if (!res.ok) {
          notify(res.error || 'Merchant or Admin role required to change listing status.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setListings((prev) =>
          prev.map((l) => (l.id === listing.id ? { ...l, isActive: nextActive } : l)),
        );
      }
      notify(
        nextActive ? `Published "${listing.title}" live.` : `Locked "${listing.title}" off marketplace.`,
        nextActive ? 'success' : 'info',
      );
    },
    [fetchBootstrap, handleAdjustStock, idToken, isAuthenticated, notify],
  );

  const handleSaveListing = useCallback(
    async (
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
    ) => {
      const safePhotos = normalizePhotoGallery(payload.photos, 10);
      const body = { ...payload, photos: safePhotos };

      if (isAuthenticated && idToken) {
        const res = await apiRequest(
          editingId ? `/api/merchant/listings/${editingId}` : '/api/merchant/listings',
          {
            method: editingId ? 'PATCH' : 'POST',
            token: idToken,
            body,
          },
        );
        if (!res.ok) {
          notify(res.error || 'Could not save listing.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify(editingId ? `Updated "${payload.title}".` : `Published "${payload.title}" live!`);
        return;
      }

      const discountPct = calculateDiscountPct(payload.retailPrice, payload.salePrice);
      const isActive = payload.stockQty > 0;
      if (editingId) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === editingId
              ? {
                  ...l,
                  ...body,
                  discountPct,
                  isActive,
                  co2OffsetKg: round2(payload.foodWeightKg * 2),
                }
              : l,
          ),
        );
        notify(`Updated "${payload.title}" (sign in to save permanently).`);
      } else {
        const created: Listing = {
          id: Date.now(),
          merchantId: payload.merchantId,
          title: payload.title,
          titleEl: payload.titleEl || payload.title,
          description: payload.description,
          kind: payload.kind,
          category: payload.category,
          retailPrice: payload.retailPrice,
          salePrice: payload.salePrice,
          discountPct,
          stockQty: payload.stockQty,
          initialStockQty: Math.max(payload.stockQty, 1),
          isActive,
          isFeatured: false,
          pickupDateLabel: 'Today',
          pickupWindow: payload.pickupWindow,
          startsInLabel: 'Starts in 1h 45m',
          foodWeightKg: payload.foodWeightKg,
          co2OffsetKg: round2(payload.foodWeightKg * 2),
          likelyItems: payload.likelyItems,
          allergens: payload.allergens,
          dietaryTags: payload.dietaryTags,
          photos:
            safePhotos.length > 0
              ? safePhotos
              : [{ id: 'p-1', url: PHOTOS.zorbasSpread, alt: payload.title, isCover: true }],
          shelfCode: payload.shelfCode || 'A-1',
          rating: 4.9,
          reviewCount: 0,
        };
        setListings((prev) => [created, ...prev]);
        notify(`Published "${payload.title}" (sign in to save permanently).`);
      }
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleUpdateOrderStatus = useCallback(
    async (orderId: number, status: OrderRecord['status'], shelfLabel?: string) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/merchant/orders/${orderId}/status`, {
          method: 'PATCH',
          token: idToken,
          body: { status, shelfLabel },
        });
        if (!res.ok) {
          notify(res.error || 'Merchant or Admin role required to update orders.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, status, shelfLabel: shelfLabel ?? o.shelfLabel } : o,
          ),
        );
      }
      const labelMap: Record<OrderRecord['status'], string> = {
        confirmed: 'Confirmed',
        packing: 'Packing in progress',
        ready: 'Ready for pickup',
        collected: 'Handed Over & Collected',
        cancelled: 'Cancelled',
      };
      notify(`Order marked as ${labelMap[status]}.`);
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleVerifyPin = useCallback(
    async (pin: string): Promise<OrderRecord | null> => {
      const clean = pin.replace(/\D/g, '').slice(-4);
      if (clean.length !== 4) return null;

      if (isAuthenticated && idToken) {
        const res = await apiRequest<{ order: OrderRecord }>('/api/merchant/orders/verify-pin', {
          method: 'POST',
          token: idToken,
          body: { pin: clean },
        });
        if (res.ok && res.data?.order) {
          await fetchBootstrap(true);
          notify(`PIN ${clean} verified — ${res.data.order.orderCode} handed over!`);
          return res.data.order;
        }
        notify(res.error || `No active pass found for PIN ${clean}.`, 'warning');
        return null;
      }

      const match = orders.find(
        (o) =>
          o.pinCode === clean &&
          o.status !== 'cancelled' &&
          (o.status !== 'collected' || o.pinCode === clean),
      );
      if (!match) {
        notify(`No matching pickup pass for PIN ${clean}.`, 'warning');
        return null;
      }
      const updated: OrderRecord = { ...match, status: 'collected' };
      setOrders((prev) => prev.map((o) => (o.id === match.id ? updated : o)));
      notify(`PIN ${clean} verified — ${match.orderCode} marked Handed Over!`);
      return updated;
    },
    [fetchBootstrap, idToken, isAuthenticated, notify, orders],
  );

  const handleSaveMerchantSettings = useCallback(
    async (patch: {
      pickupWindowStart: string;
      pickupWindowEnd: string;
      autoZeroStockShield: boolean;
      parkingNote: string;
    }) => {
      if (!activeMerchant) return;
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/merchant/${activeMerchant.id}/settings`, {
          method: 'PATCH',
          token: idToken,
          body: patch,
        });
        if (!res.ok) {
          notify(res.error || 'Could not save bakery settings.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify('Bakery pickup settings saved.');
        return;
      }
      setMerchants((prev) =>
        prev.map((m) => (m.id === activeMerchant.id ? { ...m, ...patch } : m)),
      );
      notify('Bakery pickup settings updated (sign in to save permanently).');
    },
    [activeMerchant, fetchBootstrap, idToken, isAuthenticated, notify],
  );

  // ── Admin Handlers ─────────────────────────────────────────────────────────
  const handleUpdateKyc = useCallback(
    async (merchantId: number, status: 'verified' | 'info_requested') => {
      const m = merchantMap.get(merchantId);
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/admin/merchants/${merchantId}/kyc`, {
          method: 'PATCH',
          token: idToken,
          body: { status },
        });
        if (!res.ok) {
          notify(res.error || 'Admin access required to approve KYC.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setMerchants((prev) =>
          prev.map((item) =>
            item.id === merchantId
              ? { ...item, kycStatus: status, isOperational: status === 'verified' ? true : item.isOperational }
              : item,
          ),
        );
      }
      notify(
        status === 'verified'
          ? `${m?.name ?? 'Partner'} approved & onboarded as Verified Partner!`
          : `Requested updated Cyprus RoC documents from ${m?.name ?? 'partner'}.`,
        status === 'verified' ? 'success' : 'info',
      );
    },
    [fetchBootstrap, idToken, isAuthenticated, merchantMap, notify],
  );

  const handlePublishGovernance = useCallback(
    async (payload: {
      policies: Array<{
        categoryKey: string;
        activeFloorPct: number;
        maxDiscountPct: number;
        recommendedPct: number;
      }>;
      settings: {
        baseCommissionPct: number;
        strictUrbanFloor: boolean;
        zeroStockAutoDelist: boolean;
        sepaB2bReconcile: boolean;
        ecoCourierFeeEur: number;
      };
    }) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest('/api/admin/governance', {
          method: 'PUT',
          token: idToken,
          body: payload,
        });
        if (!res.ok) {
          notify(res.error || 'Admin access required to update governance policy.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify(`Published Cyprus surplus policy (${payload.settings.baseCommissionPct}% take-rate).`);
        return;
      }
      setDiscountPolicies((prev) =>
        prev.map((pol) => {
          const updated = payload.policies.find((u) => u.categoryKey === pol.categoryKey);
          return updated ? { ...pol, ...updated } : pol;
        }),
      );
      setPlatformSettings((prev) => ({ ...prev, ...payload.settings }));
      notify(
        `Published Cyprus surplus policy (${payload.settings.baseCommissionPct}% commission).`,
      );
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleApproveBatch = useCallback(
    async (batchId: number) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/admin/payouts/${batchId}/approve`, {
          method: 'POST',
          token: idToken,
        });
        if (!res.ok) {
          notify(res.error || 'Admin access required to approve SEPA payouts.', 'warning');
          return;
        }
        await fetchBootstrap(true);
        notify('SEPA merchant payout batch approved & queued.');
        return;
      }
      setPayoutBatches((prev) =>
        prev.map((b) => (b.id === batchId ? { ...b, status: 'approved' } : b)),
      );
      notify('SEPA merchant payout batch approved (sign in as admin to persist).');
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleToggleCustomerStatus = useCallback(
    async (customerId: number, nextStatus: 'active' | 'suspended') => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/admin/customers/${customerId}/status`, {
          method: 'PATCH',
          token: idToken,
          body: { status: nextStatus },
        });
        if (!res.ok) {
          notify(res.error || 'Admin access required to update account status.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setCustomers((prev) =>
          prev.map((c) => (c.id === customerId ? { ...c, status: nextStatus } : c)),
        );
      }
      notify(
        nextStatus === 'suspended' ? 'Customer account suspended.' : 'Customer account restored.',
        nextStatus === 'suspended' ? 'warning' : 'success',
      );
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleSendCustomerSms = useCallback(
    async (customerId: number, recipientName: string, message: string) => {
      if (isAuthenticated && idToken) {
        const res = await apiRequest(`/api/admin/customers/${customerId}/sms`, {
          method: 'POST',
          token: idToken,
          body: { message },
        });
        if (!res.ok) {
          notify(res.error || 'Admin access required to send SMS notices.', 'warning');
          return;
        }
        await fetchBootstrap(true);
      } else {
        setNotifications((prev) => [
          {
            id: Date.now(),
            userUid: 'admin-log',
            roleScope: 'admin',
            title: `SMS Notice → ${recipientName}`,
            body: message,
            kind: 'sms',
            isRead: false,
            timeLabel: 'Just now',
          },
          ...prev,
        ]);
      }
      notify(`Queued Cyprus SMS notice to ${recipientName}.`);
    },
    [fetchBootstrap, idToken, isAuthenticated, notify],
  );

  const handleExportCyprusVat = useCallback(() => {
    const csv = buildCsvContent(
      [
        'Order Code',
        'Merchant',
        'City',
        'Payment',
        'Status',
        'Food Subtotal EUR',
        '5% Food VAT EUR',
        'Delivery EUR',
        '19% Std VAT EUR',
        'Commission Rate %',
        'CheapBytes Cut EUR',
        'Partner Net EUR',
      ],
      orders.map((o) => [
        o.orderCode,
        o.merchantName,
        o.customerCity,
        o.paymentMethod,
        o.status,
        o.subtotalEur.toFixed(2),
        o.vatLowEur.toFixed(2),
        o.deliveryFeeEur.toFixed(2),
        o.vatStdEur.toFixed(2),
        o.commissionRatePct,
        o.commissionEur.toFixed(2),
        o.merchantPayoutEur.toFixed(2),
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cheapbytes-cyprus-vat-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded Cyprus Tax VAT & Commission CSV report.');
  }, [notify, orders]);

  const handleMarkAllAlertsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((n) => (n.roleScope === role ? { ...n, isRead: true } : n)),
    );
    notify('All notifications marked as read.', 'info');
  }, [notify, role]);

  const handleMarkOneAlertRead = useCallback((id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }, []);

  const switchRole = (nextRole: PortalRole) => {
    setRole(nextRole);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Navigation configs ─────────────────────────────────────────────────────
  const customerDesktopNav: Array<{
    id: CustomerTab;
    label: string;
    icon: typeof Store;
    badge?: number;
    dot?: boolean;
  }> = [
    { id: 'explore', label: t(lang, 'explore'), icon: Store },
    { id: 'map', label: t(lang, 'map'), icon: MapIcon },
    { id: 'orders', label: t(lang, 'orders'), icon: ReceiptText },
    { id: 'community', label: t(lang, 'community'), icon: Sparkles },
    { id: 'cart', label: t(lang, 'cart'), icon: ShoppingBag, badge: cartCount > 0 ? cartCount : undefined },
    { id: 'alerts', label: t(lang, 'alerts'), icon: Bell, dot: unreadAlertsCount > 0 },
    { id: 'profile', label: t(lang, 'profile'), icon: User },
  ];

  const customerMobileNav: Array<{
    id: CustomerTab;
    label: string;
    icon: typeof Store;
    badge?: number;
    dot?: boolean;
  }> = [
    { id: 'explore', label: t(lang, 'explore'), icon: Store },
    { id: 'orders', label: t(lang, 'orders'), icon: ReceiptText },
    { id: 'cart', label: t(lang, 'cart'), icon: ShoppingBag, badge: cartCount > 0 ? cartCount : undefined },
    { id: 'community', label: t(lang, 'community'), icon: Sparkles },
    { id: 'profile', label: t(lang, 'profile'), icon: User, dot: unreadAlertsCount > 0 },
  ];

  const merchantNav: Array<{
    id: MerchantTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: t(lang, 'dashboard'), icon: LayoutDashboard },
    { id: 'products', label: t(lang, 'products'), icon: Package },
    {
      id: 'orders',
      label: t(lang, 'orders'),
      icon: ClipboardList,
      badge: pendingMerchantOrdersCount > 0 ? pendingMerchantOrdersCount : undefined,
    },
    { id: 'reports', label: t(lang, 'reports'), icon: BarChart3 },
    { id: 'settings', label: t(lang, 'settings'), icon: Store },
  ];

  const adminDesktopNav: Array<{
    id: AdminTab;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
  }> = [
    { id: 'overview', label: t(lang, 'overview'), icon: LayoutDashboard },
    {
      id: 'merchants',
      label: t(lang, 'merchants'),
      icon: Store,
      badge: pendingKycCount > 0 ? pendingKycCount : undefined,
    },
    { id: 'bags', label: t(lang, 'bags'), icon: ShoppingBag },
    { id: 'discounts', label: t(lang, 'discounts'), icon: Percent },
    { id: 'finance', label: t(lang, 'finance'), icon: Wallet },
    { id: 'customers', label: t(lang, 'customers'), icon: Users },
  ];

  const adminMobileNav = adminDesktopNav.slice(0, 5);

  const brandSub =
    role === 'admin'
      ? `${platformSettings.baseCommissionPct}% Commission • Cyprus Live`
      : role === 'merchant'
        ? activeMerchant
          ? `${activeMerchant.name} • ${activeMerchant.branch}`
          : 'Partner Portal'
        : t(lang, 'brandSubtitle');

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col overflow-x-clip">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/25">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              if (role === 'customer') setCustomerTab('explore');
              if (role === 'merchant') setMerchantTab('dashboard');
              if (role === 'admin') setAdminTab('overview');
            }}
            className="flex items-center gap-2.5 min-w-0 text-left shrink-0 focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-outline-variant/30">
              <SafeImage
                src={BRAND_LOGO_URL}
                alt="CheapBytes Cyprus logo"
                variant="logo"
                eager
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-on-surface whitespace-nowrap">
                  CheapBytes
                </span>
                {role === 'merchant' && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary-container text-primary whitespace-nowrap">
                    Partner
                  </span>
                )}
                {role === 'admin' && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-secondary-container text-secondary whitespace-nowrap">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[10px] font-medium text-on-surface-variant truncate max-w-[155px] sm:max-w-[220px]">
                {brandSub}
              </p>
            </div>
          </button>

          {/* Desktop Portal Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 min-w-0"
          >
            {role === 'customer' &&
              customerDesktopNav.map((item) => {
                const Icon = item.icon;
                const active = customerTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'cart') setCartSubView('cart');
                      setCustomerTab(item.id);
                    }}
                    className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                          active ? 'bg-white text-primary' : 'bg-secondary text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {item.dot && !active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
                    )}
                  </button>
                );
              })}

            {role === 'merchant' &&
              merchantNav.map((item) => {
                const Icon = item.icon;
                const active = merchantTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMerchantTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                          active ? 'bg-white text-primary' : 'bg-secondary text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

            {role === 'admin' &&
              adminDesktopNav.map((item) => {
                const Icon = item.icon;
                const active = adminTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAdminTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                          active ? 'bg-white text-primary' : 'bg-secondary text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop 3-Role Switcher */}
            <div
              role="group"
              aria-label="Switch portal role"
              className="hidden lg:flex items-center p-0.5 rounded-xl bg-surface-container border border-outline-variant/25"
            >
              {(['customer', 'merchant', 'admin'] as PortalRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchRole(r)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                    role === r
                      ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {r === 'customer'
                    ? t(lang, 'customerPortal')
                    : r === 'merchant'
                      ? t(lang, 'merchantPortal')
                      : t(lang, 'adminPortal')}
                </button>
              ))}
            </div>

            {/* Mobile Alert shortcut */}
            {role === 'customer' && (
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setCustomerTab('alerts')}
                className="lg:hidden relative p-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-on-surface shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadAlertsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary" />
                )}
              </button>
            )}

            {/* EN / EL Toggle */}
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'el' : 'en'))}
              aria-label="Toggle language English or Greek"
              className="inline-flex items-center rounded-xl bg-surface-container border border-outline-variant/25 p-0.5 text-[11px] font-extrabold whitespace-nowrap shrink-0"
            >
              <span
                className={`px-1.5 py-0.5 rounded-lg whitespace-nowrap ${
                  lang === 'en' ? 'bg-primary text-white' : 'text-on-surface-variant'
                }`}
              >
                EN
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-lg whitespace-nowrap ${
                  lang === 'el' ? 'bg-primary text-white' : 'text-on-surface-variant'
                }`}
              >
                EL
              </span>
            </button>

            {/* Auth Button */}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  if (role === 'customer') setCustomerTab('profile');
                  else setAuthModalOpen(true);
                }}
                aria-label={`Account: ${profile.fullName}`}
                className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/25 shrink-0"
              >
                <SafeImage
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  variant="avatar"
                  fallbackLabel={profile.fullName}
                  className="w-6 h-6 rounded-lg object-cover shrink-0"
                />
                <span className="hidden xl:inline text-xs font-bold text-on-surface max-w-[96px] truncate">
                  {profile.fullName.split(' ')[0]}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                aria-label={t(lang, 'signIn')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-secondary text-white text-xs font-bold hover:opacity-95 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t(lang, 'signIn')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-6 pb-20 lg:pb-10">
        {/* Mobile Non-Sticky Compact Role Switcher + Admin Customers shortcut */}
        <div className="lg:hidden mb-3 flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Portal selector"
            className="flex-1 grid grid-cols-3 p-1 rounded-xl bg-surface-container border border-outline-variant/25 gap-1"
          >
            {(['customer', 'merchant', 'admin'] as PortalRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchRole(r)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                  role === r
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-on-surface-variant'
                }`}
              >
                {r === 'customer'
                  ? t(lang, 'customerPortal')
                  : r === 'merchant'
                    ? t(lang, 'merchantPortal')
                    : t(lang, 'adminPortal')}
              </button>
            ))}
          </div>
          {role === 'admin' && (
            <button
              type="button"
              onClick={() => setAdminTab('customers')}
              className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 border ${
                adminTab === 'customers'
                  ? 'bg-secondary text-white border-secondary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant/30'
              }`}
            >
              {t(lang, 'customers')}
            </button>
          )}
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-4 py-4" aria-busy="true" aria-label="Loading marketplace">
            <div className="h-36 rounded-3xl bg-surface-container animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-64 rounded-3xl bg-surface-container animate-pulse" />
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div className="max-w-md mx-auto my-12 p-6 rounded-3xl bg-surface-container-lowest border border-outline-variant/30 text-center space-y-4">
            <h2 className="text-lg font-extrabold text-on-surface">
              Marketplace temporarily unavailable
            </h2>
            <p className="text-sm text-on-surface-variant">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchBootstrap(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* ── CUSTOMER PORTAL ── */}
            {role === 'customer' && customerTab === 'explore' && (
              <ExploreView
                lang={lang}
                listings={listings}
                merchants={merchants}
                favoriteMerchantIds={favoriteMerchantIds}
                filters={filters}
                onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                onOpenFilterDrawer={() => setFilterDrawerOpen(true)}
                onOpenMap={() => setCustomerTab('map')}
                onSelectListing={(listing) => setSelectedListingId(listing.id)}
                onQuickAdd={(listing) => handleAddToCart(listing, 1, 'pickup', false)}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {role === 'customer' && customerTab === 'map' && (
              <MapDiscoveryView
                lang={lang}
                merchants={merchants}
                listings={listings}
                favoriteMerchantIds={favoriteMerchantIds}
                ecoCourierFeeEur={platformSettings.ecoCourierFeeEur}
                onBackToList={() => setCustomerTab('explore')}
                onSelectListing={(listing) => setSelectedListingId(listing.id)}
                onReserveNow={(listing, f) => handleAddToCart(listing, 1, f, true)}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {role === 'customer' && customerTab === 'cart' && (
              <CartCheckoutView
                cart={cart}
                listings={listings}
                merchants={merchants}
                activePassOrder={activePassOrder}
                profile={profile}
                commissionRatePct={platformSettings.baseCommissionPct}
                ecoCourierFeeEur={platformSettings.ecoCourierFeeEur}
                fulfilmentType={fulfilmentType}
                subView={cartSubView}
                onChangeSubView={setCartSubView}
                onChangeFulfilment={setFulfilmentType}
                onUpdateQty={handleUpdateCartQty}
                onRemoveItem={handleRemoveCartItem}
                onCompleteOrder={handleCompleteOrder}
                onExploreMore={() => setCustomerTab('explore')}
                onOpenRate={(order) => setRatingOrder(order)}
                onNotify={(msg) => notify(msg, 'info')}
              />
            )}

            {role === 'customer' && customerTab === 'orders' && (
              <OrdersHistoryView
                orders={orders}
                onOpenPass={(order) => {
                  setActivePassOrderId(order.id);
                  setCartSubView('pass');
                  setCustomerTab('cart');
                }}
                onRateOrder={(order) => setRatingOrder(order)}
                onExplore={() => setCustomerTab('explore')}
              />
            )}

            {role === 'customer' && customerTab === 'community' && (
              <CommunityFeedView
                posts={communityPosts}
                merchants={merchants}
                currentUserUid={profile.uid}
                onToggleLike={(postId, emoji) => void handleTogglePostLike(postId, emoji)}
                onToggleBookmark={handleTogglePostBookmark}
                onAddComment={handleAddComment}
                onCreatePost={handleCreatePost}
              />
            )}

            {role === 'customer' && customerTab === 'alerts' && (
              <AlertsView
                role="customer"
                notifications={notifications}
                onMarkAllRead={handleMarkAllAlertsRead}
                onMarkOneRead={handleMarkOneAlertRead}
              />
            )}

            {role === 'customer' && customerTab === 'profile' && (
              <ProfileImpactView
                profile={profile}
                isAuthenticated={isAuthenticated}
                lang={lang}
                merchants={merchants}
                favorites={favorites}
                onToggleLang={() => setLang((prev) => (prev === 'en' ? 'el' : 'en'))}
                onToggleFavoriteAlert={handleToggleFavoriteAlert}
                onUpdateDietary={(prefs) => {
                  updateLocalProfile({ dietaryPrefs: prefs });
                  notify('Dietary preferences updated.');
                }}
                onOpenAuth={() => setAuthModalOpen(true)}
                onLogOut={() => {
                  void logOut().then(() => notify('Signed out of CheapBytes.', 'info'));
                }}
                onNotify={(msg) => notify(msg, 'info')}
              />
            )}

            {/* ── MERCHANT PORTAL ── */}
            {role === 'merchant' && activeMerchant && merchantTab === 'dashboard' && (
              <MerchantDashboardView
                merchant={activeMerchant}
                listings={listings}
                orders={orders}
                commissionRatePct={platformSettings.baseCommissionPct}
                onToggleOperational={(next) => void handleToggleMerchantOperational(next)}
                onQuickCreate={(kind) => {
                  setMerchantModalKind(kind);
                  setMerchantTab('products');
                }}
                onGoInventory={() => setMerchantTab('products')}
                onGoOrders={() => setMerchantTab('orders')}
              />
            )}

            {role === 'merchant' && activeMerchant && merchantTab === 'products' && (
              <MerchantInventoryView
                merchant={activeMerchant}
                listings={listings}
                policies={discountPolicies}
                initialModalKind={merchantModalKind}
                onClearInitialModal={() => setMerchantModalKind(null)}
                onAdjustStock={handleAdjustStock}
                onToggleLock={handleToggleListingLock}
                onSaveListing={handleSaveListing}
              />
            )}

            {role === 'merchant' && activeMerchant && merchantTab === 'orders' && (
              <MerchantOrdersView
                merchant={activeMerchant}
                orders={orders}
                onUpdateStatus={handleUpdateOrderStatus}
                onVerifyPin={handleVerifyPin}
              />
            )}

            {role === 'merchant' && activeMerchant && merchantTab === 'reports' && (
              <MerchantReportsView
                merchant={activeMerchant}
                orders={orders}
                commissionRatePct={platformSettings.baseCommissionPct}
                onNotify={(msg) => notify(msg)}
              />
            )}

            {role === 'merchant' && activeMerchant && merchantTab === 'settings' && (
              <MerchantSettingsView
                key={activeMerchant.id}
                merchant={activeMerchant}
                onSaveSettings={handleSaveMerchantSettings}
              />
            )}

            {/* ── ADMIN CONSOLE ── */}
            {role === 'admin' && adminTab === 'overview' && (
              <AdminOverviewView
                merchants={merchants}
                orders={orders}
                payoutBatches={payoutBatches}
                commissionRatePct={platformSettings.baseCommissionPct}
                onGoMerchantsPending={() => {
                  setAdminMerchantFilter('pending');
                  setAdminMerchantFilterKey((k) => k + 1);
                  setAdminTab('merchants');
                }}
                onGoDiscounts={() => setAdminTab('discounts')}
                onGoFinance={() => setAdminTab('finance')}
                onApproveBatch={handleApproveBatch}
                onExportVat={handleExportCyprusVat}
              />
            )}

            {role === 'admin' && adminTab === 'merchants' && (
              <AdminMerchantsView
                key={adminMerchantFilterKey}
                merchants={merchants}
                listings={listings}
                commissionRatePct={platformSettings.baseCommissionPct}
                initialStatusFilter={adminMerchantFilter}
                onUpdateKyc={handleUpdateKyc}
                onGoFinance={() => setAdminTab('finance')}
                onGoBags={() => setAdminTab('bags')}
                onNotify={(msg) => notify(msg, 'info')}
              />
            )}

            {role === 'admin' && adminTab === 'bags' && (
              <AdminBagsView
                listings={listings}
                merchants={merchants}
                policies={discountPolicies}
                onToggleLock={handleToggleListingLock}
                onRestock={(item) => handleAdjustStock(item, 4)}
              />
            )}

            {role === 'admin' && adminTab === 'discounts' && (
              <AdminDiscountsView
                key={`gov-${governanceVersion}`}
                policies={discountPolicies}
                settings={platformSettings}
                onPublish={handlePublishGovernance}
              />
            )}

            {role === 'admin' && adminTab === 'finance' && (
              <AdminPayoutsView
                orders={orders}
                payoutBatches={payoutBatches}
                commissionRatePct={platformSettings.baseCommissionPct}
                onApproveBatch={handleApproveBatch}
                onNotify={(msg) => notify(msg)}
              />
            )}

            {role === 'admin' && adminTab === 'customers' && (
              <AdminCustomersView
                customers={customers}
                orders={orders}
                onToggleStatus={handleToggleCustomerStatus}
                onSendSms={handleSendCustomerSms}
                onNotify={(msg) => notify(msg)}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/25 px-1"
      >
        <div className="h-full max-w-lg mx-auto grid grid-cols-5 items-center">
          {role === 'customer' &&
            customerMobileNav.map((item) => {
              const Icon = item.icon;
              const active =
                customerTab === item.id || (item.id === 'explore' && customerTab === 'map');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'cart') setCartSubView('cart');
                    setCustomerTab(item.id);
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                    active ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                    {item.badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary text-white text-[9px] font-extrabold inline-flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    {item.dot && (
                      <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-secondary" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold whitespace-nowrap leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}

          {role === 'merchant' &&
            merchantNav.map((item) => {
              const Icon = item.icon;
              const active = merchantTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMerchantTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                    active ? 'text-secondary' : 'text-on-surface-variant'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                    {item.badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary text-white text-[9px] font-extrabold inline-flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold whitespace-nowrap leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}

          {role === 'admin' &&
            adminMobileNav.map((item) => {
              const Icon = item.icon;
              const active = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAdminTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                    active ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                    {item.badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary text-white text-[9px] font-extrabold inline-flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold whitespace-nowrap leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      <FilterDrawer
        open={filterDrawerOpen}
        filters={filters}
        resultCount={filteredListingCount}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        onClose={() => setFilterDrawerOpen(false)}
      />

      <BagDetailModal
        listing={selectedListing}
        merchant={selectedListing ? merchantMap.get(selectedListing.merchantId) ?? null : null}
        reviews={reviews}
        isFavorite={selectedListing ? favoriteMerchantIds.has(selectedListing.merchantId) : false}
        ecoCourierFeeEur={platformSettings.ecoCourierFeeEur}
        onClose={() => setSelectedListingId(null)}
        onToggleFavorite={handleToggleFavorite}
        onOpenMap={() => {
          setSelectedListingId(null);
          setCustomerTab('map');
        }}
        onAddToCart={handleAddToCart}
      />

      <RateRescueModal
        order={ratingOrder}
        onClose={() => setRatingOrder(null)}
        onSubmit={handleSubmitReview}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccessToast={(msg) => notify(msg)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
