import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type {
  Category,
  Discount,
  Favourite,
  FoodBag,
  FoodBusiness,
  KycStatus,
  MerchantProfile,
  NotificationRecord,
  Order,
  OrderStatus,
  PaymentMethod,
  PlatformSettings,
  Profile,
  Review,
} from '@/types/database';

function assertConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env and enter your project URL and anon key.',
    );
  }
}

export const MarketplaceService = {
  // ── Public / Customer Catalog ──────────────────────────────────────────────
  async listCategories(): Promise<Category[]> {
    assertConfigured();
    const { data, error } = await supabase.from('categories').select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  },

  async listBusinesses(city?: string): Promise<FoodBusiness[]> {
    assertConfigured();
    let q = supabase.from('food_businesses').select('*').eq('kyc_status', 'verified').order('rating_avg', { ascending: false });
    if (city && city !== 'All') q = q.eq('city', city);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as FoodBusiness[];
  },

  async listFoodBags(params?: {
    city?: string;
    categoryId?: string;
    query?: string;
    mysteryOnly?: boolean;
    underFive?: boolean;
    vegetarianOnly?: boolean;
    maxPrice?: number;
    minDiscount?: number;
  }): Promise<FoodBag[]> {
    assertConfigured();
    let q = supabase
      .from('food_bags')
      .select('*, business:food_businesses(*), category:categories(*), images:food_bag_images(*)')
      .eq('is_active', true)
      .gt('stock_qty', 0)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (params?.categoryId) q = q.eq('category_id', params.categoryId);
    if (params?.mysteryOnly) q = q.eq('bag_kind', 'mystery_bag');
    if (params?.underFive) q = q.lte('sale_price_eur', 5);
    if (params?.maxPrice !== undefined) q = q.lte('sale_price_eur', params.maxPrice);
    if (params?.minDiscount !== undefined && params.minDiscount > 0) {
      q = q.gte('discount_pct', params.minDiscount);
    }
    if (params?.query && params.query.trim().length > 0) {
      const term = params.query.trim();
      q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
    }

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    let rows = (data ?? []) as FoodBag[];
    if (params?.city && params.city !== 'All') {
      rows = rows.filter((b) => b.business?.city === params.city);
    }
    if (params?.vegetarianOnly) {
      rows = rows.filter((b) => b.dietary_tags.some((tag) => tag.toLowerCase().includes('veg')));
    }
    return rows;
  },

  async getFoodBagById(id: string): Promise<FoodBag | null> {
    assertConfigured();
    const { data, error } = await supabase
      .from('food_bags')
      .select('*, business:food_businesses(*), category:categories(*), images:food_bag_images(*)')
      .eq('id', id)
      .single();
    if (error) throw new Error(error.message);
    return (data as FoodBag) ?? null;
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    assertConfigured();
    const { data, error } = await supabase.from('platform_settings').select('*').eq('id', 1).single();
    if (error) throw new Error(error.message);
    return data as PlatformSettings;
  },

  // ── Orders & Checkout ──────────────────────────────────────────────────────
  async createOrderAtomic(payload: {
    businessId: string;
    items: Array<{ food_bag_id: string; qty: number }>;
    fulfilmentType: 'pickup' | 'courier';
    paymentMethod: PaymentMethod;
    discountCode?: string;
    customerNote?: string;
  }): Promise<Order> {
    assertConfigured();
    const { data, error } = await supabase.rpc('create_order_atomic', {
      p_business_id: payload.businessId,
      p_items: payload.items,
      p_fulfilment_type: payload.fulfilmentType,
      p_payment_method: payload.paymentMethod,
      p_discount_code: payload.discountCode ?? null,
      p_customer_note: payload.customerNote ?? null,
    });
    if (error) throw new Error(error.message);
    return data as Order;
  },

  async listCustomerOrders(customerId: string): Promise<Order[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('orders')
      .select('*, business:food_businesses(*), items:order_items(*), payment:payments(*), collection:collections(*)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Order[];
  },

  async getOrderById(orderId: string): Promise<Order | null> {
    assertConfigured();
    const { data, error } = await supabase
      .from('orders')
      .select(
        '*, business:food_businesses(*), customer:profiles(id, full_name, city, phone, email), items:order_items(*), payment:payments(*), collection:collections(*)',
      )
      .eq('id', orderId)
      .single();
    if (error) throw new Error(error.message);
    return (data as Order) ?? null;
  },

  // ── Favourites, Reviews, Notifications ─────────────────────────────────────
  async listFavourites(customerId: string): Promise<Favourite[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('favourites')
      .select('*, business:food_businesses(*)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Favourite[];
  },

  async toggleFavourite(customerId: string, businessId: string): Promise<boolean> {
    assertConfigured();
    const { data: existing } = await supabase
      .from('favourites')
      .select('id')
      .eq('customer_id', customerId)
      .eq('business_id', businessId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('favourites').delete().eq('id', existing.id);
      if (error) throw new Error(error.message);
      return false;
    }
    const { error } = await supabase.from('favourites').insert({
      customer_id: customerId,
      business_id: businessId,
      alerts_enabled: true,
    });
    if (error) throw new Error(error.message);
    return true;
  },

  async listCommunityReviews(): Promise<Review[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('reviews')
      .select(
        '*, author:profiles(full_name, avatar_url, city), business:food_businesses(id, name, branch_name, city)',
      )
      .eq('shared_to_community', true)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []) as Review[];
  },

  async createReview(payload: {
    customerId: string;
    businessId: string;
    orderId?: string | null;
    rating: number;
    freshnessTag?: string;
    valueTag?: string;
    comment?: string;
    photoUrl?: string;
    sharedToCommunity: boolean;
  }): Promise<Review> {
    assertConfigured();
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        customer_id: payload.customerId,
        business_id: payload.businessId,
        order_id: payload.orderId ?? null,
        rating: payload.rating,
        freshness_tag: payload.freshnessTag ?? null,
        value_tag: payload.valueTag ?? null,
        comment: payload.comment ?? null,
        photo_url: payload.photoUrl ?? null,
        shared_to_community: payload.sharedToCommunity,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Review;
  },

  async listNotifications(userId: string): Promise<NotificationRecord[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as NotificationRecord[];
  },

  async markNotificationRead(id: string): Promise<void> {
    assertConfigured();
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    assertConfigured();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw new Error(error.message);
  },

  // ── Merchant Portal ────────────────────────────────────────────────────────
  async getMerchantProfile(profileId: string): Promise<MerchantProfile | null> {
    assertConfigured();
    const { data, error } = await supabase
      .from('merchant_profiles')
      .select('*')
      .eq('profile_id', profileId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data as MerchantProfile | null;
  },

  async getMerchantBusiness(merchantProfileId: string): Promise<FoodBusiness | null> {
    assertConfigured();
    const { data, error } = await supabase
      .from('food_businesses')
      .select('*')
      .eq('merchant_id', merchantProfileId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data as FoodBusiness | null;
  },

  async upsertBusiness(payload: Partial<FoodBusiness> & { merchant_id: string; name: string }): Promise<FoodBusiness> {
    assertConfigured();
    if (payload.id) {
      const { id, ...rest } = payload;
      const { data, error } = await supabase
        .from('food_businesses')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as FoodBusiness;
    }
    const { data, error } = await supabase.from('food_businesses').insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as FoodBusiness;
  },

  async listBusinessBags(businessId: string): Promise<FoodBag[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('food_bags')
      .select('*, images:food_bag_images(*), category:categories(*)')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as FoodBag[];
  },

  async saveFoodBag(
    payload: Partial<FoodBag> & { business_id: string },
    coverImage?: { storagePath: string; publicUrl: string },
  ): Promise<FoodBag> {
    assertConfigured();
    let saved: FoodBag;
    if (payload.id) {
      const { id, business, category, images, discount_pct, ...rest } = payload as any;
      const { data, error } = await supabase
        .from('food_bags')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      saved = data as FoodBag;
    } else {
      const { business, category, images, discount_pct, ...rest } = payload as any;
      const { data, error } = await supabase.from('food_bags').insert(rest).select().single();
      if (error) throw new Error(error.message);
      saved = data as FoodBag;
    }

    if (coverImage) {
      await supabase.from('food_bag_images').update({ is_cover: false }).eq('food_bag_id', saved.id);
      await supabase.from('food_bag_images').insert({
        food_bag_id: saved.id,
        storage_path: coverImage.storagePath,
        public_url: coverImage.publicUrl,
        alt_text: saved.title,
        is_cover: true,
        sort_order: 0,
      });
    }
    return saved;
  },

  async listBusinessOrders(businessId: string): Promise<Order[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('orders')
      .select('*, customer:profiles(id, full_name, city, phone, email), items:order_items(*), payment:payments(*), collection:collections(*)')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Order[];
  },

  async updateOrderStatus(orderId: string, status: OrderStatus, shelfLabel?: string): Promise<void> {
    assertConfigured();
    const patch: Record<string, unknown> = { status };
    if (shelfLabel) patch.shelf_label = shelfLabel;
    const { error } = await supabase.from('orders').update(patch).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async confirmCollectionAtomic(
    pinOrCode: string,
    businessId: string,
    method: 'qr_scan' | 'pin_entry' | 'manual',
    notes?: string,
  ): Promise<Order> {
    assertConfigured();
    const { data, error } = await supabase.rpc('confirm_collection_atomic', {
      p_pin_or_code: pinOrCode,
      p_business_id: businessId,
      p_method: method,
      p_notes: notes ?? null,
    });
    if (error) throw new Error(error.message);
    return data as Order;
  },

  // ── Admin Portal ───────────────────────────────────────────────────────────
  async adminListProfiles(role?: 'customer' | 'merchant' | 'admin'): Promise<Profile[]> {
    assertConfigured();
    let q = supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (role) q = q.eq('role', role);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as Profile[];
  },

  async adminSetSuspended(profileId: string, isSuspended: boolean): Promise<void> {
    assertConfigured();
    const { error } = await supabase
      .from('profiles')
      .update({ is_suspended: isSuspended })
      .eq('id', profileId);
    if (error) throw new Error(error.message);
  },

  async adminListAllBusinesses(): Promise<FoodBusiness[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('food_businesses')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as FoodBusiness[];
  },

  async adminUpdateBusinessKyc(businessId: string, kycStatus: KycStatus): Promise<void> {
    assertConfigured();
    const { error } = await supabase
      .from('food_businesses')
      .update({ kyc_status: kycStatus, is_operational: kycStatus === 'verified' })
      .eq('id', businessId);
    if (error) throw new Error(error.message);
  },

  async adminListAllBags(): Promise<FoodBag[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('food_bags')
      .select('*, business:food_businesses(id, name, branch_name, city), images:food_bag_images(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as FoodBag[];
  },

  async adminListAllOrders(): Promise<Order[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('orders')
      .select('*, business:food_businesses(id, name, branch_name, city), customer:profiles(id, full_name, city), payment:payments(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Order[];
  },

  async listDiscounts(): Promise<Discount[]> {
    assertConfigured();
    const { data, error } = await supabase
      .from('discounts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Discount[];
  },

  async adminSaveDiscount(payload: Partial<Discount> & { title: string; discount_type: Discount['discount_type']; value: number }): Promise<Discount> {
    assertConfigured();
    if (payload.id) {
      const { id, ...rest } = payload;
      const { data, error } = await supabase.from('discounts').update(rest).eq('id', id).select().single();
      if (error) throw new Error(error.message);
      return data as Discount;
    }
    const { data, error } = await supabase.from('discounts').insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as Discount;
  },

  async adminUpdatePlatformSettings(patch: Partial<PlatformSettings>): Promise<PlatformSettings> {
    assertConfigured();
    const { data, error } = await supabase
      .from('platform_settings')
      .update(patch)
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PlatformSettings;
  },
};
