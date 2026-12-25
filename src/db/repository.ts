import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  communityComments,
  communityPosts,
  discountPolicies,
  favorites,
  listings,
  merchants,
  notifications,
  orders,
  payoutBatches,
  platformSettings,
  reviews,
  users,
  type ListingPhoto,
  type HaulItemReveal,
  type OrderItemSummary,
  type OrderAuditMeta,
} from './schema.ts';
import { PHOTOS } from '../data/media.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error [${context}]:`, error);
  throw new Error('Service temporarily unable to process this request. Please try again.', {
    cause: error,
  });
}

export async function ensureSeededIfEmpty(): Promise<void> {
  try {
    const existing = await db.select({ id: merchants.id }).from(merchants).limit(1);
    if (existing.length > 0) return;

    // Seed sample rescuer accounts (non-secret showcase directory profiles)
    await db
      .insert(users)
      .values([
        {
          uid: 'seed-elena-cy',
          email: 'elena.m@example.cy',
          fullName: 'Elena Michaelides',
          phone: '+357 99 123456',
          city: 'Nicosia',
          role: 'customer',
          segment: 'VIP Rescuer',
          avatarUrl: PHOTOS.avatarElena,
          tierLabel: 'Emerald Guardian',
          tierLevel: 3,
          rescuerPoints: 485,
          foodSavedKg: 50.9,
          co2SavedKg: 101.8,
          moneySavedEur: 194.5,
          dietaryPrefs: ['Vegetarian', 'Tree Nut Allergy'],
          status: 'active',
          joinedLabel: 'March 2024',
        },
        {
          uid: 'seed-giorgos-cy',
          email: 'giorgos.p@example.cy',
          fullName: 'Giorgos Papadopoulos',
          phone: '+357 96 442190',
          city: 'Nicosia',
          role: 'customer',
          segment: 'Frequent',
          avatarUrl: PHOTOS.avatarGiorgos,
          tierLabel: 'Olive Steward',
          tierLevel: 2,
          rescuerPoints: 340,
          foodSavedKg: 34.2,
          co2SavedKg: 68.4,
          moneySavedEur: 128.0,
          dietaryPrefs: ['Local Artisan'],
          status: 'active',
          joinedLabel: 'May 2024',
        },
        {
          uid: 'seed-maria-cy',
          email: 'maria.k@example.cy',
          fullName: 'Maria Konstantinou',
          phone: '+357 97 883210',
          city: 'Limassol',
          role: 'customer',
          segment: 'VIP Rescuer',
          avatarUrl: PHOTOS.avatarMaria,
          tierLabel: 'Emerald Guardian',
          tierLevel: 3,
          rescuerPoints: 520,
          foodSavedKg: 58.6,
          co2SavedKg: 117.2,
          moneySavedEur: 221.4,
          dietaryPrefs: ['Mediterranean', 'Low Waste'],
          status: 'active',
          joinedLabel: 'February 2024',
        },
        {
          uid: 'seed-andreas-cy',
          email: 'andreas.n@example.cy',
          fullName: 'Andreas Nicolaou',
          phone: '+357 99 610294',
          city: 'Larnaca',
          role: 'customer',
          segment: 'Student',
          avatarUrl: PHOTOS.avatarAndreas,
          tierLabel: 'Sunlit Saver',
          tierLevel: 1,
          rescuerPoints: 165,
          foodSavedKg: 14.8,
          co2SavedKg: 29.6,
          moneySavedEur: 62.5,
          dietaryPrefs: ['Budget Bundles'],
          status: 'active',
          joinedLabel: 'September 2024',
        },
      ])
      .onConflictDoNothing();

    const insertedMerchants = await db
      .insert(merchants)
      .values([
        {
          slug: 'zorbas-ledras',
          name: 'Zorbas Bakeries',
          branch: 'Ledras Branch',
          city: 'Nicosia',
          district: 'Old Town Nicosia',
          address: 'Ledra St 142, Nicosia 1011',
          vatNumber: 'CY10293848L',
          category: 'Bakery',
          rating: 4.9,
          reviewCount: 340,
          onTimeRate: 99.2,
          isOperational: true,
          pickupWindowStart: '19:30',
          pickupWindowEnd: '21:00',
          mapX: 46,
          mapY: 26,
          distanceKm: 0.4,
          walkMin: 5,
          coverUrl: PHOTOS.zorbasWindow,
          kycStatus: 'verified',
          kycDocs: [
            {
              id: 'doc-z1',
              filename: 'Health_Sanitary_Permit_2025.pdf',
              docType: 'EU 852/2004 Food Hygiene',
              uploadedAt: '12 Jan 2025',
              verified: true,
              summary: 'Grade A sanitary inspection cleared by Nicosia Municipality Health Dept.',
            },
            {
              id: 'doc-z2',
              filename: 'Cyprus_RoC_VAT_CY10293848L.pdf',
              docType: 'RoC VAT Registration',
              uploadedAt: '12 Jan 2025',
              verified: true,
              summary: 'Active Cyprus Department of Registrar certificate & SEPA IBAN confirmed.',
            },
          ],
          appliedLabel: 'Verified Partner • Since Jan 2024',
          monthlyGmv: 4280.5,
          bagsRescued: 412,
          foodOffsetKg: 988,
          autoZeroStockShield: true,
          parkingNote: "Parking available at D'Avila Bastion (3 min walk)",
        },
        {
          slug: 'to-kypriako-eleftheria',
          name: 'To Kypriako Mezedopoleio',
          branch: 'Eleftheria Sq',
          city: 'Nicosia',
          district: 'Eleftheria Square',
          address: 'Plateia Eleftherias 18, Nicosia 1060',
          vatNumber: 'CY20491823T',
          category: 'Tavern',
          rating: 4.8,
          reviewCount: 198,
          onTimeRate: 98.4,
          isOperational: true,
          pickupWindowStart: '15:00',
          pickupWindowEnd: '16:30',
          mapX: 64,
          mapY: 48,
          distanceKm: 0.8,
          walkMin: 10,
          coverUrl: PHOTOS.tavernInterior,
          kycStatus: 'verified',
          kycDocs: [
            {
              id: 'doc-k1',
              filename: 'Nicosia_Tavern_Hygiene_2025.pdf',
              docType: 'Food Hygiene Certificate',
              uploadedAt: '04 Feb 2025',
              verified: true,
              summary: 'Cold-chain & hot-hold temperature audit verified.',
            },
          ],
          appliedLabel: 'Verified Partner • Since Mar 2024',
          monthlyGmv: 1620.0,
          bagsRescued: 184,
          foodOffsetKg: 423,
          autoZeroStockShield: true,
          parkingNote: 'Omirou Ave underground garage directly below square',
        },
        {
          slug: 'paul-cyprus-makariou',
          name: 'Paul Cyprus',
          branch: 'Makariou & Engomi',
          city: 'Nicosia',
          district: 'Makariou Ave',
          address: 'Arch. Makariou III Ave 44, Nicosia 1065',
          vatNumber: 'CY11849201K',
          category: 'Cafe',
          rating: 4.9,
          reviewCount: 264,
          onTimeRate: 99.6,
          isOperational: true,
          pickupWindowStart: '18:30',
          pickupWindowEnd: '20:00',
          mapX: 74,
          mapY: 66,
          distanceKm: 1.1,
          walkMin: 13,
          coverUrl: PHOTOS.paulCroissants,
          kycStatus: 'verified',
          kycDocs: [
            {
              id: 'doc-p1',
              filename: 'Paul_CY_HACCP_2025.pdf',
              docType: 'HACCP Compliance',
              uploadedAt: '19 Jan 2025',
              verified: true,
              summary: 'French boulangerie ISO-22000 & Cyprus food safety verified.',
            },
          ],
          appliedLabel: 'Verified Partner • Since Feb 2024',
          monthlyGmv: 2140.0,
          bagsRescued: 312,
          foodOffsetKg: 610,
          autoZeroStockShield: true,
          parkingNote: '15-min pickup bay on Stasikratous side street',
        },
        {
          slug: 'maratheftiko-deli-limassol',
          name: 'Maratheftiko Deli & Fromagerie',
          branch: 'Limassol Marina',
          city: 'Limassol',
          district: 'Lemesos Marina',
          address: 'Limassol Marina Promenade 9, Limassol 3601',
          vatNumber: 'CY39102941P',
          category: 'Deli',
          rating: 4.7,
          reviewCount: 152,
          onTimeRate: 100.0,
          isOperational: true,
          pickupWindowStart: '20:00',
          pickupWindowEnd: '21:30',
          mapX: 25,
          mapY: 42,
          distanceKm: 1.4,
          walkMin: 16,
          coverUrl: PHOTOS.deliShelfLimassol,
          kycStatus: 'verified',
          kycDocs: [
            {
              id: 'doc-m1',
              filename: 'Dairy_ColdChain_Cert_2025.pdf',
              docType: 'PDO Halloumi & Dairy Permit',
              uploadedAt: '28 Jan 2025',
              verified: true,
              summary: 'Refrigerated deli counter certified for aged sheep & goat cheeses.',
            },
          ],
          appliedLabel: 'Verified Partner • Since Apr 2024',
          monthlyGmv: 1480.0,
          bagsRescued: 162,
          foodOffsetKg: 356,
          autoZeroStockShield: true,
          parkingNote: 'Limassol Marina multi-storey parking (first 30m free)',
        },
        {
          slug: 'woodman-bakery-limassol',
          name: 'Woodman Artisan Bakery',
          branch: 'Old Port',
          city: 'Limassol',
          district: 'Old Port',
          address: 'Agyras St 27, Limassol 3042',
          vatNumber: 'CY44201955W',
          category: 'Bakery',
          rating: 4.8,
          reviewCount: 118,
          onTimeRate: 97.9,
          isOperational: true,
          pickupWindowStart: '19:00',
          pickupWindowEnd: '20:30',
          mapX: 34,
          mapY: 72,
          distanceKm: 0.9,
          walkMin: 11,
          coverUrl: PHOTOS.limassolMarinaHub,
          kycStatus: 'pending',
          kycDocs: [
            {
              id: 'doc-w1',
              filename: 'Woodman_Sanitary_Renewal_2025.pdf',
              docType: 'Sanitary Permit Renewal',
              uploadedAt: 'Yesterday at 16:40',
              verified: false,
              summary: 'Wood-fired oven kitchen permit uploaded for Limassol Old Port branch.',
            },
            {
              id: 'doc-w2',
              filename: 'Cyprus_RoC_VAT_CY44201955W.pdf',
              docType: 'RoC VAT Registration',
              uploadedAt: 'Yesterday at 16:42',
              verified: true,
              summary: 'Tax ID verified against Cyprus VAT registry.',
            },
          ],
          appliedLabel: 'Applied: Yesterday at 16:40',
          monthlyGmv: 640.0,
          bagsRescued: 92,
          foodOffsetKg: 198,
          autoZeroStockShield: true,
          parkingNote: 'Municipal lot next to Limassol Castle',
        },
        {
          slug: 'larnaca-seaside-artisans',
          name: 'Larnaca Seaside Artisans',
          branch: 'Finikoudes Promenade',
          city: 'Larnaca',
          district: 'Finikoudes',
          address: 'Athinon Ave 52, Larnaca 6022',
          vatNumber: 'CY51829304S',
          category: 'Bakery',
          rating: 4.9,
          reviewCount: 44,
          onTimeRate: 99.0,
          isOperational: true,
          pickupWindowStart: '19:15',
          pickupWindowEnd: '20:45',
          mapX: 82,
          mapY: 36,
          distanceKm: 0.6,
          walkMin: 7,
          coverUrl: PHOTOS.larnacaSeaside,
          kycStatus: 'pending',
          kycDocs: [
            {
              id: 'doc-l1',
              filename: 'Health_Sanitary_Permit_2025.pdf',
              docType: 'EU 852/2004 Food Hygiene',
              uploadedAt: 'Today at 09:14 AM',
              verified: false,
              summary: 'Larnaca Municipality Grade A bakery hygiene permit awaiting admin sign-off.',
            },
            {
              id: 'doc-l2',
              filename: 'Cyprus_RoC_VAT_Reg.pdf',
              docType: 'RoC VAT Registration',
              uploadedAt: 'Today at 09:14 AM',
              verified: false,
              summary: 'Registrar of Companies certificate HE-419822 + Bank of Cyprus IBAN.',
            },
          ],
          appliedLabel: 'Applied: Today at 09:14 AM',
          monthlyGmv: 320.0,
          bagsRescued: 41,
          foodOffsetKg: 94,
          autoZeroStockShield: true,
          parkingNote: 'Finikoudes seafront metered bays',
        },
        {
          slug: 'paphos-harbour-oven',
          name: 'Kato Paphos Stone Oven',
          branch: 'Harbour Walk',
          city: 'Paphos',
          district: 'Kato Paphos',
          address: 'Poseidonos Ave 14, Paphos 8042',
          vatNumber: 'CY60281934H',
          category: 'Bakery',
          rating: 4.8,
          reviewCount: 96,
          onTimeRate: 98.7,
          isOperational: true,
          pickupWindowStart: '18:45',
          pickupWindowEnd: '20:15',
          mapX: 16,
          mapY: 62,
          distanceKm: 1.2,
          walkMin: 14,
          coverUrl: PHOTOS.nicosiaOldTownHub,
          kycStatus: 'verified',
          kycDocs: [
            {
              id: 'doc-ph1',
              filename: 'Paphos_Hygiene_Permit_2025.pdf',
              docType: 'Food Hygiene Certificate',
              uploadedAt: '02 Feb 2025',
              verified: true,
              summary: 'Traditional village oven certified clean.',
            },
          ],
          appliedLabel: 'Verified Partner • Since Jun 2024',
          monthlyGmv: 920.0,
          bagsRescued: 118,
          foodOffsetKg: 268,
          autoZeroStockShield: true,
          parkingNote: 'Harbour Castle public car park',
        },
      ])
      .onConflictDoNothing()
      .returning();

    const allMerchants =
      insertedMerchants.length > 0
        ? insertedMerchants
        : await db.select().from(merchants).orderBy(asc(merchants.id));

    const bySlug = new Map(allMerchants.map((m) => [m.slug, m]));
    const zorbas = bySlug.get('zorbas-ledras') ?? allMerchants[0];
    const kypriako = bySlug.get('to-kypriako-eleftheria') ?? allMerchants[0];
    const paul = bySlug.get('paul-cyprus-makariou') ?? allMerchants[0];
    const deli = bySlug.get('maratheftiko-deli-limassol') ?? allMerchants[0];
    const woodman = bySlug.get('woodman-bakery-limassol') ?? allMerchants[0];
    const larnaca = bySlug.get('larnaca-seaside-artisans') ?? allMerchants[0];
    const paphos = bySlug.get('paphos-harbour-oven') ?? allMerchants[0];

    await db.insert(listings).values([
      {
        merchantId: zorbas.id,
        title: 'Daily Bake Surplus Bag',
        titleEl: 'Τσάντα Ημέρας Φούρνου',
        description:
          'Every evening our Ledras ovens pack warm artisan sourdough, sesame koulouri, flaky spanakopita, and traditional Cypriot tahinopita worth at least €15.00 retail value.',
        kind: 'mystery_bag',
        category: 'Bakery',
        retailPrice: 15.0,
        salePrice: 4.5,
        discountPct: 70,
        stockQty: 3,
        initialStockQty: 10,
        isActive: true,
        isFeatured: true,
        pickupDateLabel: 'Today',
        pickupWindow: '19:30 – 21:00',
        startsInLabel: 'Starts in 1h 45m',
        foodWeightKg: 2.1,
        co2OffsetKg: 4.2,
        likelyItems: [
          'Sourdough Crust Loaf',
          'Spanakopita & Tiropita',
          'Morning Croissants',
          'Tahini Pie (Tahiniopita)',
        ],
        allergens: ['Gluten', 'Sesame', 'Dairy'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'zp1', url: PHOTOS.zorbasSpread, alt: 'Zorbas sunlit bakery spread', isCover: true },
          { id: 'zp2', url: PHOTOS.bakeryCounterBrownBags, alt: 'Packed rustic paper bags', isCover: false },
          { id: 'zp3', url: PHOTOS.spanakopitaTriangle, alt: 'Warm spanakopita pastry', isCover: false },
          { id: 'zp4', url: PHOTOS.breadBrownPkg, alt: 'Fresh baked Cypriot bread', isCover: false },
        ],
        shelfCode: 'A-1',
        rating: 4.9,
        reviewCount: 184,
      },
      {
        merchantId: kypriako.id,
        title: 'Mediterranean Lunch Box',
        titleEl: 'Μεσογειακό Κουτί Μεσημεριανού',
        description:
          'Generous tavern surplus box packed freshly after lunch service with grilled halloumi, lemon potatoes, village salad, tahini dip, and warm pita bread.',
        kind: 'mystery_bag',
        category: 'Tavern',
        retailPrice: 16.5,
        salePrice: 5.5,
        discountPct: 67,
        stockQty: 2,
        initialStockQty: 8,
        isActive: true,
        isFeatured: true,
        pickupDateLabel: 'Today',
        pickupWindow: '15:00 – 16:30',
        startsInLabel: 'Open now',
        foodWeightKg: 2.0,
        co2OffsetKg: 4.0,
        likelyItems: [
          'Grilled Halloumi & Pita',
          'Oregano Lemon Potatoes',
          'Village Salad Box',
          'Sheftalia or Veggie Dolmades',
        ],
        allergens: ['Dairy', 'Sesame', 'Gluten'],
        dietaryTags: ['High Protein'],
        photos: [
          { id: 'kp1', url: PHOTOS.mezeBanquetBox, alt: 'Cypriot meze banquet box', isCover: true },
          { id: 'kp2', url: PHOTOS.medLunchBoxes, alt: 'Mediterranean grain & halloumi lunch boxes', isCover: false },
          { id: 'kp3', url: PHOTOS.mezzeAssortment, alt: 'Mezze assortment dips and sides', isCover: false },
        ],
        shelfCode: 'B-2',
        rating: 4.8,
        reviewCount: 129,
      },
      {
        merchantId: paul.id,
        title: 'Viennoiserie Mystery Bag',
        titleEl: 'Τσάντα Γαλλικών Κρουασάν',
        description:
          'Flaky golden butter croissants, pain au chocolat, braided brioche, and rustic baguette slices baked this morning on Makariou Avenue.',
        kind: 'mystery_bag',
        category: 'Cafe',
        retailPrice: 18.0,
        salePrice: 5.4,
        discountPct: 70,
        stockQty: 4,
        initialStockQty: 9,
        isActive: true,
        isFeatured: true,
        pickupDateLabel: 'Today',
        pickupWindow: '18:30 – 20:00',
        startsInLabel: 'Starts in 45m',
        foodWeightKg: 1.6,
        co2OffsetKg: 3.4,
        likelyItems: [
          'All-Butter Croissants (x2)',
          'Pain au Chocolat',
          'Artisan Baguette',
          'Fruit Escargot or Brioche',
        ],
        allergens: ['Gluten', 'Dairy', 'Eggs'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'pp1', url: PHOTOS.paulCroissants, alt: 'Paul Cyprus flaky French pastries', isCover: true },
          { id: 'pp2', url: PHOTOS.sourdoughKoulouri, alt: 'Rustic morning bake', isCover: false },
        ],
        shelfCode: 'C-1',
        rating: 4.9,
        reviewCount: 162,
      },
      {
        merchantId: deli.id,
        title: 'Halloumi & Olive Mezze Board',
        titleEl: 'Πιατέλα Χαλούμι & Ελιές',
        description:
          'Curated surplus selection of aged sheep PDO halloumi with dried mint, fresh anari, Kalamata olives, and crispy carob rusks.',
        kind: 'mystery_bag',
        category: 'Deli',
        retailPrice: 14.0,
        salePrice: 4.9,
        discountPct: 65,
        stockQty: 3,
        initialStockQty: 6,
        isActive: true,
        isFeatured: true,
        pickupDateLabel: 'Today',
        pickupWindow: '20:00 – 21:30',
        startsInLabel: 'Starts in 2h 15m',
        foodWeightKg: 1.4,
        co2OffsetKg: 3.9,
        likelyItems: [
          'PDO Sheep Halloumi 250g',
          'Aged Anari Wedges',
          'Crushed Kalamata Olives',
          'Carob Paximadia Rusks',
        ],
        allergens: ['Dairy', 'Gluten'],
        dietaryTags: ['Vegetarian', 'Artisan PDO'],
        photos: [
          { id: 'dp1', url: PHOTOS.halloumiDeliBoard, alt: 'Cypriot halloumi and olive deli board', isCover: true },
          { id: 'dp2', url: PHOTOS.mezzeAssortment, alt: 'Deli mezze sides', isCover: false },
        ],
        shelfCode: 'D-3',
        rating: 4.7,
        reviewCount: 94,
      },
      {
        merchantId: zorbas.id,
        title: 'Olive & Halloumi Sourdough Loaf',
        titleEl: 'Προζυμένιο Ψωμί Ελιάς & Χαλουμιού',
        description:
          'Whole crusty stone-baked loaf infused with black Kalamata olives, fresh diced halloumi, and mountain mint from our afternoon batch.',
        kind: 'individual',
        category: 'Bakery',
        retailPrice: 6.8,
        salePrice: 2.4,
        discountPct: 65,
        stockQty: 5,
        initialStockQty: 12,
        isActive: true,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '19:30 – 21:00',
        startsInLabel: 'Starts in 1h 45m',
        foodWeightKg: 0.9,
        co2OffsetKg: 1.9,
        likelyItems: ['1x Whole 850g Olive & Halloumi Loaf'],
        allergens: ['Gluten', 'Dairy'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'zl1', url: PHOTOS.oliveHalloumiLoaf, alt: 'Olive and halloumi sourdough loaf', isCover: true },
          { id: 'zl2', url: PHOTOS.breadBrownPkg, alt: 'Recyclable kraft bread wrap', isCover: false },
        ],
        shelfCode: 'A-3',
        rating: 4.9,
        reviewCount: 77,
      },
      {
        merchantId: zorbas.id,
        title: 'Evening Pastry Flash Rescue',
        titleEl: 'Flash Διάσωση Σφολιατοειδών',
        description:
          'Last-hour rescue bundle of warm eliopita (olive pies), halloumopita, and cinnamon bougatsa. Strictly limited before closing.',
        kind: 'mystery_bag',
        category: 'Flash',
        retailPrice: 14.0,
        salePrice: 3.5,
        discountPct: 75,
        stockQty: 1,
        initialStockQty: 6,
        isActive: true,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '20:15 – 21:00',
        startsInLabel: 'Flash • 1 left',
        foodWeightKg: 1.8,
        co2OffsetKg: 3.6,
        likelyItems: ['Eliopita (Olive Pie)', 'Halloumopita', 'Spinach Triangle', 'Cinnamon Roll'],
        allergens: ['Gluten', 'Dairy', 'Sesame'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'zf1', url: PHOTOS.zorbasBagLinen, alt: 'Evening pastry surplus bag on linen', isCover: true },
          { id: 'zf2', url: PHOTOS.spanakopitaTriangle, alt: 'Golden spanakopita pastry', isCover: false },
        ],
        shelfCode: 'A-2',
        rating: 5.0,
        reviewCount: 61,
      },
      {
        merchantId: woodman.id,
        title: 'Old Port Rustic Bread Bundle',
        titleEl: 'Πακέτο Χωριάτικων Ψωμιών',
        description:
          'Wood-fired sesame koulouri rings, village bread, and cheese-stuffed pitas saved from Limassol Old Port afternoon shelves.',
        kind: 'mystery_bag',
        category: 'Bakery',
        retailPrice: 14.0,
        salePrice: 4.2,
        discountPct: 70,
        stockQty: 1,
        initialStockQty: 5,
        isActive: true,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '19:00 – 20:30',
        startsInLabel: '1 bag left',
        foodWeightKg: 1.9,
        co2OffsetKg: 3.7,
        likelyItems: ['Sesame Koulouri Rings', 'Village Loaf', 'Cheese Pita Wrap'],
        allergens: ['Gluten', 'Sesame', 'Dairy'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'wp1', url: PHOTOS.pitaCheeseBag, alt: 'Artisan bread and cheese pita bag', isCover: true },
        ],
        shelfCode: 'W-1',
        rating: 4.8,
        reviewCount: 53,
      },
      {
        merchantId: larnaca.id,
        title: 'Finikoudes Sunset Bakery Bag',
        titleEl: 'Τσάντα Ηλιοβασιλέματος Φοινικούδων',
        description:
          'Seaside mix of golden sourdough, tahini rolls, and savory pies curated daily along Finikoudes Promenade.',
        kind: 'mystery_bag',
        category: 'Bakery',
        retailPrice: 13.5,
        salePrice: 4.0,
        discountPct: 70,
        stockQty: 4,
        initialStockQty: 7,
        isActive: true,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '19:15 – 20:45',
        startsInLabel: 'Starts in 1h 30m',
        foodWeightKg: 1.7,
        co2OffsetKg: 3.4,
        likelyItems: ['Tahini Swirl', 'Sourdough Demi-Loaf', 'Olive Breadsticks'],
        allergens: ['Gluten', 'Sesame'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'lp1', url: PHOTOS.sourdoughKoulouri, alt: 'Finikoudes sourdough and koulouri', isCover: true },
        ],
        shelfCode: 'L-1',
        rating: 4.9,
        reviewCount: 44,
      },
      {
        merchantId: paphos.id,
        title: 'Harbour Stone-Oven Surprise',
        titleEl: 'Έκπληξη Πετρόφουρνου Πάφου',
        description:
          'Traditional Paphian sesame bread, fresh tiropita, and sweet honey-walnut slices boxed warm before sunset.',
        kind: 'mystery_bag',
        category: 'Bakery',
        retailPrice: 12.5,
        salePrice: 3.9,
        discountPct: 69,
        stockQty: 3,
        initialStockQty: 6,
        isActive: true,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '18:45 – 20:15',
        startsInLabel: 'Starts in 1h',
        foodWeightKg: 1.6,
        co2OffsetKg: 3.2,
        likelyItems: ['Paphian Sesame Bread', 'Tiropita Slices', 'Carob & Honey Bun'],
        allergens: ['Gluten', 'Dairy', 'Sesame', 'Tree Nuts'],
        dietaryTags: ['Vegetarian'],
        photos: [
          { id: 'php1', url: PHOTOS.bakeryCounterBrownBags, alt: 'Stone oven surplus paper bags', isCover: true },
        ],
        shelfCode: 'P-2',
        rating: 4.8,
        reviewCount: 68,
      },
      {
        merchantId: zorbas.id,
        title: 'Morning Sesame Koulouri 6-Pack',
        titleEl: 'Κουλούρι Θεσσαλονίκης 6άδα',
        description:
          'Crisp golden sesame bread rings—currently sold out and automatically protected by the Zero-Stock Shield.',
        kind: 'individual',
        category: 'Bakery',
        retailPrice: 5.4,
        salePrice: 1.8,
        discountPct: 67,
        stockQty: 0,
        initialStockQty: 8,
        isActive: false,
        isFeatured: false,
        pickupDateLabel: 'Today',
        pickupWindow: '19:30 – 21:00',
        startsInLabel: 'Auto-locked (0 stock)',
        foodWeightKg: 0.7,
        co2OffsetKg: 1.4,
        likelyItems: ['6x Roasted Sesame Koulouri'],
        allergens: ['Gluten', 'Sesame'],
        dietaryTags: ['Vegan', 'Vegetarian'],
        photos: [
          { id: 'zk1', url: PHOTOS.sourdoughKoulouri, alt: 'Sesame koulouri rings', isCover: true },
        ],
        shelfCode: 'A-4',
        rating: 4.8,
        reviewCount: 42,
      },
    ]);

    const allListings = await db.select().from(listings).orderBy(asc(listings.id));
    const dailyBake = allListings[0];
    const medLunch = allListings[1];
    const paulBag = allListings[2];
    const oliveLoaf = allListings[4];

    await db
      .insert(orders)
      .values([
        {
          orderCode: '#CB-7824-NIC',
          pinCode: '7824',
          userUid: 'seed-elena-cy',
          customerName: 'Elena Michaelides',
          customerCity: 'Nicosia',
          merchantId: zorbas.id,
          merchantName: zorbas.name,
          merchantBranch: zorbas.branch,
          fulfilmentType: 'pickup',
          paymentMethod: 'apple_pay',
          status: 'ready',
          subtotalEur: 4.5,
          retailTotalEur: 15.0,
          deliveryFeeEur: 0,
          totalEur: 4.5,
          savingsEur: 10.5,
          commissionRatePct: 25,
          commissionEur: 1.13,
          merchantPayoutEur: 3.37,
          vatLowEur: 0.21,
          vatStdEur: 0,
          foodKg: 2.1,
          co2Kg: 4.2,
          pickupWindow: 'Today 19:30 – 21:00',
          shelfLabel: 'Shelf A-1',
          itemsSummary: [
            {
              listingId: dailyBake.id,
              title: dailyBake.title,
              merchantName: zorbas.name,
              qty: 1,
              unitPriceEur: 4.5,
              retailPriceEur: 15.0,
              photoUrl: PHOTOS.zorbasSpread,
              foodWeightKg: 2.1,
            },
          ],
          auditMeta: {
            stripeIntentId: 'pi_3QCy7824NIC99a',
            settlementChannel: 'Stripe Connect Split (75/25)',
            cyprusVatRef: 'CY-VAT-5%-2025-7824',
            reconciled: true,
          },
          rated: false,
          timeAgoLabel: '3 min ago',
        },
        {
          orderCode: '#CB-6142-NIC',
          pinCode: '6142',
          userUid: 'seed-giorgos-cy',
          customerName: 'Giorgos Papadopoulos',
          customerCity: 'Nicosia',
          merchantId: zorbas.id,
          merchantName: zorbas.name,
          merchantBranch: zorbas.branch,
          fulfilmentType: 'pickup',
          paymentMethod: 'cash_pickup',
          status: 'packing',
          subtotalEur: 6.9,
          retailTotalEur: 21.8,
          deliveryFeeEur: 0,
          totalEur: 6.9,
          savingsEur: 14.9,
          commissionRatePct: 25,
          commissionEur: 1.73,
          merchantPayoutEur: 5.17,
          vatLowEur: 0.33,
          vatStdEur: 0,
          foodKg: 3.0,
          co2Kg: 6.1,
          pickupWindow: 'Today 19:30 – 21:00',
          shelfLabel: 'Shelf A-2',
          itemsSummary: [
            {
              listingId: dailyBake.id,
              title: dailyBake.title,
              merchantName: zorbas.name,
              qty: 1,
              unitPriceEur: 4.5,
              retailPriceEur: 15.0,
              photoUrl: PHOTOS.zorbasSpread,
              foodWeightKg: 2.1,
            },
            {
              listingId: oliveLoaf.id,
              title: oliveLoaf.title,
              merchantName: zorbas.name,
              qty: 1,
              unitPriceEur: 2.4,
              retailPriceEur: 6.8,
              photoUrl: PHOTOS.oliveHalloumiLoaf,
              foodWeightKg: 0.9,
            },
          ],
          auditMeta: {
            stripeIntentId: 'cash_reconcile_6142',
            settlementChannel: 'Cash-on-Collection (SEPA B2B 25% Offset)',
            cyprusVatRef: 'CY-VAT-5%-2025-6142',
            reconciled: false,
          },
          rated: false,
          timeAgoLabel: '8 min ago',
        },
        {
          orderCode: '#CB-5409-NIC',
          pinCode: '5409',
          userUid: 'seed-maria-cy',
          customerName: 'Maria Konstantinou',
          customerCity: 'Limassol',
          merchantId: paul.id,
          merchantName: paul.name,
          merchantBranch: paul.branch,
          fulfilmentType: 'courier',
          paymentMethod: 'card',
          status: 'confirmed',
          subtotalEur: 5.4,
          retailTotalEur: 18.0,
          deliveryFeeEur: 2.2,
          totalEur: 7.6,
          savingsEur: 12.6,
          commissionRatePct: 25,
          commissionEur: 1.35,
          merchantPayoutEur: 4.05,
          vatLowEur: 0.26,
          vatStdEur: 0.35,
          foodKg: 1.6,
          co2Kg: 3.4,
          pickupWindow: 'Today 18:30 – 20:00',
          shelfLabel: 'Courier Desk',
          itemsSummary: [
            {
              listingId: paulBag.id,
              title: paulBag.title,
              merchantName: paul.name,
              qty: 1,
              unitPriceEur: 5.4,
              retailPriceEur: 18.0,
              photoUrl: PHOTOS.paulCroissants,
              foodWeightKg: 1.6,
            },
          ],
          auditMeta: {
            stripeIntentId: 'pi_3QCy5409NIC44c',
            settlementChannel: 'Stripe Connect Split (75/25 excl. courier)',
            cyprusVatRef: 'CY-VAT-5%&19%-5409',
            reconciled: true,
            courierNote: 'Eco-Bike courier Nikos assigned (ETA 18:40)',
          },
          rated: false,
          timeAgoLabel: '11 min ago',
        },
        {
          orderCode: '#CB-4920-NIC',
          pinCode: '4920',
          userUid: 'seed-elena-cy',
          customerName: 'Elena Michaelides',
          customerCity: 'Nicosia',
          merchantId: kypriako.id,
          merchantName: kypriako.name,
          merchantBranch: kypriako.branch,
          fulfilmentType: 'pickup',
          paymentMethod: 'apple_pay',
          status: 'collected',
          subtotalEur: 11.0,
          retailTotalEur: 33.0,
          deliveryFeeEur: 0,
          totalEur: 11.0,
          savingsEur: 22.0,
          commissionRatePct: 25,
          commissionEur: 2.75,
          merchantPayoutEur: 8.25,
          vatLowEur: 0.52,
          vatStdEur: 0,
          foodKg: 4.0,
          co2Kg: 8.0,
          pickupWindow: 'Yesterday 15:00 – 16:30',
          shelfLabel: 'Counter B',
          itemsSummary: [
            {
              listingId: medLunch.id,
              title: medLunch.title,
              merchantName: kypriako.name,
              qty: 2,
              unitPriceEur: 5.5,
              retailPriceEur: 16.5,
              photoUrl: PHOTOS.mezeBanquetBox,
              foodWeightKg: 2.0,
            },
          ],
          auditMeta: {
            stripeIntentId: 'pi_3QCy4920NIC11b',
            settlementChannel: 'Stripe Connect Split (75/25)',
            cyprusVatRef: 'CY-VAT-5%-2025-4920',
            reconciled: true,
          },
          rated: false,
          timeAgoLabel: 'Yesterday',
        },
        {
          orderCode: '#CB-3815-NIC',
          pinCode: '3815',
          userUid: 'seed-andreas-cy',
          customerName: 'Andreas Nicolaou',
          customerCity: 'Larnaca',
          merchantId: zorbas.id,
          merchantName: zorbas.name,
          merchantBranch: zorbas.branch,
          fulfilmentType: 'courier',
          paymentMethod: 'cash_delivery',
          status: 'packing',
          subtotalEur: 9.0,
          retailTotalEur: 30.0,
          deliveryFeeEur: 2.2,
          totalEur: 11.2,
          savingsEur: 21.0,
          commissionRatePct: 25,
          commissionEur: 2.25,
          merchantPayoutEur: 6.75,
          vatLowEur: 0.43,
          vatStdEur: 0.35,
          foodKg: 4.2,
          co2Kg: 8.4,
          pickupWindow: 'Today 19:30 – 21:00',
          shelfLabel: 'Courier A-4',
          itemsSummary: [
            {
              listingId: dailyBake.id,
              title: dailyBake.title,
              merchantName: zorbas.name,
              qty: 2,
              unitPriceEur: 4.5,
              retailPriceEur: 15.0,
              photoUrl: PHOTOS.zorbasSpread,
              foodWeightKg: 2.1,
            },
          ],
          auditMeta: {
            stripeIntentId: 'cod_reconcile_3815',
            settlementChannel: 'Cash on Delivery (Eco-Courier Escrow)',
            cyprusVatRef: 'CY-VAT-5%&19%-3815',
            reconciled: false,
            courierNote: 'Rider collects €11.20 exact cash at door',
          },
          rated: false,
          timeAgoLabel: '18 min ago',
        },
        {
          orderCode: '#CB-3102-NIC',
          pinCode: '3102',
          userUid: 'seed-elena-cy',
          customerName: 'Elena Michaelides',
          customerCity: 'Nicosia',
          merchantId: paul.id,
          merchantName: paul.name,
          merchantBranch: paul.branch,
          fulfilmentType: 'pickup',
          paymentMethod: 'card',
          status: 'cancelled',
          subtotalEur: 5.4,
          retailTotalEur: 18.0,
          deliveryFeeEur: 0,
          totalEur: 5.4,
          savingsEur: 0,
          commissionRatePct: 25,
          commissionEur: 0,
          merchantPayoutEur: 0,
          vatLowEur: 0,
          vatStdEur: 0,
          foodKg: 0,
          co2Kg: 0,
          pickupWindow: '3 days ago • Refunded',
          shelfLabel: '—',
          itemsSummary: [
            {
              listingId: paulBag.id,
              title: paulBag.title,
              merchantName: paul.name,
              qty: 1,
              unitPriceEur: 5.4,
              retailPriceEur: 18.0,
              photoUrl: PHOTOS.paulCroissants,
              foodWeightKg: 1.6,
            },
          ],
          auditMeta: {
            stripeIntentId: 're_3QCy3102NIC00r',
            settlementChannel: 'Instant Full Refund (CheapBytes Guarantee)',
            cyprusVatRef: 'CY-VOID-3102',
            reconciled: true,
          },
          rated: false,
          timeAgoLabel: '3 days ago',
        },
      ])
      .onConflictDoNothing();

    const insertedPosts = await db
      .insert(communityPosts)
      .values([
        {
          userUid: 'seed-elena-cy',
          authorName: 'Elena Michaelides',
          authorAvatar: PHOTOS.avatarElena,
          authorBadge: 'Emerald Guardian',
          city: 'Nicosia',
          merchantId: zorbas.id,
          merchantName: 'Zorbas Bakeries • Ledras',
          title: '€4.50 Evening Bag packed with warm eliopita & giant sourdough!',
          caption:
            'Collected in under 30 seconds right at 19:35. The sesame koulouri were still crisp and the halloumi pastries fed three of us for dinner!',
          photoUrl: PHOTOS.haulSpreadDetail,
          paidEur: 4.5,
          retailValueEur: 19.4,
          foodKg: 2.4,
          co2Kg: 4.8,
          itemizedReveal: [
            { name: 'Country Sourdough Loaf', qty: '1x', estValueEur: 5.2, tag: 'Artisan' },
            { name: 'Warm Eliopita (Olive Pie)', qty: '2x', estValueEur: 4.8, tag: 'Still warm' },
            { name: 'Halloumopita Triangles', qty: '2x', estValueEur: 5.4, tag: 'PDO Cheese' },
            { name: 'Sesame Koulouri Rings', qty: '3x', estValueEur: 2.4, tag: 'Crisp' },
            { name: 'Cinnamon Tahinopita Slice', qty: '1x', estValueEur: 1.6, tag: 'Sweet' },
          ],
          likesCount: 48,
          reactions: { '🥖': 26, '🔥': 14, '🌿': 19, '😍': 11 },
          likedBy: [],
          bookmarkedBy: [],
          verifiedReply: {
            merchantName: 'Zorbas Bakeries',
            branch: 'Ledras Branch Manager',
            message:
              'Thank you so much Elena! So glad tonight’s olive pies found a happy home in Phaneromeni.',
            timeLabel: '9m ago',
          },
          timeAgoLabel: '24m ago',
        },
        {
          userUid: 'seed-giorgos-cy',
          authorName: 'Giorgos Papadopoulos',
          authorAvatar: PHOTOS.avatarGiorgos,
          authorBadge: 'Olive Steward',
          city: 'Nicosia',
          merchantId: kypriako.id,
          merchantName: 'To Kypriako • Eleftheria Sq',
          title: 'Tavern lunch rescue that easily covered dinner too',
          caption:
            'Grilled halloumi, oregano lemon potatoes, village salad, and fresh pita packed super neatly in eco kraft boxes. Zero waste and unreal flavour.',
          photoUrl: PHOTOS.haulMeze,
          paidEur: 5.5,
          retailValueEur: 18.0,
          foodKg: 2.1,
          co2Kg: 4.2,
          itemizedReveal: [
            { name: 'Grilled Halloumi & Sheftalia', qty: '1 box', estValueEur: 8.5, tag: 'Hot Hold' },
            { name: 'Oregano Lemon Potatoes', qty: '1 large', estValueEur: 4.2, tag: 'Classic' },
            { name: 'Village Salad & Tahini', qty: '1 box', estValueEur: 3.8, tag: 'Fresh' },
            { name: 'Warm Cypriot Pita', qty: '2x', estValueEur: 1.5, tag: 'Soft' },
          ],
          likesCount: 34,
          reactions: { '🔥': 18, '🌿': 12, '😋': 16 },
          likedBy: [],
          bookmarkedBy: [],
          verifiedReply: null,
          timeAgoLabel: '2h ago',
        },
        {
          userUid: 'seed-maria-cy',
          authorName: 'Maria Konstantinou',
          authorAvatar: PHOTOS.avatarMaria,
          authorBadge: 'Top Lemesos Saver',
          city: 'Limassol',
          merchantId: deli.id,
          merchantName: 'Maratheftiko Deli • Marina',
          title: 'Sunset halloumi, anari & carob rusk haul in Limassol',
          caption:
            'Brought this straight down to the Marina benches! Saved over €10 and got authentic aged sheep halloumi with wild mountain mint.',
          photoUrl: PHOTOS.haulDeli,
          paidEur: 4.9,
          retailValueEur: 15.8,
          foodKg: 1.5,
          co2Kg: 3.9,
          itemizedReveal: [
            { name: 'Aged Sheep PDO Halloumi', qty: '250g', estValueEur: 6.4, tag: 'PDO' },
            { name: 'Fresh Salted Anari', qty: '200g', estValueEur: 3.9, tag: 'Local' },
            { name: 'Kalamata Olive Tapenade', qty: '1 jar', estValueEur: 3.2, tag: 'Housemade' },
            { name: 'Carob Paximadia Rusks', qty: '1 pack', estValueEur: 2.3, tag: 'Crunchy' },
          ],
          likesCount: 61,
          reactions: { '🧀': 29, '🌿': 21, '😍': 15 },
          likedBy: [],
          bookmarkedBy: [],
          verifiedReply: null,
          timeAgoLabel: '5h ago',
        },
      ])
      .returning();

    if (insertedPosts[0]) {
      await db.insert(communityComments).values([
        {
          postId: insertedPosts[0].id,
          userUid: 'seed-giorgos-cy',
          authorName: 'Giorgos Papadopoulos',
          authorAvatar: PHOTOS.avatarGiorgos,
          isMerchant: false,
          body: 'That tahinopita alone is worth walking down Ledras St for! Reserving mine tomorrow.',
          timeAgoLabel: '16m ago',
        },
        {
          postId: insertedPosts[0].id,
          userUid: 'seed-maria-cy',
          authorName: 'Maria Konstantinou',
          authorAvatar: PHOTOS.avatarMaria,
          isMerchant: false,
          body: 'Incredible 4x value! Love how crisp everything stayed in the brown paper bags.',
          timeAgoLabel: '11m ago',
        },
      ]);
    }

    await db.insert(reviews).values([
      {
        orderCode: '#CB-2991-NIC',
        merchantId: zorbas.id,
        listingId: dailyBake.id,
        userUid: 'seed-elena-cy',
        authorName: 'Elena M., Phaneromeni',
        rating: 5,
        freshnessTag: 'Fresh out of oven',
        valueTag: 'Incredible (3x+ value)',
        hospitalityTag: 'Warm Cypriot hospitality',
        varietyTag: 'Generous variety & pastry mix',
        note: 'Saved 2 giant sourdough loaves and 4 warm cheese pies last Tuesday! Best bakery deal in Nicosia.',
        photoUrl: PHOTOS.haulZorbas,
        sharedToFeed: true,
      },
    ]);

    await db.insert(favorites).values([
      { userUid: 'seed-elena-cy', merchantId: zorbas.id, alertsEnabled: true },
      { userUid: 'seed-elena-cy', merchantId: kypriako.id, alertsEnabled: true },
      { userUid: 'seed-elena-cy', merchantId: paul.id, alertsEnabled: true },
    ]);

    await db
      .insert(discountPolicies)
      .values([
        {
          categoryKey: 'Bakery',
          label: 'Artisan Bakeries & Ovens',
          subtitle: 'Sourdough, koulouri, eliopita, tahinopita',
          minDiscountPct: 60,
          maxDiscountPct: 80,
          recommendedPct: 70,
          activeFloorPct: 60,
        },
        {
          categoryKey: 'Tavern',
          label: 'Taverns & Deli Boxes',
          subtitle: 'Meze, lunch boxes, hot-hold rescue trays',
          minDiscountPct: 50,
          maxDiscountPct: 75,
          recommendedPct: 67,
          activeFloorPct: 55,
        },
        {
          categoryKey: 'Deli',
          label: 'PDO Cheese & Fromagerie',
          subtitle: 'Halloumi, aged anari, olives, tapenade',
          minDiscountPct: 50,
          maxDiscountPct: 65,
          recommendedPct: 60,
          activeFloorPct: 50,
        },
        {
          categoryKey: 'Flash',
          label: 'Last-Hour Flash Rescue',
          subtitle: 'Auto-markdown 45 min before store closing',
          minDiscountPct: 70,
          maxDiscountPct: 85,
          recommendedPct: 75,
          activeFloorPct: 70,
        },
      ])
      .onConflictDoNothing();

    await db
      .insert(platformSettings)
      .values({
        key: 'default',
        baseCommissionPct: 25,
        strictUrbanFloor: true,
        zeroStockAutoDelist: true,
        sepaB2bReconcile: true,
        ecoCourierFeeEur: 2.2,
      })
      .onConflictDoNothing();

    await db
      .insert(payoutBatches)
      .values([
        {
          batchCode: 'BATCH-#44-OCT',
          periodLabel: '16–31 October • Bi-Weekly SEPA',
          merchantCount: 42,
          grossGmvEur: 5493.33,
          commissionEur: 1373.33,
          netPayoutEur: 4120.0,
          cashOffsetEur: 318.4,
          status: 'pending',
          dueLabel: 'Due tomorrow • 12:00 EET',
        },
        {
          batchCode: 'BATCH-#43-OCT',
          periodLabel: '01–15 October • Bi-Weekly SEPA',
          merchantCount: 40,
          grossGmvEur: 19356.67,
          commissionEur: 4839.17,
          netPayoutEur: 14517.5,
          cashOffsetEur: 892.0,
          status: 'settled',
          dueLabel: 'Settled via Bank of Cyprus SEPA',
        },
      ])
      .onConflictDoNothing();

    await db.insert(notifications).values([
      {
        userUid: 'broadcast',
        roleScope: 'customer',
        title: 'Pickup Pass #CB-7824-NIC is Ready!',
        body: 'Zorbas Bakeries (Ledras) placed your Daily Bake Surplus Bag on Shelf A-1. Collect between 19:30 – 21:00.',
        kind: 'pickup',
        isRead: false,
        timeLabel: '4m ago',
      },
      {
        userUid: 'broadcast',
        roleScope: 'customer',
        title: 'Flash Rescue: 1 bag left at -75%',
        body: 'Evening Pastry Flash Rescue dropped to €3.50 (was €14.00) just 0.4 km from Ledra Street.',
        kind: 'flash',
        isRead: false,
        timeLabel: '19m ago',
      },
      {
        userUid: 'broadcast',
        roleScope: 'customer',
        title: 'Troodos Olive Sapling Unlocked!',
        body: 'You passed 50 kg of rescued Cypriot food. Your tree will be planted in the Troodos foothills this autumn.',
        kind: 'community',
        isRead: true,
        timeLabel: 'Yesterday',
      },
      {
        userUid: 'broadcast',
        roleScope: 'merchant',
        title: 'New Order #CB-6142-NIC (Cash on Collection)',
        body: 'Giorgos Papadopoulos reserved 2 items (€6.90). Collect €6.90 cash at counter pickup.',
        kind: 'pickup',
        isRead: false,
        timeLabel: '8m ago',
      },
      {
        userUid: 'broadcast',
        roleScope: 'merchant',
        title: 'Zero-Stock Shield Activated',
        body: 'Morning Sesame Koulouri 6-Pack hit 0 stock and was auto-delisted to protect customer experience.',
        kind: 'flash',
        isRead: true,
        timeLabel: '2h ago',
      },
      {
        userUid: 'broadcast',
        roleScope: 'admin',
        title: '2 Partner KYC Applications Awaiting Review',
        body: 'Larnaca Seaside Artisans (Finikoudes) and Woodman Artisan Bakery (Limassol) uploaded 2025 permits.',
        kind: 'kyc',
        isRead: false,
        timeLabel: '22m ago',
      },
      {
        userUid: 'broadcast',
        roleScope: 'admin',
        title: 'Bi-Weekly Payout Batch #44 Ready',
        body: '€4,120.00 net SEPA disbursement queued for approval across 42 Cypriot kitchens.',
        kind: 'payout',
        isRead: false,
        timeLabel: '1h ago',
      },
    ]);
  } catch (error) {
    wrapDbError('ensureSeededIfEmpty', error);
  }
}

export async function getBootstrapData(opts: { isAdmin?: boolean; userUid?: string } = {}) {
  try {
    await ensureSeededIfEmpty();

    const [
      merchantRows,
      listingRows,
      orderRows,
      reviewRows,
      postRows,
      commentRows,
      favRows,
      policyRows,
      settingsRows,
      batchRows,
      notifRows,
      userRows,
    ] = await Promise.all([
      db.select().from(merchants).orderBy(asc(merchants.id)),
      db.select().from(listings).orderBy(asc(listings.id)),
      db.select().from(orders).orderBy(desc(orders.id)),
      db.select().from(reviews).orderBy(desc(reviews.id)),
      db.select().from(communityPosts).orderBy(desc(communityPosts.id)),
      db.select().from(communityComments).orderBy(asc(communityComments.id)),
      db.select().from(favorites).orderBy(asc(favorites.id)),
      db.select().from(discountPolicies).orderBy(asc(discountPolicies.id)),
      db.select().from(platformSettings).limit(1),
      db.select().from(payoutBatches).orderBy(asc(payoutBatches.id)),
      db.select().from(notifications).orderBy(desc(notifications.id)),
      db.select().from(users).orderBy(asc(users.id)),
    ]);

    const commentsByPost = new Map<number, typeof commentRows>();
    for (const c of commentRows) {
      const list = commentsByPost.get(c.postId) ?? [];
      list.push(c);
      commentsByPost.set(c.postId, list);
    }

    const postsWithComments = postRows.map((p) => ({
      ...p,
      comments: commentsByPost.get(p.id) ?? [],
    }));

    // Sanitize user directory so unauthenticated callers never receive real email/phone PII
    const orderStatsByUid = new Map<string, { count: number; spent: number }>();
    for (const o of orderRows) {
      if (o.status === 'cancelled') continue;
      const prev = orderStatsByUid.get(o.userUid) ?? { count: 0, spent: 0 };
      prev.count += 1;
      prev.spent += o.totalEur;
      orderStatsByUid.set(o.userUid, prev);
    }

    const customers = userRows.map((u) => {
      const stats = orderStatsByUid.get(u.uid) ?? { count: 0, spent: 0 };
      const { email, phone, ...safeFields } = u;
      const maskedEmail = email.includes('@')
        ? `${email.slice(0, 2)}•••@${email.split('@')[1]}`
        : '•••';
      const maskedPhone = phone.length > 4 ? `+357 •• •••${phone.slice(-3)}` : '+357 •••';
      return {
        ...safeFields,
        maskedContact: opts.isAdmin ? `${phone} • ${email}` : `${maskedPhone} • ${maskedEmail}`,
        orderCount: stats.count,
        totalSpentEur: Math.round(stats.spent * 100) / 100,
      };
    });

    const filteredFavorites = opts.userUid
      ? favRows.filter((f) => f.userUid === opts.userUid || f.userUid === 'seed-elena-cy')
      : favRows.filter((f) => f.userUid === 'seed-elena-cy');

    return {
      merchants: merchantRows,
      listings: listingRows,
      orders: orderRows,
      reviews: reviewRows,
      communityPosts: postsWithComments,
      favorites: filteredFavorites,
      discountPolicies: policyRows,
      platformSettings: settingsRows[0] ?? {
        id: 1,
        key: 'default',
        baseCommissionPct: 25,
        strictUrbanFloor: true,
        zeroStockAutoDelist: true,
        sepaB2bReconcile: true,
        ecoCourierFeeEur: 2.2,
      },
      payoutBatches: batchRows,
      notifications: notifRows,
      customers,
      isAdminAuthorized: Boolean(opts.isAdmin),
    };
  } catch (error) {
    wrapDbError('getBootstrapData', error);
  }
}

export async function createOrderInDb(payload: {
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
  stockUpdates: Array<{ listingId: number; nextQty: number; nextActive: boolean }>;
}) {
  try {
    return await db.transaction(async (tx) => {
      for (const s of payload.stockUpdates) {
        await tx
          .update(listings)
          .set({ stockQty: s.nextQty, isActive: s.nextActive, updatedAt: new Date() })
          .where(eq(listings.id, s.listingId));
      }

      const [created] = await tx
        .insert(orders)
        .values({
          orderCode: payload.orderCode,
          pinCode: payload.pinCode,
          userUid: payload.userUid,
          customerName: payload.customerName,
          customerCity: payload.customerCity,
          merchantId: payload.merchantId,
          merchantName: payload.merchantName,
          merchantBranch: payload.merchantBranch,
          fulfilmentType: payload.fulfilmentType,
          paymentMethod: payload.paymentMethod,
          status: 'confirmed',
          subtotalEur: payload.subtotalEur,
          retailTotalEur: payload.retailTotalEur,
          deliveryFeeEur: payload.deliveryFeeEur,
          totalEur: payload.totalEur,
          savingsEur: payload.savingsEur,
          commissionRatePct: payload.commissionRatePct,
          commissionEur: payload.commissionEur,
          merchantPayoutEur: payload.merchantPayoutEur,
          vatLowEur: payload.vatLowEur,
          vatStdEur: payload.vatStdEur,
          foodKg: payload.foodKg,
          co2Kg: payload.co2Kg,
          pickupWindow: payload.pickupWindow,
          shelfLabel: payload.shelfLabel,
          itemsSummary: payload.itemsSummary,
          auditMeta: payload.auditMeta,
          rated: false,
          timeAgoLabel: 'Just now',
        })
        .returning();

      await tx.insert(notifications).values({
        userUid: payload.userUid,
        roleScope: 'merchant',
        title: `New Rescue ${payload.orderCode}`,
        body: `${payload.customerName} reserved €${payload.totalEur.toFixed(2)} (${payload.fulfilmentType === 'pickup' ? 'Store Pickup' : 'Eco-Courier'}).`,
        kind: 'pickup',
        isRead: false,
        timeLabel: 'Just now',
      });

      return created;
    });
  } catch (error) {
    wrapDbError('createOrderInDb', error);
  }
}

export async function updateListingInDb(
  id: number,
  patch: Partial<{
    title: string;
    titleEl: string;
    description: string;
    kind: string;
    category: string;
    retailPrice: number;
    salePrice: number;
    discountPct: number;
    stockQty: number;
    isActive: boolean;
    pickupWindow: string;
    shelfCode: string;
    foodWeightKg: number;
    co2OffsetKg: number;
    likelyItems: string[];
    allergens: string[];
    dietaryTags: string[];
    photos: ListingPhoto[];
  }>,
) {
  try {
    const [updated] = await db
      .update(listings)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(listings.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('updateListingInDb', error);
  }
}

export async function createListingInDb(data: {
  merchantId: number;
  title: string;
  titleEl: string;
  description: string;
  kind: 'mystery_bag' | 'individual';
  category: string;
  retailPrice: number;
  salePrice: number;
  discountPct: number;
  stockQty: number;
  pickupWindow: string;
  shelfCode: string;
  foodWeightKg: number;
  co2OffsetKg: number;
  likelyItems: string[];
  allergens: string[];
  dietaryTags: string[];
  photos: ListingPhoto[];
}) {
  try {
    const [created] = await db
      .insert(listings)
      .values({
        ...data,
        initialStockQty: data.stockQty,
        isActive: data.stockQty > 0,
        isFeatured: false,
        pickupDateLabel: 'Today',
        startsInLabel: data.stockQty > 0 ? 'Available today' : 'Auto-locked (0 stock)',
        rating: 5.0,
        reviewCount: 1,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('createListingInDb', error);
  }
}

export async function updateOrderStatusInDb(
  id: number,
  status: 'confirmed' | 'packing' | 'ready' | 'collected' | 'cancelled',
  shelfLabel?: string,
) {
  try {
    const [updated] = await db
      .update(orders)
      .set({
        status,
        ...(shelfLabel ? { shelfLabel } : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('updateOrderStatusInDb', error);
  }
}

export async function createReviewAndOptionalPostInDb(payload: {
  orderId: number | null;
  orderCode: string;
  merchantId: number;
  merchantName: string;
  city: string;
  listingId: number | null;
  userUid: string;
  authorName: string;
  authorAvatar: string;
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
  co2Kg: number;
}) {
  try {
    return await db.transaction(async (tx) => {
      const [rev] = await tx
        .insert(reviews)
        .values({
          orderId: payload.orderId,
          orderCode: payload.orderCode,
          merchantId: payload.merchantId,
          listingId: payload.listingId,
          userUid: payload.userUid,
          authorName: payload.authorName,
          rating: payload.rating,
          freshnessTag: payload.freshnessTag,
          valueTag: payload.valueTag,
          hospitalityTag: payload.hospitalityTag,
          varietyTag: payload.varietyTag,
          note: payload.note,
          photoUrl: payload.photoUrl,
          sharedToFeed: payload.sharedToFeed,
        })
        .returning();

      if (payload.orderId) {
        await tx
          .update(orders)
          .set({ rated: true, updatedAt: new Date() })
          .where(eq(orders.id, payload.orderId));
      }

      let createdPost = null;
      if (payload.sharedToFeed) {
        const [p] = await tx
          .insert(communityPosts)
          .values({
            userUid: payload.userUid,
            authorName: payload.authorName,
            authorAvatar: payload.authorAvatar,
            authorBadge: 'Verified Rescuer',
            city: payload.city,
            merchantId: payload.merchantId,
            merchantName: payload.merchantName,
            title: `${payload.rating}★ Rescue from ${payload.merchantName}`,
            caption: payload.note || `${payload.freshnessTag} • ${payload.valueTag}`,
            photoUrl: payload.photoUrl || PHOTOS.haulZorbas,
            paidEur: payload.paidEur,
            retailValueEur: payload.retailValueEur,
            foodKg: payload.foodKg,
            co2Kg: payload.co2Kg,
            itemizedReveal: [
              { name: payload.varietyTag, qty: '1 bag', estValueEur: payload.retailValueEur, tag: payload.freshnessTag },
            ],
            likesCount: 1,
            reactions: { '🌿': 1 },
            likedBy: [payload.userUid],
            bookmarkedBy: [],
            timeAgoLabel: 'Just now',
          })
          .returning();
        createdPost = { ...p, comments: [] };
      }

      return { review: rev, post: createdPost };
    });
  } catch (error) {
    wrapDbError('createReviewAndOptionalPostInDb', error);
  }
}

export async function createCommunityPostInDb(payload: {
  userUid: string;
  authorName: string;
  authorAvatar: string;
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
}) {
  try {
    const [created] = await db
      .insert(communityPosts)
      .values({
        ...payload,
        authorBadge: 'Emerald Guardian',
        likesCount: 1,
        reactions: { '🥖': 1, '🌿': 1 },
        likedBy: [payload.userUid],
        bookmarkedBy: [],
        timeAgoLabel: 'Just now',
      })
      .returning();
    return { ...created, comments: [] };
  } catch (error) {
    wrapDbError('createCommunityPostInDb', error);
  }
}

export async function addCommunityCommentInDb(payload: {
  postId: number;
  userUid: string;
  authorName: string;
  authorAvatar: string;
  isMerchant: boolean;
  body: string;
}) {
  try {
    const [created] = await db
      .insert(communityComments)
      .values({
        ...payload,
        timeAgoLabel: 'Just now',
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('addCommunityCommentInDb', error);
  }
}

export async function togglePostLikeInDb(postId: number, userUid: string, emoji?: string) {
  try {
    const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, postId)).limit(1);
    if (!post) return null;

    const likedBy = new Set(post.likedBy ?? []);
    const reactions = { ...(post.reactions ?? {}) };

    if (emoji) {
      reactions[emoji] = (reactions[emoji] ?? 0) + 1;
    } else if (likedBy.has(userUid)) {
      likedBy.delete(userUid);
    } else {
      likedBy.add(userUid);
    }

    const nextLikes = emoji
      ? post.likesCount
      : Math.max(0, post.likesCount + (likedBy.has(userUid) ? 1 : -1));

    const [updated] = await db
      .update(communityPosts)
      .set({
        likedBy: Array.from(likedBy),
        likesCount: nextLikes,
        reactions,
      })
      .where(eq(communityPosts.id, postId))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('togglePostLikeInDb', error);
  }
}

export async function updateMerchantInDb(
  id: number,
  patch: Partial<{
    isOperational: boolean;
    pickupWindowStart: string;
    pickupWindowEnd: string;
    autoZeroStockShield: boolean;
    kycStatus: 'verified' | 'pending' | 'info_requested';
    appliedLabel: string;
    parkingNote: string;
  }>,
) {
  try {
    const [updated] = await db
      .update(merchants)
      .set(patch)
      .where(eq(merchants.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('updateMerchantInDb', error);
  }
}

export async function updateGovernanceInDb(payload: {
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
}) {
  try {
    await db.transaction(async (tx) => {
      for (const p of payload.policies) {
        await tx
          .update(discountPolicies)
          .set({
            activeFloorPct: p.activeFloorPct,
            maxDiscountPct: p.maxDiscountPct,
            recommendedPct: p.recommendedPct,
            updatedAt: new Date(),
          })
          .where(eq(discountPolicies.categoryKey, p.categoryKey));
      }

      await tx
        .update(platformSettings)
        .set({
          ...payload.settings,
          updatedAt: new Date(),
        })
        .where(eq(platformSettings.key, 'default'));
    });

    const [policies, settings] = await Promise.all([
      db.select().from(discountPolicies).orderBy(asc(discountPolicies.id)),
      db.select().from(platformSettings).limit(1),
    ]);
    return { policies, settings: settings[0] };
  } catch (error) {
    wrapDbError('updateGovernanceInDb', error);
  }
}

export async function approvePayoutBatchInDb(id: number) {
  try {
    const [updated] = await db
      .update(payoutBatches)
      .set({ status: 'settled', dueLabel: 'Disbursed via Bank of Cyprus SEPA' })
      .where(eq(payoutBatches.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('approvePayoutBatchInDb', error);
  }
}

export async function updateCustomerStatusInDb(userId: number, status: 'active' | 'suspended') {
  try {
    const [updated] = await db
      .update(users)
      .set({ status })
      .where(eq(users.id, userId))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDbError('updateCustomerStatusInDb', error);
  }
}

export async function createNotificationInDb(payload: {
  userUid: string;
  roleScope: 'customer' | 'merchant' | 'admin';
  title: string;
  body: string;
  kind: 'pickup' | 'flash' | 'kyc' | 'payout' | 'community' | 'sms';
}) {
  try {
    const [created] = await db
      .insert(notifications)
      .values({ ...payload, isRead: false, timeLabel: 'Just now' })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('createNotificationInDb', error);
  }
}
