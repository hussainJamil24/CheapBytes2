-- =============================================================================
-- CheapBytes Cyprus — Row Level Security, Storage Buckets & Atomic RPCs
-- Migration: 0002_rls_storage_rpc.sql
-- =============================================================================

-- Role helpers (SECURITY DEFINER avoids recursive RLS evaluation)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_roles where profile_id = auth.uid()
  );
$$;

create or replace function public.owns_business(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.food_businesses fb
    join public.merchant_profiles mp on mp.id = fb.merchant_id
    where fb.id = target_business_id
      and mp.profile_id = auth.uid()
  );
$$;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.merchant_profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.categories enable row level security;
alter table public.food_businesses enable row level security;
alter table public.food_bags enable row level security;
alter table public.food_bag_images enable row level security;
alter table public.discounts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.collections enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;
alter table public.favourites enable row level security;
alter table public.platform_settings enable row level security;

-- PROFILES
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

-- CUSTOMER PROFILES
create policy "customer_profiles_own_or_admin" on public.customer_profiles
  for select using (profile_id = auth.uid() or public.is_admin());
create policy "customer_profiles_update_own" on public.customer_profiles
  for update using (profile_id = auth.uid());

-- MERCHANT PROFILES
create policy "merchant_profiles_own_or_admin" on public.merchant_profiles
  for select using (profile_id = auth.uid() or public.is_admin());
create policy "merchant_profiles_update_own" on public.merchant_profiles
  for update using (profile_id = auth.uid())
  with check (profile_id = auth.uid() and kyc_status = (select kyc_status from public.merchant_profiles where profile_id = auth.uid()));
create policy "merchant_profiles_admin_all" on public.merchant_profiles
  for all using (public.is_admin());

-- ADMIN ROLES
create policy "admin_roles_select_self_or_admin" on public.admin_roles
  for select using (profile_id = auth.uid() or public.is_admin());

-- CATEGORIES & PLATFORM SETTINGS (public read, admin write)
create policy "categories_public_read" on public.categories for select using (true);
create policy "categories_admin_write" on public.categories for all using (public.is_admin());

create policy "platform_settings_public_read" on public.platform_settings for select using (true);
create policy "platform_settings_admin_write" on public.platform_settings for all using (public.is_admin());

-- FOOD BUSINESSES (verified public read, owner + admin manage)
create policy "businesses_public_verified_read" on public.food_businesses
  for select using (kyc_status = 'verified' or public.owns_business(id) or public.is_admin());
create policy "businesses_merchant_insert" on public.food_businesses
  for insert with check (
    exists (select 1 from public.merchant_profiles where id = merchant_id and profile_id = auth.uid())
    or public.is_admin()
  );
create policy "businesses_owner_update" on public.food_businesses
  for update using (public.owns_business(id) or public.is_admin());

-- FOOD BAGS & IMAGES (public read active bags; merchant owns their listings)
create policy "food_bags_public_read" on public.food_bags
  for select using (
    (is_active = true and stock_qty > 0 and exists (
      select 1 from public.food_businesses fb where fb.id = business_id and fb.kyc_status = 'verified'
    ))
    or public.owns_business(business_id)
    or public.is_admin()
  );
create policy "food_bags_owner_insert" on public.food_bags
  for insert with check (public.owns_business(business_id) or public.is_admin());
create policy "food_bags_owner_update" on public.food_bags
  for update using (public.owns_business(business_id) or public.is_admin());
create policy "food_bags_owner_delete" on public.food_bags
  for delete using (public.owns_business(business_id) or public.is_admin());

create policy "food_bag_images_public_read" on public.food_bag_images for select using (true);
create policy "food_bag_images_owner_write" on public.food_bag_images
  for all using (
    exists (select 1 from public.food_bags fb where fb.id = food_bag_id and (public.owns_business(fb.business_id) or public.is_admin()))
  );

-- DISCOUNTS
create policy "discounts_public_active_read" on public.discounts
  for select using (is_active = true or public.is_admin());
create policy "discounts_admin_write" on public.discounts for all using (public.is_admin());

-- ORDERS (customers read own, merchants read their business orders, admins read all)
create policy "orders_select_scoped" on public.orders
  for select using (
    customer_id = auth.uid()
    or public.owns_business(business_id)
    or public.is_admin()
  );
create policy "orders_merchant_update_status" on public.orders
  for update using (public.owns_business(business_id) or public.is_admin());

create policy "order_items_select_scoped" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.customer_id = auth.uid() or public.owns_business(o.business_id) or public.is_admin())
    )
  );

-- PAYMENTS
create policy "payments_select_scoped" on public.payments
  for select using (
    customer_id = auth.uid()
    or exists (select 1 from public.orders o where o.id = order_id and public.owns_business(o.business_id))
    or public.is_admin()
  );

-- COLLECTIONS
create policy "collections_select_scoped" on public.collections
  for select using (
    public.owns_business(business_id)
    or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
    or public.is_admin()
  );
create policy "collections_insert_merchant" on public.collections
  for insert with check (public.owns_business(business_id) or public.is_admin());

-- NOTIFICATIONS
create policy "notifications_own_read_update" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());
create policy "notifications_own_update" on public.notifications
  for update using (user_id = auth.uid());
create policy "notifications_admin_insert" on public.notifications
  for insert with check (public.is_admin() or user_id = auth.uid());

-- REVIEWS (community read public, customer writes own)
create policy "reviews_public_read" on public.reviews
  for select using (shared_to_community = true or customer_id = auth.uid() or public.is_admin());
create policy "reviews_customer_insert" on public.reviews
  for insert with check (customer_id = auth.uid());

-- FAVOURITES
create policy "favourites_own_all" on public.favourites
  for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());

-- =============================================================================
-- Atomic Order Creation RPC (server-side price, stock & 25% commission check)
-- =============================================================================
create or replace function public.create_order_atomic(
  p_business_id uuid,
  p_items jsonb, -- [{"food_bag_id":"uuid","qty":1}]
  p_fulfilment_type public.fulfilment_type,
  p_payment_method public.payment_method,
  p_discount_code text default null,
  p_customer_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_business public.food_businesses%rowtype;
  v_settings public.platform_settings%rowtype;
  v_item jsonb;
  v_bag public.food_bags%rowtype;
  v_qty integer;
  v_subtotal numeric(10,2) := 0;
  v_retail numeric(10,2) := 0;
  v_food_kg numeric(8,2) := 0;
  v_co2_kg numeric(8,2) := 0;
  v_discount_eur numeric(10,2) := 0;
  v_delivery_eur numeric(10,2) := 0;
  v_net_food numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_commission numeric(10,2) := 0;
  v_payout numeric(10,2) := 0;
  v_vat_low numeric(10,2) := 0;
  v_vat_std numeric(10,2) := 0;
  v_pin char(4);
  v_city_code text;
  v_order_code text;
  v_order_id uuid := gen_random_uuid();
  v_order public.orders%rowtype;
  v_pickup_window text := '19:30 - 21:00';
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_business from public.food_businesses where id = p_business_id and kyc_status = 'verified';
  if not found then
    raise exception 'Business not found or not yet verified';
  end if;

  select * into v_settings from public.platform_settings where id = 1;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(20, (v_item->>'qty')::integer));
    select * into v_bag
    from public.food_bags
    where id = (v_item->>'food_bag_id')::uuid and business_id = p_business_id
    for update;

    if not found or not v_bag.is_active or v_bag.stock_qty < v_qty then
      raise exception 'Insufficient stock for %', coalesce(v_bag.title, 'selected bag');
    end if;

    update public.food_bags
    set stock_qty = stock_qty - v_qty
    where id = v_bag.id;

    v_subtotal := v_subtotal + (v_bag.sale_price_eur * v_qty);
    v_retail := v_retail + (v_bag.retail_price_eur * v_qty);
    v_food_kg := v_food_kg + (v_bag.food_weight_kg * v_qty);
    v_co2_kg := v_co2_kg + (v_bag.co2_offset_kg * v_qty);
    v_pickup_window := v_bag.pickup_window_start || ' - ' || v_bag.pickup_window_end;
  end loop;

  if p_discount_code is not null and btrim(p_discount_code) <> '' then
    select case
      when d.discount_type = 'percentage' then round(v_subtotal * (d.value / 100.0), 2)
      when d.discount_type = 'fixed_eur' then least(v_subtotal, d.value)
      else 0 end
    into v_discount_eur
    from public.discounts d
    where upper(d.code) = upper(btrim(p_discount_code))
      and d.is_active = true
      and v_subtotal >= d.min_order_eur
      and (d.ends_at is null or d.ends_at > now())
    limit 1;
    v_discount_eur := coalesce(v_discount_eur, 0);
  end if;

  v_net_food := greatest(0, round(v_subtotal - v_discount_eur, 2));
  if p_fulfilment_type = 'courier' then
    v_delivery_eur := v_settings.eco_courier_fee_eur;
  end if;
  v_total := round(v_net_food + v_delivery_eur, 2);
  v_commission := round(v_net_food * (v_settings.base_commission_pct / 100.0), 2);
  v_payout := round(v_net_food - v_commission, 2);
  v_vat_low := round(v_net_food - (v_net_food / 1.05), 2);
  v_vat_std := case when v_delivery_eur > 0 then round(v_delivery_eur - (v_delivery_eur / 1.19), 2) else 0 end;

  v_pin := lpad((floor(random() * 9000) + 1000)::integer::text, 4, '0');
  v_city_code := case
    when lower(v_business.city) like '%nicosia%' then 'NIC'
    when lower(v_business.city) like '%limassol%' then 'LIM'
    when lower(v_business.city) like '%larnaca%' then 'LCA'
    when lower(v_business.city) like '%paphos%' then 'PFO'
    else 'CYP' end;
  v_order_code := '#CB-' || v_pin || '-' || v_city_code;

  insert into public.orders (
    id, order_code, pickup_pin, qr_payload, customer_id, business_id,
    fulfilment_type, payment_method, status, subtotal_eur, retail_total_eur,
    delivery_fee_eur, discount_eur, total_eur, savings_eur,
    commission_rate_pct, commission_eur, merchant_payout_eur,
    vat_low_eur, vat_std_eur, food_kg, co2_kg, pickup_window, shelf_label,
    discount_code, customer_note
  ) values (
    v_order_id, v_order_code, v_pin,
    jsonb_build_object('v', 1, 'app', 'cheapbytes-cy', 'code', v_order_code, 'id', v_order_id, 'pin', v_pin)::text,
    v_uid, p_business_id, p_fulfilment_type, p_payment_method,
    case when p_payment_method in ('cash_pickup', 'cash_delivery') then 'confirmed' else 'confirmed' end,
    v_subtotal, v_retail, v_delivery_eur, v_discount_eur, v_total, greatest(0, v_retail - v_net_food),
    v_settings.base_commission_pct, v_commission, v_payout,
    v_vat_low, v_vat_std, v_food_kg, v_co2_kg, v_pickup_window, 'Shelf A-1',
    nullif(btrim(coalesce(p_discount_code, '')), ''), p_customer_note
  ) returning * into v_order;

  insert into public.order_items (
    order_id, food_bag_id, title_snapshot, merchant_name_snapshot,
    qty, unit_sale_price_eur, unit_retail_price_eur, food_weight_kg
  )
  select
    v_order_id, fb.id, fb.title, v_business.name,
    greatest(1, least(20, (it->>'qty')::integer)),
    fb.sale_price_eur, fb.retail_price_eur, fb.food_weight_kg
  from jsonb_array_elements(p_items) it
  join public.food_bags fb on fb.id = (it->>'food_bag_id')::uuid;

  insert into public.payments (
    order_id, customer_id, method, status, amount_eur,
    commission_eur, merchant_net_eur, cyprus_vat_ref
  ) values (
    v_order_id, v_uid, p_payment_method,
    case when p_payment_method in ('cash_pickup', 'cash_delivery') then 'pending' else 'authorized' end,
    v_total, v_commission, v_payout, v_business.vat_number
  );

  update public.customer_profiles
  set food_saved_kg = food_saved_kg + v_food_kg,
      co2_saved_kg = co2_saved_kg + v_co2_kg,
      money_saved_eur = money_saved_eur + greatest(0, v_retail - v_net_food),
      rescuer_points = rescuer_points + 15
  where profile_id = v_uid;

  insert into public.notifications (user_id, role_scope, title, body, kind)
  values (
    v_uid, 'customer',
    'Pickup Pass Ready • ' || v_order_code,
    v_business.name || ' received your rescue. Show PIN ' || v_pin || ' during ' || v_pickup_window || '.',
    'pickup'
  );

  return v_order;
end;
$$;

-- =============================================================================
-- Atomic QR/PIN Collection Confirmation RPC (Merchant & Admin only)
-- =============================================================================
create or replace function public.confirm_collection_atomic(
  p_pin_or_code text,
  p_business_id uuid,
  p_method text default 'qr_scan',
  p_notes text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_clean text := upper(btrim(p_pin_or_code));
begin
  if not (public.owns_business(p_business_id) or public.is_admin()) then
    raise exception 'Unauthorized to confirm collection for this business';
  end if;

  select * into v_order
  from public.orders
  where business_id = p_business_id
    and status not in ('collected', 'cancelled')
    and (pickup_pin = v_clean or upper(order_code) = v_clean or upper(order_code) = '#' || v_clean)
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'No active pickup pass matches that QR code or PIN';
  end if;

  update public.orders set status = 'collected' where id = v_order.id returning * into v_order;
  update public.payments set status = 'paid' where order_id = v_order.id and status in ('pending', 'authorized');

  insert into public.collections (order_id, business_id, confirmed_by, verification_method, pin_used, notes)
  values (v_order.id, p_business_id, v_uid, p_method, v_order.pickup_pin, p_notes)
  on conflict (order_id) do nothing;

  insert into public.notifications (user_id, role_scope, title, body, kind)
  values (
    v_order.customer_id, 'customer',
    'Rescue Collected • ' || v_order.order_code,
    'Enjoy your surplus bag! Rate your rescue to earn +25 bonus points.',
    'order'
  );

  return v_order;
end;
$$;

-- =============================================================================
-- Supabase Storage Buckets & Policies
-- =============================================================================
insert into storage.buckets (id, name, public) values ('food-bag-images', 'food-bag-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('community-hauls', 'community-hauls', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('merchant-kyc', 'merchant-kyc', false) on conflict (id) do nothing;

create policy "public_read_food_bag_images" on storage.objects for select using (bucket_id = 'food-bag-images');
create policy "auth_upload_food_bag_images" on storage.objects for insert to authenticated with check (bucket_id = 'food-bag-images');
create policy "public_read_avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "auth_upload_own_avatar" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "public_read_community_hauls" on storage.objects for select using (bucket_id = 'community-hauls');
create policy "auth_upload_community_hauls" on storage.objects for insert to authenticated with check (bucket_id = 'community-hauls');
create policy "kyc_owner_or_admin_read" on storage.objects for select to authenticated
  using (bucket_id = 'merchant-kyc' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "kyc_owner_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'merchant-kyc' and (storage.foldername(name))[1] = auth.uid()::text);
