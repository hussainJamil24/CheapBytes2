export type UserRole = 'customer' | 'merchant' | 'admin';

export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'cancelled';

export type PaymentMethod = 'card' | 'apple_pay' | 'cash_pickup' | 'cash_delivery';
export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'refunded' | 'failed';
export type FulfilmentType = 'pickup' | 'courier';
export type KycStatus = 'pending' | 'verified' | 'info_requested' | 'rejected';

export interface Profile {
  id: string; // auth.users.id UUID
  email: string;
  full_name: string;
  phone: string | null;
  city: string;
  role: UserRole;
  avatar_url: string | null;
  preferred_language: 'en' | 'el';
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerProfile {
  id: string;
  profile_id: string;
  tier_label: string;
  tier_level: number;
  rescuer_points: number;
  food_saved_kg: number;
  co2_saved_kg: number;
  money_saved_eur: number;
  dietary_prefs: string[];
  notifications_enabled: boolean;
  flash_alerts_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface MerchantProfile {
  id: string;
  profile_id: string;
  vat_number: string;
  sepa_iban: string | null;
  kyc_status: KycStatus;
  kyc_notes: string | null;
  hygiene_doc_url: string | null;
  vat_doc_url: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_el: string;
  icon_name: string;
  min_discount_pct: number;
  max_discount_pct: number;
  sort_order: number;
}

export interface FoodBusiness {
  id: string;
  merchant_id: string;
  category_id: string | null;
  slug: string;
  name: string;
  branch_name: string;
  description: string | null;
  city: string;
  district: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  vat_number: string;
  cover_image_url: string | null;
  pickup_window_start: string;
  pickup_window_end: string;
  parking_note: string | null;
  is_operational: boolean;
  auto_zero_stock_shield: boolean;
  kyc_status: KycStatus;
  rating_avg: number;
  review_count: number;
  on_time_rate: number;
  created_at: string;
  updated_at: string;
}

export interface FoodBagImage {
  id: string;
  food_bag_id: string;
  storage_path: string;
  public_url: string;
  alt_text: string;
  is_cover: boolean;
  sort_order: number;
  created_at: string;
}

export interface FoodBag {
  id: string;
  business_id: string;
  category_id: string | null;
  title: string;
  title_el: string | null;
  description: string;
  bag_kind: 'mystery_bag' | 'individual';
  retail_price_eur: number;
  sale_price_eur: number;
  discount_pct: number;
  stock_qty: number;
  initial_stock_qty: number;
  pickup_date_label: string;
  pickup_window_start: string;
  pickup_window_end: string;
  shelf_code: string;
  food_weight_kg: number;
  co2_offset_kg: number;
  likely_items: string[];
  allergens: string[];
  dietary_tags: string[];
  is_active: boolean;
  is_featured: boolean;
  rating_avg: number;
  review_count: number;
  created_at: string;
  updated_at: string;
  // Joined relations
  business?: FoodBusiness;
  category?: Category;
  images?: FoodBagImage[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  food_bag_id: string;
  title_snapshot: string;
  merchant_name_snapshot: string;
  qty: number;
  unit_sale_price_eur: number;
  unit_retail_price_eur: number;
  food_weight_kg: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  pickup_pin: string;
  qr_payload: string;
  customer_id: string;
  business_id: string;
  fulfilment_type: FulfilmentType;
  payment_method: PaymentMethod;
  status: OrderStatus;
  subtotal_eur: number;
  retail_total_eur: number;
  delivery_fee_eur: number;
  discount_eur: number;
  total_eur: number;
  savings_eur: number;
  commission_rate_pct: number;
  commission_eur: number;
  merchant_payout_eur: number;
  vat_low_eur: number;
  vat_std_eur: number;
  food_kg: number;
  co2_kg: number;
  pickup_window: string;
  shelf_label: string;
  discount_code: string | null;
  customer_note: string | null;
  created_at: string;
  updated_at: string;
  business?: FoodBusiness;
  customer?: Pick<Profile, 'id' | 'full_name' | 'city' | 'phone' | 'email'>;
  items?: OrderItem[];
  payment?: Payment | null;
  collection?: Collection | null;
}

export interface Payment {
  id: string;
  order_id: string;
  customer_id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount_eur: number;
  commission_eur: number;
  merchant_net_eur: number;
  provider_reference: string | null;
  cyprus_vat_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  order_id: string;
  business_id: string;
  confirmed_by: string;
  verification_method: 'qr_scan' | 'pin_entry' | 'manual';
  pin_used: string | null;
  collected_at: string;
  notes: string | null;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  role_scope: UserRole;
  title: string;
  body: string;
  kind: 'pickup' | 'order' | 'flash' | 'kyc' | 'payout' | 'community' | 'system';
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string | null;
  business_id: string;
  food_bag_id: string | null;
  customer_id: string;
  rating: number;
  freshness_tag: string | null;
  value_tag: string | null;
  hospitality_tag: string | null;
  variety_tag: string | null;
  comment: string | null;
  photo_url: string | null;
  shared_to_community: boolean;
  likes_count: number;
  created_at: string;
  author?: Pick<Profile, 'full_name' | 'avatar_url' | 'city'>;
  business?: Pick<FoodBusiness, 'id' | 'name' | 'branch_name' | 'city'>;
}

export interface Favourite {
  id: string;
  customer_id: string;
  business_id: string;
  alerts_enabled: boolean;
  created_at: string;
  business?: FoodBusiness;
}

export interface Discount {
  id: string;
  code: string | null;
  title: string;
  description: string | null;
  category_id: string | null;
  discount_type: 'percentage' | 'fixed_eur' | 'policy_floor';
  value: number;
  min_order_eur: number;
  max_discount_pct: number | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettings {
  id: number;
  base_commission_pct: number;
  eco_courier_fee_eur: number;
  strict_urban_floor: boolean;
  zero_stock_auto_delist: boolean;
  sepa_b2b_reconcile: boolean;
  updated_at: string;
}

export interface CartItem {
  bag: FoodBag;
  qty: number;
}
