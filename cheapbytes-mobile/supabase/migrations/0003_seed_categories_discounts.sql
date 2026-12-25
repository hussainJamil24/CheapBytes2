-- =============================================================================
-- CheapBytes Cyprus — Initial Reference Seed Data
-- Migration: 0003_seed_categories_discounts.sql
-- =============================================================================

insert into public.categories (slug, name_en, name_el, icon_name, min_discount_pct, max_discount_pct, sort_order)
values
  ('bakery', 'Bakery', 'Φούρνος', 'basket-outline', 60, 80, 1),
  ('tavern', 'Tavern & Meze', 'Ταβέρνα & Μεζές', 'restaurant-outline', 55, 75, 2),
  ('cafe', 'Café & Pastry', 'Καφέ & Ζαχαροπλαστείο', 'cafe-outline', 50, 75, 3),
  ('deli', 'Deli & Cheese', 'Deli & Τυροκομικά', 'nutrition-outline', 50, 65, 4),
  ('flash', 'Flash Rescue', 'Flash Διάσωση', 'flash-outline', 70, 85, 5)
on conflict (slug) do nothing;

insert into public.discounts (code, title, description, discount_type, value, min_order_eur, max_discount_pct, is_active)
values
  ('NICOSIA10', 'Old Town Nicosia Welcome', '10% extra off your first evening pickup in Nicosia.', 'percentage', 10, 4.00, 85, true),
  ('ZERO2EUR', 'Zero-Waste €2 Voucher', '€2.00 instant credit on orders over €8.00.', 'fixed_eur', 2.00, 8.00, null, true),
  (null, 'Cyprus Urban Bakery Floor', 'Standard minimum surplus discount for urban Cyprus bakeries.', 'policy_floor', 60, 0, 80, true)
on conflict (code) do nothing;
