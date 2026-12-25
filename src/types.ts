import type {
  HaulItemReveal,
  KycDocument,
  ListingPhoto,
  OrderAuditMeta,
  OrderItemSummary,
  VerifiedMerchantReply,
} from './db/schema';

export type PortalRole = 'customer' | 'merchant' | 'admin';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  role: PortalRole;
  segment: string;
  avatarUrl: string;
  tierLabel: string;
  tierLevel: number;
  rescuerPoints: number;
  foodSavedKg: number;
  co2SavedKg: number;
  moneySavedEur: number;
  dietaryPrefs: string[];
  status: 'active' | 'suspended';
  merchantId: number | null;
  joinedLabel: string;
}

export interface Merchant {
  id: number;
  slug: string;
  name: string;
  branch: string;
  city: 'Nicosia' | 'Limassol' | 'Larnaca' | 'Paphos' | string;
  district: string;
  address: string;
  vatNumber: string;
  category: string;
  rating: number;
  reviewCount: number;
  onTimeRate: number;
  isOperational: boolean;
  pickupWindowStart: string;
  pickupWindowEnd: string;
  mapX: number;
  mapY: number;
  distanceKm: number;
  walkMin: number;
  coverUrl: string;
  kycStatus: 'verified' | 'pending' | 'info_requested';
  kycDocs: KycDocument[];
  appliedLabel: string;
  monthlyGmv: number;
  bagsRescued: number;
  foodOffsetKg: number;
  autoZeroStockShield: boolean;
  parkingNote: string;
}

export interface Listing {
  id: number;
  merchantId: number;
  title: string;
  titleEl: string;
  description: string;
  kind: 'mystery_bag' | 'individual';
  category: 'Bakery' | 'Tavern' | 'Deli' | 'Cafe' | 'Flash' | string;
  retailPrice: number;
  salePrice: number;
  discountPct: number;
  stockQty: number;
  initialStockQty: number;
  isActive: boolean;
  isFeatured: boolean;
  pickupDateLabel: string;
  pickupWindow: string;
  startsInLabel: string;
  foodWeightKg: number;
  co2OffsetKg: number;
  likelyItems: string[];
  allergens: string[];
  dietaryTags: string[];
  photos: ListingPhoto[];
  shelfCode: string;
  rating: number;
  reviewCount: number;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  pinCode: string;
  userUid: string;
  customerName: string;
  customerCity: string;
  merchantId: number;
  merchantName: string;
  merchantBranch: string;
  fulfilmentType: 'pickup' | 'courier';
  paymentMethod: 'apple_pay' | 'card' | 'cash_pickup' | 'cash_delivery';
  status: 'confirmed' | 'packing' | 'ready' | 'collected' | 'cancelled';
  subtotalEur: number;
  retailTotalEur: number;
  deliveryFeeEur: number;
  totalEur: number;
  savingsEur: number;
  commissionRatePct: number;
  commissionEur: number;
  merchantPayoutEur: number;
  vatLowEur: number;
  vatStdEur: number;
  foodKg: number;
  co2Kg: number;
  pickupWindow: string;
  shelfLabel: string;
  itemsSummary: OrderItemSummary[];
  auditMeta: OrderAuditMeta;
  rated: boolean;
  timeAgoLabel: string;
  createdAt?: string;
}

export interface ReviewRecord {
  id: number;
  orderId: number | null;
  orderCode: string;
  merchantId: number;
  listingId: number | null;
  userUid: string;
  authorName: string;
  rating: number;
  freshnessTag: string;
  valueTag: string;
  hospitalityTag: string;
  varietyTag: string;
  note: string;
  photoUrl: string;
  sharedToFeed: boolean;
}

export interface CommunityComment {
  id: number;
  postId: number;
  userUid: string;
  authorName: string;
  authorAvatar: string;
  isMerchant: boolean;
  body: string;
  timeAgoLabel: string;
}

export interface CommunityPost {
  id: number;
  userUid: string;
  authorName: string;
  authorAvatar: string;
  authorBadge: string;
  city: string;
  merchantId: number;
  merchantName: string;
  title: string;
  caption: string;
  photoUrl: string;
  paidEur: number;
  retailValueEur: number;
  foodKg: number;
  co2Kg: number;
  itemizedReveal: HaulItemReveal[];
  likesCount: number;
  reactions: Record<string, number>;
  likedBy: string[];
  bookmarkedBy: string[];
  verifiedReply: VerifiedMerchantReply | null;
  timeAgoLabel: string;
  comments: CommunityComment[];
}

export interface FavoriteRecord {
  id: number;
  userUid: string;
  merchantId: number;
  alertsEnabled: boolean;
}

export interface DiscountPolicy {
  id: number;
  categoryKey: string;
  label: string;
  subtitle: string;
  minDiscountPct: number;
  maxDiscountPct: number;
  recommendedPct: number;
  activeFloorPct: number;
}

export interface PlatformSettings {
  id: number;
  key: string;
  baseCommissionPct: number;
  strictUrbanFloor: boolean;
  zeroStockAutoDelist: boolean;
  sepaB2bReconcile: boolean;
  ecoCourierFeeEur: number;
}

export interface PayoutBatch {
  id: number;
  batchCode: string;
  periodLabel: string;
  merchantCount: number;
  grossGmvEur: number;
  commissionEur: number;
  netPayoutEur: number;
  cashOffsetEur: number;
  status: 'pending' | 'approved' | 'settled';
  dueLabel: string;
}

export interface NotificationItem {
  id: number;
  userUid: string;
  roleScope: PortalRole;
  title: string;
  body: string;
  kind: 'pickup' | 'flash' | 'kyc' | 'payout' | 'community' | 'sms';
  isRead: boolean;
  timeLabel: string;
}

export interface CartItem {
  listingId: number;
  qty: number;
}

export interface FilterState {
  city: string;
  category: string;
  query: string;
  openNow: boolean;
  mysteryOnly: boolean;
  underFive: boolean;
  vegetarianOnly: boolean;
  maxPrice: number;
  minDiscount: number;
  fulfilment: 'all' | 'pickup' | 'courier';
  sortBy: 'recommended' | 'price_asc' | 'discount_desc' | 'distance_asc' | 'rating_desc';
}

export interface BootstrapPayload {
  merchants: Merchant[];
  listings: Listing[];
  orders: OrderRecord[];
  reviews: ReviewRecord[];
  communityPosts: CommunityPost[];
  favorites: FavoriteRecord[];
  discountPolicies: DiscountPolicy[];
  platformSettings: PlatformSettings;
  payoutBatches: PayoutBatch[];
  notifications: NotificationItem[];
  customers: Array<Omit<UserProfile, 'email' | 'phone'> & { maskedContact: string; orderCount: number; totalSpentEur: number }>;
  isAdminAuthorized: boolean;
}

export type {
  HaulItemReveal,
  KycDocument,
  ListingPhoto,
  OrderAuditMeta,
  OrderItemSummary,
  VerifiedMerchantReply,
};
