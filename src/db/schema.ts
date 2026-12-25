import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ListingPhoto {
  id: string;
  url: string;
  alt: string;
  isCover: boolean;
}

export interface KycDocument {
  id: string;
  filename: string;
  docType: string;
  uploadedAt: string;
  verified: boolean;
  summary: string;
}

export interface OrderItemSummary {
  listingId: number;
  title: string;
  merchantName: string;
  qty: number;
  unitPriceEur: number;
  retailPriceEur: number;
  photoUrl: string;
  foodWeightKg: number;
}

export interface OrderAuditMeta {
  stripeIntentId: string;
  settlementChannel: string;
  cyprusVatRef: string;
  reconciled: boolean;
  courierNote?: string;
}

export interface HaulItemReveal {
  name: string;
  qty: string;
  estValueEur: number;
  tag: string;
}

export interface VerifiedMerchantReply {
  merchantName: string;
  branch: string;
  message: string;
  timeLabel: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default('Cyprus Rescuer'),
  phone: text('phone').notNull().default('+357 99 123456'),
  city: text('city').notNull().default('Nicosia'),
  role: text('role').notNull().default('customer'), // customer | merchant | admin
  segment: text('segment').notNull().default('VIP Rescuer'),
  avatarUrl: text('avatar_url').notNull().default(''),
  tierLabel: text('tier_label').notNull().default('Emerald Guardian'),
  tierLevel: integer('tier_level').notNull().default(3),
  rescuerPoints: integer('rescuer_points').notNull().default(420),
  foodSavedKg: doublePrecision('food_saved_kg').notNull().default(50.9),
  co2SavedKg: doublePrecision('co2_saved_kg').notNull().default(101.8),
  moneySavedEur: doublePrecision('money_saved_eur').notNull().default(184.5),
  dietaryPrefs: jsonb('dietary_prefs').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('active'), // active | suspended
  merchantId: integer('merchant_id'),
  joinedLabel: text('joined_label').notNull().default('March 2024'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const merchants = pgTable('merchants', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  branch: text('branch').notNull(),
  city: text('city').notNull(), // Nicosia | Limassol | Larnaca | Paphos
  district: text('district').notNull(),
  address: text('address').notNull(),
  vatNumber: text('vat_number').notNull(),
  category: text('category').notNull(),
  rating: doublePrecision('rating').notNull().default(4.8),
  reviewCount: integer('review_count').notNull().default(120),
  onTimeRate: doublePrecision('on_time_rate').notNull().default(99.2),
  isOperational: boolean('is_operational').notNull().default(true),
  pickupWindowStart: text('pickup_window_start').notNull().default('19:30'),
  pickupWindowEnd: text('pickup_window_end').notNull().default('21:00'),
  mapX: doublePrecision('map_x').notNull().default(48),
  mapY: doublePrecision('map_y').notNull().default(30),
  distanceKm: doublePrecision('distance_km').notNull().default(0.4),
  walkMin: integer('walk_min').notNull().default(5),
  coverUrl: text('cover_url').notNull(),
  kycStatus: text('kyc_status').notNull().default('verified'), // verified | pending | info_requested
  kycDocs: jsonb('kyc_docs').$type<KycDocument[]>().notNull().default([]),
  appliedLabel: text('applied_label').notNull().default('Verified Partner'),
  monthlyGmv: doublePrecision('monthly_gmv').notNull().default(0),
  bagsRescued: integer('bags_rescued').notNull().default(0),
  foodOffsetKg: doublePrecision('food_offset_kg').notNull().default(0),
  autoZeroStockShield: boolean('auto_zero_stock_shield').notNull().default(true),
  parkingNote: text('parking_note').notNull().default('Street parking nearby'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const listings = pgTable('listings', {
  id: serial('id').primaryKey(),
  merchantId: integer('merchant_id')
    .references(() => merchants.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  titleEl: text('title_el').notNull().default(''),
  description: text('description').notNull(),
  kind: text('kind').notNull().default('mystery_bag'), // mystery_bag | individual
  category: text('category').notNull().default('Bakery'), // Bakery | Tavern | Deli | Cafe | Flash
  retailPrice: doublePrecision('retail_price').notNull(),
  salePrice: doublePrecision('sale_price').notNull(),
  discountPct: integer('discount_pct').notNull(),
  stockQty: integer('stock_qty').notNull().default(3),
  initialStockQty: integer('initial_stock_qty').notNull().default(8),
  isActive: boolean('is_active').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  pickupDateLabel: text('pickup_date_label').notNull().default('Today'),
  pickupWindow: text('pickup_window').notNull().default('19:30 – 21:00'),
  startsInLabel: text('starts_in_label').notNull().default('Starts in 1h 45m'),
  foodWeightKg: doublePrecision('food_weight_kg').notNull().default(2.1),
  co2OffsetKg: doublePrecision('co2_offset_kg').notNull().default(3.8),
  likelyItems: jsonb('likely_items').$type<string[]>().notNull().default([]),
  allergens: jsonb('allergens').$type<string[]>().notNull().default([]),
  dietaryTags: jsonb('dietary_tags').$type<string[]>().notNull().default([]),
  photos: jsonb('photos').$type<ListingPhoto[]>().notNull().default([]),
  shelfCode: text('shelf_code').notNull().default('A-1'),
  rating: doublePrecision('rating').notNull().default(4.9),
  reviewCount: integer('review_count').notNull().default(84),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  pinCode: text('pin_code').notNull(),
  userUid: text('user_uid').notNull(),
  customerName: text('customer_name').notNull(),
  customerCity: text('customer_city').notNull().default('Nicosia'),
  merchantId: integer('merchant_id')
    .references(() => merchants.id, { onDelete: 'cascade' })
    .notNull(),
  merchantName: text('merchant_name').notNull(),
  merchantBranch: text('merchant_branch').notNull(),
  fulfilmentType: text('fulfilment_type').notNull().default('pickup'), // pickup | courier
  paymentMethod: text('payment_method').notNull().default('apple_pay'), // apple_pay | card | cash_pickup | cash_delivery
  status: text('status').notNull().default('confirmed'), // confirmed | packing | ready | collected | cancelled
  subtotalEur: doublePrecision('subtotal_eur').notNull(),
  retailTotalEur: doublePrecision('retail_total_eur').notNull(),
  deliveryFeeEur: doublePrecision('delivery_fee_eur').notNull().default(0),
  totalEur: doublePrecision('total_eur').notNull(),
  savingsEur: doublePrecision('savings_eur').notNull(),
  commissionRatePct: doublePrecision('commission_rate_pct').notNull().default(25),
  commissionEur: doublePrecision('commission_eur').notNull(),
  merchantPayoutEur: doublePrecision('merchant_payout_eur').notNull(),
  vatLowEur: doublePrecision('vat_low_eur').notNull().default(0),
  vatStdEur: doublePrecision('vat_std_eur').notNull().default(0),
  foodKg: doublePrecision('food_kg').notNull().default(2.1),
  co2Kg: doublePrecision('co2_kg').notNull().default(4.2),
  pickupWindow: text('pickup_window').notNull().default('Today 19:30 – 21:00'),
  shelfLabel: text('shelf_label').notNull().default('Shelf B2'),
  itemsSummary: jsonb('items_summary').$type<OrderItemSummary[]>().notNull().default([]),
  auditMeta: jsonb('audit_meta').$type<OrderAuditMeta>().notNull(),
  rated: boolean('rated').notNull().default(false),
  timeAgoLabel: text('time_ago_label').notNull().default('Just now'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id'),
  orderCode: text('order_code').notNull(),
  merchantId: integer('merchant_id')
    .references(() => merchants.id, { onDelete: 'cascade' })
    .notNull(),
  listingId: integer('listing_id'),
  userUid: text('user_uid').notNull(),
  authorName: text('author_name').notNull(),
  rating: integer('rating').notNull(),
  freshnessTag: text('freshness_tag').notNull(),
  valueTag: text('value_tag').notNull(),
  hospitalityTag: text('hospitality_tag').notNull(),
  varietyTag: text('variety_tag').notNull(),
  note: text('note').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  sharedToFeed: boolean('shared_to_feed').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityPosts = pgTable('community_posts', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  authorName: text('author_name').notNull(),
  authorAvatar: text('author_avatar').notNull().default(''),
  authorBadge: text('author_badge').notNull().default('Emerald Guardian'),
  city: text('city').notNull().default('Nicosia'),
  merchantId: integer('merchant_id')
    .references(() => merchants.id, { onDelete: 'cascade' })
    .notNull(),
  merchantName: text('merchant_name').notNull(),
  title: text('title').notNull(),
  caption: text('caption').notNull(),
  photoUrl: text('photo_url').notNull(),
  paidEur: doublePrecision('paid_eur').notNull(),
  retailValueEur: doublePrecision('retail_value_eur').notNull(),
  foodKg: doublePrecision('food_kg').notNull().default(2.4),
  co2Kg: doublePrecision('co2_kg').notNull().default(4.8),
  itemizedReveal: jsonb('itemized_reveal').$type<HaulItemReveal[]>().notNull().default([]),
  likesCount: integer('likes_count').notNull().default(0),
  reactions: jsonb('reactions').$type<Record<string, number>>().notNull().default({}),
  likedBy: jsonb('liked_by').$type<string[]>().notNull().default([]),
  bookmarkedBy: jsonb('bookmarked_by').$type<string[]>().notNull().default([]),
  verifiedReply: jsonb('verified_reply').$type<VerifiedMerchantReply | null>().default(null),
  timeAgoLabel: text('time_ago_label').notNull().default('12m ago'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityComments = pgTable('community_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => communityPosts.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  authorName: text('author_name').notNull(),
  authorAvatar: text('author_avatar').notNull().default(''),
  isMerchant: boolean('is_merchant').notNull().default(false),
  body: text('body').notNull(),
  timeAgoLabel: text('time_ago_label').notNull().default('Just now'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const favorites = pgTable('favorites', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  merchantId: integer('merchant_id')
    .references(() => merchants.id, { onDelete: 'cascade' })
    .notNull(),
  alertsEnabled: boolean('alerts_enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const discountPolicies = pgTable('discount_policies', {
  id: serial('id').primaryKey(),
  categoryKey: text('category_key').notNull().unique(),
  label: text('label').notNull(),
  subtitle: text('subtitle').notNull(),
  minDiscountPct: integer('min_discount_pct').notNull(),
  maxDiscountPct: integer('max_discount_pct').notNull(),
  recommendedPct: integer('recommended_pct').notNull(),
  activeFloorPct: integer('active_floor_pct').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  baseCommissionPct: integer('base_commission_pct').notNull().default(25),
  strictUrbanFloor: boolean('strict_urban_floor').notNull().default(true),
  zeroStockAutoDelist: boolean('zero_stock_auto_delist').notNull().default(true),
  sepaB2bReconcile: boolean('sepa_b2b_reconcile').notNull().default(true),
  ecoCourierFeeEur: doublePrecision('eco_courier_fee_eur').notNull().default(2.2),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payoutBatches = pgTable('payout_batches', {
  id: serial('id').primaryKey(),
  batchCode: text('batch_code').notNull().unique(),
  periodLabel: text('period_label').notNull(),
  merchantCount: integer('merchant_count').notNull(),
  grossGmvEur: doublePrecision('gross_gmv_eur').notNull(),
  commissionEur: doublePrecision('commission_eur').notNull(),
  netPayoutEur: doublePrecision('net_payout_eur').notNull(),
  cashOffsetEur: doublePrecision('cash_offset_eur').notNull().default(0),
  status: text('status').notNull().default('pending'), // pending | approved | settled
  dueLabel: text('due_label').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().default('broadcast'),
  roleScope: text('role_scope').notNull().default('customer'), // customer | merchant | admin
  title: text('title').notNull(),
  body: text('body').notNull(),
  kind: text('kind').notNull().default('pickup'), // pickup | flash | kyc | payout | community | sms
  isRead: boolean('is_read').notNull().default(false),
  timeLabel: text('time_label').notNull().default('Just now'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
