-- =============================================================================
-- CheapBytes Cyprus — Supabase PostgreSQL Schema Migration
-- Migration: 0001_initial_schema.sql
-- Tables: profiles, customer_profiles, merchant_profiles, admin_roles,
--         categories, food_businesses, food_bags, food_bag_images,
--         orders, order_items, payments, collections, notifications,
--         reviews, favourites, discounts, platform_settings
-- =============================================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.user_role as enum ('customer', 'merchant', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('pending_payment', 'confirmed', 'preparing', 'ready', 'collected', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('card', 'apple_pay', 'cash_pickup', 'cash_delivery');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'authorized', 'paid', 'refunded', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.fulfilment_type as enum ('pickup', 'courier');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.kyc_status as enum ('pending', 'verified', 'info_requested', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.bag_kind as enum ('mystery_bag', 'individual');
exception when duplicate_object then null; end $$;

-- Helper trigger function for updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  city text not null default 'Nicosia',
  role public.user_role not null default 'customer',
  avatar_url text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'el')),
  is_suspended boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. customer_profiles
create table if not exists public.customer_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  tier_label text not null default 'Sunlit Saver',
  tier_level integer not null default 1 check (tier_level between 1 and 5),
  rescuer_points integer not null default 0 check (rescuer_points >= 0),
  food_saved_kg numeric(10, 2) not null default 0 check (food_saved_kg >= 0),
  co2_saved_kg numeric(10, 2) not null default 0 check (co2_saved_kg >= 0),
  money_saved_eur numeric(10, 2) not null default 0 check (money_saved_eur >= 0),
  dietary_prefs text[] not null default '{}',
  notifications_enabled boolean not null default true,
  flash_alerts_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. merchant_profiles
create table if not exists public.merchant_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  vat_number text not null,
  sepa_iban text,
  kyc_status public.kyc_status not null default 'pending',
  kyc_notes text,
  hygiene_doc_url text,
  vat_doc_url text,
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. admin_roles (explicit elevated privileges table)
create table if not exists public.admin_roles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  permission_level text not null default 'super_admin' check (permission_level in ('super_admin', 'operations', 'finance', 'support')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- 5. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_el text not null,
  icon_name text not null default 'storefront-outline',
  min_discount_pct integer not null default 50 check (min_discount_pct between 0 and 95),
  max_discount_pct integer not null default 85 check (max_discount_pct between 0 and 95),
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- 6. food_businesses
create table if not exists public.food_businesses (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchant_profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  branch_name text not null default 'Main Branch',
  description text,
  city text not null,
  district text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  phone text,
  vat_number text not null,
  cover_image_url text,
  pickup_window_start text not null default '19:30',
  pickup_window_end text not null default '21:00',
  parking_note text,
  is_operational boolean not null default true,
  auto_zero_stock_shield boolean not null default true,
  kyc_status public.kyc_status not null default 'pending',
  rating_avg numeric(3, 2) not null default 4.8,
  review_count integer not null default 0,
  on_time_rate numeric(5, 2) not null default 99.0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. food_bags
create table if not exists public.food_bags (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.food_businesses(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  title_el text,
  description text not null,
  bag_kind public.bag_kind not null default 'mystery_bag',
  retail_price_eur numeric(10, 2) not null check (retail_price_eur > 0),
  sale_price_eur numeric(10, 2) not null check (sale_price_eur > 0 and sale_price_eur < retail_price_eur),
  discount_pct integer generated always as (
    least(95, greatest(0, round(((retail_price_eur - sale_price_eur) / retail_price_eur) * 100)::integer))
  ) stored,
  stock_qty integer not null default 0 check (stock_qty >= 0),
  initial_stock_qty integer not null default 0 check (initial_stock_qty >= 0),
  pickup_date_label text not null default 'Today',
  pickup_window_start text not null default '19:30',
  pickup_window_end text not null default '21:00',
  shelf_code text not null default 'A-1',
  food_weight_kg numeric(6, 2) not null default 1.8 check (food_weight_kg > 0),
  co2_offset_kg numeric(6, 2) not null default 3.6 check (co2_offset_kg > 0),
  likely_items text[] not null default '{}',
  allergens text[] not null default '{}',
  dietary_tags text[] not null default '{}',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  rating_avg numeric(3, 2) not null default 4.9,
  review_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. food_bag_images
create table if not exists public.food_bag_images (
  id uuid primary key default gen_random_uuid(),
  food_bag_id uuid not null references public.food_bags(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  alt_text text not null default 'Surplus food bag photo',
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- 9. discounts
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  discount_type text not null check (discount_type in ('percentage', 'fixed_eur', 'policy_floor')),
  value numeric(10, 2) not null check (value > 0),
  min_order_eur numeric(10, 2) not null default 0 check (min_order_eur >= 0),
  max_discount_pct integer check (max_discount_pct between 0 and 95),
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  pickup_pin char(4) not null,
  qr_payload text not null,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  business_id uuid not null references public.food_businesses(id) on delete restrict,
  fulfilment_type public.fulfilment_type not null default 'pickup',
  payment_method public.payment_method not null default 'card',
  status public.order_status not null default 'confirmed',
  subtotal_eur numeric(10, 2) not null check (subtotal_eur >= 0),
  retail_total_eur numeric(10, 2) not null check (retail_total_eur >= 0),
  delivery_fee_eur numeric(10, 2) not null default 0 check (delivery_fee_eur >= 0),
  discount_eur numeric(10, 2) not null default 0 check (discount_eur >= 0),
  total_eur numeric(10, 2) not null check (total_eur >= 0),
  savings_eur numeric(10, 2) not null default 0 check (savings_eur >= 0),
  commission_rate_pct numeric(5, 2) not null default 25.00,
  commission_eur numeric(10, 2) not null default 0,
  merchant_payout_eur numeric(10, 2) not null default 0,
  vat_low_eur numeric(10, 2) not null default 0,
  vat_std_eur numeric(10, 2) not null default 0,
  food_kg numeric(8, 2) not null default 0,
  co2_kg numeric(8, 2) not null default 0,
  pickup_window text not null,
  shelf_label text not null default 'Shelf A-1',
  discount_code text,
  customer_note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 11. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  food_bag_id uuid not null references public.food_bags(id) on delete restrict,
  title_snapshot text not null,
  merchant_name_snapshot text not null,
  qty integer not null check (qty > 0 and qty <= 50),
  unit_sale_price_eur numeric(10, 2) not null check (unit_sale_price_eur >= 0),
  unit_retail_price_eur numeric(10, 2) not null check (unit_retail_price_eur >= 0),
  food_weight_kg numeric(6, 2) not null default 1.5,
  created_at timestamptz not null default timezone('utc', now())
);

-- 12. payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount_eur numeric(10, 2) not null check (amount_eur >= 0),
  commission_eur numeric(10, 2) not null default 0,
  merchant_net_eur numeric(10, 2) not null default 0,
  provider_reference text,
  cyprus_vat_ref text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. collections
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  business_id uuid not null references public.food_businesses(id) on delete restrict,
  confirmed_by uuid not null references public.profiles(id) on delete restrict,
  verification_method text not null check (verification_method in ('qr_scan', 'pin_entry', 'manual')),
  pin_used char(4),
  collected_at timestamptz not null default timezone('utc', now()),
  notes text
);

-- 14. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_scope public.user_role not null default 'customer',
  title text not null,
  body text not null,
  kind text not null default 'order' check (kind in ('pickup', 'order', 'flash', 'kyc', 'payout', 'community', 'system')),
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 15. reviews (doubles as verified Community Haul feed when shared_to_community = true)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  business_id uuid not null references public.food_businesses(id) on delete cascade,
  food_bag_id uuid references public.food_bags(id) on delete set null,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  freshness_tag text,
  value_tag text,
  hospitality_tag text,
  variety_tag text,
  comment text,
  photo_url text,
  shared_to_community boolean not null default true,
  likes_count integer not null default 0 check (likes_count >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

-- 16. favourites
create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  business_id uuid not null references public.food_businesses(id) on delete cascade,
  alerts_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (customer_id, business_id)
);

-- 17. platform_settings (singleton)
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  base_commission_pct numeric(5, 2) not null default 25.00 check (base_commission_pct between 5 and 45),
  eco_courier_fee_eur numeric(6, 2) not null default 2.20 check (eco_courier_fee_eur >= 0),
  strict_urban_floor boolean not null default true,
  zero_stock_auto_delist boolean not null default true,
  sepa_b2b_reconcile boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;

-- =============================================================================
-- Indexes
-- =============================================================================
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_food_businesses_city on public.food_businesses(city);
create index if not exists idx_food_businesses_merchant on public.food_businesses(merchant_id);
create index if not exists idx_food_businesses_kyc on public.food_businesses(kyc_status);
create index if not exists idx_food_bags_business on public.food_bags(business_id);
create index if not exists idx_food_bags_category on public.food_bags(category_id);
create index if not exists idx_food_bags_active_stock on public.food_bags(is_active, stock_qty);
create index if not exists idx_food_bag_images_bag on public.food_bag_images(food_bag_id);
create index if not exists idx_orders_customer on public.orders(customer_id, created_at desc);
create index if not exists idx_orders_business on public.orders(business_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_pin on public.orders(pickup_pin);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);
create index if not exists idx_reviews_business on public.reviews(business_id, created_at desc);
create index if not exists idx_reviews_community on public.reviews(shared_to_community, created_at desc);
create index if not exists idx_favourites_customer on public.favourites(customer_id);
create index if not exists idx_discounts_active on public.discounts(is_active, code);

-- =============================================================================
-- updated_at triggers
-- =============================================================================
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_customer_profiles_updated_at before update on public.customer_profiles for each row execute function public.set_updated_at();
create trigger trg_merchant_profiles_updated_at before update on public.merchant_profiles for each row execute function public.set_updated_at();
create trigger trg_food_businesses_updated_at before update on public.food_businesses for each row execute function public.set_updated_at();
create trigger trg_food_bags_updated_at before update on public.food_bags for each row execute function public.set_updated_at();
create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
create trigger trg_payments_updated_at before update on public.payments for each row execute function public.set_updated_at();
create trigger trg_discounts_updated_at before update on public.discounts for each row execute function public.set_updated_at();
create trigger trg_platform_settings_updated_at before update on public.platform_settings for each row execute function public.set_updated_at();

-- =============================================================================
-- Zero-Stock Shield Database Trigger
-- Automatically sets is_active = false when stock hits 0, and re-lists when restocked
-- =============================================================================
create or replace function public.enforce_zero_stock_shield()
returns trigger
language plpgsql
as $$
declare
  shield_enabled boolean;
begin
  select auto_zero_stock_shield into shield_enabled
  from public.food_businesses
  where id = new.business_id;

  if coalesce(shield_enabled, true) then
    if new.stock_qty = 0 then
      new.is_active := false;
    elsif tg_op = 'UPDATE' and old.stock_qty = 0 and new.stock_qty > 0 then
      new.is_active := true;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_food_bags_zero_stock on public.food_bags;
create trigger trg_food_bags_zero_stock
  before insert or update on public.food_bags
  for each row execute function public.enforce_zero_stock_shield();

-- =============================================================================
-- Auth User Sync Trigger (creates profiles + role sub-profile on signup)
-- Security note: NEVER allow self-signup to become 'admin'.
-- =============================================================================
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role public.user_role := 'customer';
  user_city text;
  user_name text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'customer');
  if requested_role = 'merchant' then
    safe_role := 'merchant';
  end if;

  user_city := coalesce(nullif(new.raw_user_meta_data->>'city', ''), 'Nicosia');
  user_name := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, email, full_name, phone, city, role)
  values (new.id, new.email, user_name, new.raw_user_meta_data->>'phone', user_city, safe_role)
  on conflict (id) do nothing;

  if safe_role = 'customer' then
    insert into public.customer_profiles (profile_id) values (new.id) on conflict (profile_id) do nothing;
  elsif safe_role = 'merchant' then
    insert into public.merchant_profiles (profile_id, vat_number, kyc_status)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'vat_number', ''), 'PENDING'), 'pending')
    on conflict (profile_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
