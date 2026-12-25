# CheapBytes Cyprus — Native Mobile Application

Standalone **React Native + Expo + TypeScript + Expo Router + Supabase** mobile application recreating **CheapBytes Cyprus** across all three user roles: **Customer**, **Merchant**, and **Administrator**.

> **Note:** Built purely with native React Native components and `StyleSheet.create`. No React DOM, Vite, HTML elements, or WebView wrappers are used inside `cheapbytes-mobile/`.

## Architecture

```text
cheapbytes-mobile/
├── app/
│   ├── _layout.tsx                # Root Expo Router stack, AuthProvider & CartProvider
│   ├── index.tsx                  # Branded splash screen & role-based routing
│   ├── (auth)/                    # Onboarding, login, register (customer & merchant), merchant/admin login, forgot password
│   ├── (customer)/                # 16 native customer screens (Explore, Search, Bag Details, Map, Cart, Checkout, QR Pass, Orders, Notifications, Community, Profile, Settings, Help)
│   ├── (merchant)/                # 13 native merchant screens (Dashboard, Business Profile, Add/Edit Bag, Inventory, Listings, Orders, Order Details, QR Scanner, Collection Confirm, Reports, Revenue, Settings)
│   └── (admin)/                   # 10 native admin screens (Overview, Customers, Merchants, KYC Verification, Bags, Orders, Discounts, Payments, Statistics, Settings)
├── components/ui.tsx              # Reusable Mediterranean Sun & Soil Surplus UI kit
├── constants/theme.ts             # Exact brand colors (#fdf9f2, #426650, #9d4400, #f5eac0), spacing, shadows, typography
├── features/
│   ├── authentication/            # Supabase AuthContext + role lookup + EN/EL language sync
│   └── orders/                    # Persistent AsyncStorage CartContext with single-store guard
├── lib/supabase.ts                # Supabase client using ExpoSecureStoreAdapter
├── services/                      # Marketplace API, Storage/ImagePicker, Location, Notifications
├── supabase/migrations/           # PostgreSQL schema (17 tables), RLS + Storage + RPCs, and seed data
├── types/database.ts              # Shared TypeScript database interfaces
└── utils/                         # Pure commerce math (25/75 cut, Cyprus 5%/19% VAT, Zero-Stock Shield), Zod validators, EN/EL i18n
```

## Supabase Setup

1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** and run the migrations **in exact order**:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_storage_rpc.sql`
   3. `supabase/migrations/0003_seed_categories_discounts.sql`
3. Promote an existing signed-up user to Administrator by inserting their `auth.users.id` into `public.admin_roles` and updating `public.profiles.role = 'admin'`:
   ```sql
   INSERT INTO public.admin_roles (profile_id, permissions)
   VALUES ('<USER_UUID>', ARRAY['all']);

   UPDATE public.profiles SET role = 'admin' WHERE id = '<USER_UUID>';
   ```
4. Confirm the 4 Storage buckets were created (`food-bag-images`, `avatars`, `review-photos`, and private `merchant-kyc`).

## Environment Variables

Copy `.env.example` to `.env` inside `cheapbytes-mobile/`:

```bash
cp .env.example .env
```

Fill in:
- `EXPO_PUBLIC_SUPABASE_URL` — your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — your Supabase **anon / public** key
- `EXPO_PUBLIC_EAS_PROJECT_ID` — *(optional)* required only for remote Expo Push Notifications in EAS builds

**Security:** Never place `SUPABASE_SERVICE_ROLE_KEY`, Stripe secret keys, or private credentials in this mobile app.

## Running Locally

```bash
cd cheapbytes-mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** on iOS/Android, or press `i` / `a` to launch a local simulator.

## Expo Go vs. EAS Development Build

| Feature | Expo Go | EAS Development Build |
| --- | --- | --- |
| Auth, Catalog, Cart, Checkout, Orders | Supported | Supported |
| QR Pass Generation (`react-native-qrcode-svg`) | Supported | Supported |
| Image Picker & Supabase Storage Upload | Supported | Supported |
| Local Pickup Reminder Notifications | Supported | Supported |
| QR Camera Scanner (`expo-camera`) | Supported on physical device | Full support |
| Native Maps (`react-native-maps`) | Apple Maps (iOS) / preview | Requires Android Google Maps API key in `app.json` |
| Remote Push Notifications (FCM / APNs) | Not supported on Expo Go SDK 53+ | Supported via EAS Project ID |
| Stripe Card / Apple Pay Capture | Use Supabase Edge Function | Use Stripe RN SDK + server-side Edge Function |

## Key Business Rules Preserved

- **25% / 75% Commission Split:** Calculated on net food subtotal only; the eco-courier delivery fee (€2.20 default) is excluded from the platform cut.
- **Cyprus VAT Extraction:** 5% reduced food VAT and 19% standard courier VAT extracted transparently from gross totals.
- **Zero-Stock Shield:** PostgreSQL trigger and client utility automatically deactivate listings when stock hits `0`.
- **Atomic Transactions:** `create_order_atomic` and `confirm_collection_atomic` PostgreSQL RPCs prevent overselling and duplicate collections.
- **Bilingual Support:** English (CY) and Greek (`Ελληνικά`) toggle synced to `profiles.preferred_language`.
