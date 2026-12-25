---
name: Mediterranean Sun & Soil Surplus
colors:
  surface: '#fdf9f2'
  surface-dim: '#ded9d3'
  surface-bright: '#fdf9f2'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3ec'
  surface-container: '#f2ede7'
  surface-container-high: '#ece8e1'
  surface-container-highest: '#e6e2db'
  on-surface: '#1c1c18'
  on-surface-variant: '#414843'
  inverse-surface: '#32302c'
  inverse-on-surface: '#f5f0e9'
  outline: '#727973'
  outline-variant: '#c1c8c1'
  surface-tint: '#426650'
  primary: '#426650'
  on-primary: '#ffffff'
  primary-container: '#84aa91'
  on-primary-container: '#1b3f2b'
  inverse-primary: '#a8d0b5'
  secondary: '#9d4400'
  on-secondary: '#ffffff'
  secondary-container: '#fe8032'
  on-secondary-container: '#632800'
  tertiary: '#8e4d2a'
  on-tertiary: '#ffffff'
  tertiary-container: '#dd8e65'
  on-tertiary-container: '#5e2806'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#c4ecd0'
  primary-fixed-dim: '#a8d0b5'
  on-primary-fixed: '#002111'
  on-primary-fixed-variant: '#2b4e3a'
  secondary-fixed: '#ffdbca'
  secondary-fixed-dim: '#ffb690'
  on-secondary-fixed: '#331100'
  on-secondary-fixed-variant: '#783200'
  tertiary-fixed: '#ffdbcb'
  tertiary-fixed-dim: '#ffb691'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#713714'
  background: '#fdf9f2'
  on-background: '#1c1c18'
  surface-variant: '#e6e2db'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 34px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '700'
    lineHeight: 18px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '800'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-sm: 0.75rem
  margin: 1rem
  margin-lg: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

The design system embodies a warm, tactile Mediterranean marketplace ethos grounded in ecological responsibility and daily culinary discovery. Geared toward urban foodies, budget-conscious students, young professionals, and eco-minded residents across Cyprus (Nicosia, Limassol, Larnaca, Paphos), the aesthetic avoids clinical tech conventions in favor of artisanal warmth, organic harmony, and urgency driven by real savings.

The visual style blends **Organic Tactility** with **Warm Mediterranean Modernism**:
- Deep connections to nature through hand-drawn botanical accents and sun-ripened earth tones.
- High-contrast, tactile callouts that make rescuing surplus food an urgent yet joyful daily habit.
- Uncluttered, breezy card architectures reminiscent of sunlit island markets, featuring airy white-linen surfaces overlaid against warm golden-cream canvases.

## Colors

The palette directly honors the Cyprus landscape—sun-drenched limestone, terracotta pottery, citrus groves, and native palm fronds.

- **Primary (`#84AA91` - Sage Green):** Used for primary top app navigation bars, active tab icons, healthy/fresh category badges, organic indicators, and confirmed rescue milestones.
- **Secondary (`#CD5C08` - Burnt Orange):** The primary conversion engine. Reserved for high-urgency call-to-actions ("Reserve Mystery Bag", "Collect Now"), striking discount tags (`-50%`, `-70%`), and low-stock alerts.
- **Tertiary (`#C87D55` - Terracotta):** Supports secondary contextual metadata: bakery/pastry taxonomy tags, pickup time countdown chips, and warm secondary micro-copy accents.
- **Neutral Deep Espresso (`#23221E`):** Primary text and icon color, replacing harsh pitch-black with a dense roasted-bean tone for high legibility over cream surfaces.
- **Canvas & Surface System:** 
  - Application background: Warm soft creamy linen (`#FAF4E4`) transitioning down to `#F5E8B7` in ambient header glows.
  - Card & sheet surfaces: Pure crisp cream/white (`#FFFDF8` to `#FFFFFF`) with subtle warm borders to maintain separation.

## Typography

The design system relies on **Plus Jakarta Sans** throughout all interfaces. Its wide geometric stance, open apertures, and friendly rounded terminals evoke modern hospitality without compromising dense mobile utility.

- **Headlines:** Set bold (`700`) to extra-bold (`800`) to deliver instant marketplace clarity. Numerical values (discount percentages, Euro amounts) leverage tabular figures where possible to guarantee vertical baseline consistency.
- **Body:** Set at regular (`400`) weight in `#23221E` with generous line-heights to support effortless scanning under bright Cyprus sunlight.
- **Badges & Labels:** Uppercase tracking (`+0.04em`) reserved strictly for `label-sm` elements such as city location chips (`NICOSIA`, `LIMASSOL`), distance counters, and dietary flags (`VEGAN`, `SURPLUS BAKERY`).

## Layout & Spacing

A 4-column mobile fluid layout built strictly upon an 8pt base grid ensures seamless responsiveness across compact screens (360px) to larger form factors (430px+).

- **Margins & Gutters:** Global screen margin is `1rem` (16px) on mobile views, expanding to `1.5rem` on tablet/desktop previews. Horizontal card gutters between dual-column product listings stay locked at `0.75rem` (12px).
- **Rhythm:** Internal card paddings use `space-md` (16px) for spacious discovery feeds and `space-sm` (8px) for compact nested horizontal carousels.

## Elevation & Depth

Visual hierarchy uses warm, diffuse atmospheric layering instead of cold synthetic shadows:

- **Level 0 (Backdrop):** Soft cream canvas (`#FAF4E4`) representing the natural physical base.
- **Level 1 (Cards & Lists):** Crisp `#FFFDF8` surfaces elevated with ultra-diffuse amber-tinted ambient shadows (`box-shadow: 0 4px 16px -2px rgba(100, 70, 30, 0.06)`), outlined with a crisp `1px` translucent border (`rgba(35, 34, 30, 0.05)`).
- **Level 2 (Modals, Sticky Floating Footers & Cart CTAs):** Elevated with `box-shadow: 0 12px 32px -4px rgba(100, 70, 30, 0.12)` to emphasize physical lift above the feed.
- **Botanical Watermark Overlays:** Low-opacity (`8%`) vector silhouettes of the CheapBytes palm branch applied to section transitions and empty state containers.

## Shapes

The shape vocabulary emphasizes friendliness, organic nature, and tactile comfort:

- **Cards & Sheets:** Master containers and store listing cards utilize generous `1.5rem` (`rounded-2xl` / 24px) corners to evoke modern, approachable softness.
- **Interactive Badges & CTAs:** Primary call-to-action buttons, discount chips, pickup window timers, and city selector chips use full pill geometry (`9999px`).
- **Media Containers:** Merchant product imagery uses matched `rounded-xl` corners nested cleanly inside the host card frame with uniform `8px` internal padding.

## Components

### Buttons & Interactive CTAs
- **Primary Action (Burnt Orange):** Full pill (`rounded-full`), `#CD5C08` background with `#FFFFFF` label-lg text. Active state darkens to `#B54E04`. Used exclusively for "Reserve Bag", "Pay €X.XX", and final confirmations.
- **Secondary Action (Sage Green):** `#84AA91` background with white text, or 1.5px solid `#84AA91` outline over cream surface for secondary filters and navigation bookmarks.
- **Tertiary / Subtle Action:** `#FFFDF8` background with Terracotta (`#C87D55`) border and text.

### Discount & Savings Badges
- **Percentage Off Tag:** Pill-shaped badge anchored to top-left of merchant card image. `#CD5C08` background with stark white bold text (`-50%`, `-70%`).
- **Price Display Pairing:** Current price highlighted in large headline weight (`€3.99`) followed by the strikethrough original value in muted espresso tone (`€8.50`).

### Pickup Window Chips
- Horizontal pill badge featuring a terracotta clock glyph, pickup duration (`Today 18:30 - 19:15`), and location distance (`1.2 km • Limassol`). Background is rendered in light terracotta wash (`rgba(200, 125, 85, 0.12)`) with `#C87D55` typography.

### Environmental Impact Counters
- **Eco Metrics Bar:** Top-of-profile and post-checkout widget tracking cumulative impact. Features dual circular progress metrics or summary pill blocks:
  - Food Rescued: Sage green badge icon displaying `24.5 kg food saved`.
  - Carbon Offset: Terracotta branch icon displaying `49 kg CO₂e avoided`.

### City Filter Selector
- Horizontal sliding list of pill buttons for Cyprus cities: All, Nicosia (Lefkosia), Limassol (Lemesos), Larnaca, Paphos. Active state transitions to `#84AA91` fill with crisp white text.

### Mystery Bag Food Cards
- Elevated card (`#FFFFFF`) with top-half image container, floating discount badge, store logo thumbnail, store title, bag type ("Surplus Bakery Bag"), remaining bag countdown (`2 left`), and prominent Burnt Orange reserve trigger.