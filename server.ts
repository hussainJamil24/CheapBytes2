import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { db } from './src/db/index.ts';
import { listings, merchants, orders, platformSettings } from './src/db/schema.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';
import {
  addCommunityCommentInDb,
  approvePayoutBatchInDb,
  createCommunityPostInDb,
  createListingInDb,
  createNotificationInDb,
  createOrderInDb,
  createReviewAndOptionalPostInDb,
  getBootstrapData,
  togglePostLikeInDb,
  updateCustomerStatusInDb,
  updateGovernanceInDb,
  updateListingInDb,
  updateMerchantInDb,
  updateOrderStatusInDb,
} from './src/db/repository.ts';
import {
  applyStockDelta,
  calculateCheckoutTotals,
  calculateDiscountPct,
  formatOrderCode,
  generatePin4,
  isSafeImageUrl,
  normalizePhotoGallery,
} from './src/utils/commerce.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Security headers suitable for preview iframe
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const safeUrlSchema = z.string().max(1200).refine((v) => v === '' || isSafeImageUrl(v), {
  message: 'Invalid image URL protocol',
});

const photoSchema = z.object({
  id: z.string().min(1).max(64),
  url: z.string().min(1).max(1200).refine(isSafeImageUrl, 'Invalid photo URL'),
  alt: z.string().max(240).default('Surplus listing photo'),
  isCover: z.boolean().default(false),
});

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        listingId: z.number().int().positive(),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(20),
  fulfilmentType: z.enum(['pickup', 'courier']),
  paymentMethod: z.enum(['apple_pay', 'card', 'cash_pickup', 'cash_delivery']),
  customerCity: z.string().min(2).max(60).optional(),
});

const createListingSchema = z.object({
  merchantId: z.number().int().positive(),
  title: z.string().min(2).max(120),
  titleEl: z.string().max(120).optional().default(''),
  description: z.string().min(4).max(1000),
  kind: z.enum(['mystery_bag', 'individual']),
  category: z.enum(['Bakery', 'Tavern', 'Deli', 'Cafe', 'Flash']),
  retailPrice: z.number().positive().max(500),
  salePrice: z.number().positive().max(500),
  stockQty: z.number().int().min(0).max(500),
  pickupWindow: z.string().min(3).max(60),
  shelfCode: z.string().min(1).max(24).optional().default('A-1'),
  foodWeightKg: z.number().positive().max(50).optional().default(1.8),
  likelyItems: z.array(z.string().min(1).max(80)).max(12).optional().default([]),
  allergens: z.array(z.string().min(1).max(40)).max(12).optional().default([]),
  dietaryTags: z.array(z.string().min(1).max(40)).max(8).optional().default([]),
  photos: z.array(photoSchema).max(10).optional().default([]),
});

const patchListingSchema = createListingSchema.partial().extend({
  isActive: z.boolean().optional(),
  stockDelta: z.number().int().min(-200).max(200).optional(),
});

const reviewSchema = z.object({
  orderId: z.number().int().positive().nullable().optional(),
  orderCode: z.string().min(2).max(40),
  merchantId: z.number().int().positive(),
  listingId: z.number().int().positive().nullable().optional(),
  rating: z.number().int().min(1).max(5),
  freshnessTag: z.string().min(1).max(60),
  valueTag: z.string().min(1).max(60),
  hospitalityTag: z.string().min(1).max(60),
  varietyTag: z.string().min(1).max(60),
  note: z.string().max(500).optional().default(''),
  photoUrl: safeUrlSchema.optional().default(''),
  sharedToFeed: z.boolean().optional().default(true),
  paidEur: z.number().min(0).max(500).optional().default(4.5),
  retailValueEur: z.number().min(0).max(1000).optional().default(15),
  foodKg: z.number().min(0).max(50).optional().default(2.1),
});

const communityPostSchema = z.object({
  merchantId: z.number().int().positive(),
  city: z.string().min(2).max(60),
  title: z.string().min(3).max(140),
  caption: z.string().min(3).max(800),
  photoUrl: z.string().min(1).max(1200).refine(isSafeImageUrl, 'Invalid image URL'),
  paidEur: z.number().min(0.5).max(500),
  retailValueEur: z.number().min(1).max(1000),
  foodKg: z.number().min(0.1).max(50).optional().default(2.0),
  itemizedReveal: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        qty: z.string().min(1).max(24),
        estValueEur: z.number().min(0).max(200),
        tag: z.string().max(40).default('Fresh'),
      }),
    )
    .max(12)
    .optional()
    .default([]),
});

const governanceSchema = z.object({
  policies: z
    .array(
      z.object({
        categoryKey: z.string().min(1).max(40),
        activeFloorPct: z.number().int().min(20).max(85),
        maxDiscountPct: z.number().int().min(30).max(95),
        recommendedPct: z.number().int().min(25).max(90),
      }),
    )
    .min(1),
  settings: z.object({
    baseCommissionPct: z.number().int().min(10).max(40),
    strictUrbanFloor: z.boolean(),
    zeroStockAutoDelist: z.boolean(),
    sepaB2bReconcile: z.boolean(),
    ecoCourierFeeEur: z.number().min(0).max(15),
  }),
});

// Public read bootstrap (lazy DB query, masks PII unless valid admin Bearer token is supplied)
app.get('/api/bootstrap', async (req, res) => {
  try {
    let isAdmin = false;
    let userUid: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
        userUid = decoded.uid;
        const dbUser = await getOrCreateUser({
          uid: decoded.uid,
          email: decoded.email ?? `${decoded.uid}@cheapbytes.cy`,
          fullName: decoded.name,
          avatarUrl: decoded.picture,
        });
        isAdmin = dbUser.role === 'admin';
      } catch {
        // Invalid optional token falls back to sanitized public catalog read
      }
    }
    const payload = await getBootstrapData({ isAdmin, userUid });
    res.json(payload);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to load marketplace data.';
    res.status(503).json({ error: message });
  }
});

// Authenticated user sync & profile
app.post('/api/me/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      fullName: z.string().min(1).max(100).optional(),
      phone: z.string().max(32).optional(),
      city: z.string().min(2).max(60).optional(),
      requestedRole: z.enum(['customer', 'merchant']).optional(),
    });
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile details.' });
      return;
    }
    const synced = await getOrCreateUser({
      uid: req.user!.uid,
      email: req.user!.email ?? `${req.user!.uid}@cheapbytes.cy`,
      fullName: parsed.data.fullName ?? req.user!.name,
      avatarUrl: req.user!.picture,
      phone: parsed.data.phone,
      city: parsed.data.city,
      requestedRole: parsed.data.requestedRole,
    });
    res.json({ user: synced });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to sync profile.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

// Create Order (server-authoritative pricing & commission split)
app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order payload.', details: parsed.error.flatten() });
      return;
    }

    const { items, fulfilmentType, paymentMethod, customerCity } = parsed.data;
    const allListings = await db.select().from(listings);
    const listingMap = new Map(allListings.map((l) => [l.id, l]));
    const [settingsRow] = await db.select().from(platformSettings).limit(1);
    const commissionRatePct = settingsRow?.baseCommissionPct ?? 25;
    const ecoCourierFeeEur = settingsRow?.ecoCourierFeeEur ?? 2.2;
    const zeroStockShield = settingsRow?.zeroStockAutoDelist ?? true;

    const lineInputs = [];
    const itemsSummary = [];
    const stockUpdates = [];
    let primaryMerchantId = 0;

    for (const reqItem of items) {
      const listing = listingMap.get(reqItem.listingId);
      if (!listing) {
        res.status(404).json({ error: `Listing ${reqItem.listingId} not found.` });
        return;
      }
      if (!listing.isActive || listing.stockQty < reqItem.qty) {
        res.status(409).json({
          error: `Only ${listing.stockQty} left for "${listing.title}".`,
        });
        return;
      }
      if (!primaryMerchantId) primaryMerchantId = listing.merchantId;

      const deltaResult = applyStockDelta(listing.stockQty, -reqItem.qty, listing.isActive, zeroStockShield);
      stockUpdates.push({
        listingId: listing.id,
        nextQty: deltaResult.stockQty,
        nextActive: deltaResult.isActive,
      });

      lineInputs.push({
        listingId: listing.id,
        qty: reqItem.qty,
        salePrice: listing.salePrice,
        retailPrice: listing.retailPrice,
        foodWeightKg: listing.foodWeightKg,
        co2OffsetKg: listing.co2OffsetKg,
      });

      const coverPhoto =
        listing.photos.find((p) => p.isCover)?.url ?? listing.photos[0]?.url ?? '';

      itemsSummary.push({
        listingId: listing.id,
        title: listing.title,
        merchantName: '',
        qty: reqItem.qty,
        unitPriceEur: listing.salePrice,
        retailPriceEur: listing.retailPrice,
        photoUrl: coverPhoto,
        foodWeightKg: listing.foodWeightKg,
      });
    }

    const [merchant] = await db
      .select()
      .from(merchants)
      .where(eq(merchants.id, primaryMerchantId))
      .limit(1);

    if (!merchant) {
      res.status(404).json({ error: 'Partner merchant not found.' });
      return;
    }

    for (const s of itemsSummary) {
      s.merchantName = merchant.name;
    }

    const totals = calculateCheckoutTotals(lineInputs, {
      fulfilmentType,
      ecoCourierFeeEur,
      commissionRatePct,
    });

    const pinCode = generatePin4();
    const resolvedCity = customerCity || req.dbUser?.city || merchant.city;
    const orderCode = formatOrderCode(pinCode, resolvedCity);

    const created = await createOrderInDb({
      orderCode,
      pinCode,
      userUid: req.user!.uid,
      customerName: req.dbUser?.fullName || 'Cyprus Rescuer',
      customerCity: resolvedCity,
      merchantId: merchant.id,
      merchantName: merchant.name,
      merchantBranch: merchant.branch,
      fulfilmentType,
      paymentMethod,
      subtotalEur: totals.subtotalEur,
      retailTotalEur: totals.retailTotalEur,
      deliveryFeeEur: totals.deliveryFeeEur,
      totalEur: totals.totalEur,
      savingsEur: totals.savingsEur,
      commissionRatePct: totals.commissionRatePct,
      commissionEur: totals.commissionEur,
      merchantPayoutEur: totals.merchantPayoutEur,
      vatLowEur: totals.vatLowEur,
      vatStdEur: totals.vatStdEur,
      foodKg: totals.foodKg,
      co2Kg: totals.co2Kg,
      pickupWindow: `Today ${merchant.pickupWindowStart} – ${merchant.pickupWindowEnd}`,
      shelfLabel: `Shelf A-${(Number(pinCode) % 4) + 1}`,
      itemsSummary,
      auditMeta: {
        stripeIntentId:
          paymentMethod === 'cash_pickup' || paymentMethod === 'cash_delivery'
            ? `cash_reconcile_${pinCode}`
            : `pi_3QCy${pinCode}CY`,
        settlementChannel:
          paymentMethod === 'cash_pickup'
            ? `Cash-on-Collection (SEPA B2B ${commissionRatePct}% Offset)`
            : paymentMethod === 'cash_delivery'
              ? 'Cash on Delivery (Eco-Courier Escrow)'
              : `Stripe Connect Split (${100 - commissionRatePct}/${commissionRatePct})`,
        cyprusVatRef: `CY-VAT-5%-${pinCode}`,
        reconciled: paymentMethod === 'apple_pay' || paymentMethod === 'card',
      },
      stockUpdates,
    });

    res.status(201).json({ order: created, stockUpdates });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to create order.';
    res.status(500).json({ error: message });
  }
});

// Reviews + optional Community Haul share
app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete your rating details.' });
      return;
    }
    const [merchant] = await db
      .select()
      .from(merchants)
      .where(eq(merchants.id, parsed.data.merchantId))
      .limit(1);
    if (!merchant) {
      res.status(404).json({ error: 'Merchant not found.' });
      return;
    }

    const result = await createReviewAndOptionalPostInDb({
      orderId: parsed.data.orderId ?? null,
      orderCode: parsed.data.orderCode,
      merchantId: merchant.id,
      merchantName: `${merchant.name} • ${merchant.branch}`,
      city: merchant.city,
      listingId: parsed.data.listingId ?? null,
      userUid: req.user!.uid,
      authorName: req.dbUser?.fullName || 'Cyprus Rescuer',
      authorAvatar: req.dbUser?.avatarUrl || '',
      rating: parsed.data.rating,
      freshnessTag: parsed.data.freshnessTag,
      valueTag: parsed.data.valueTag,
      hospitalityTag: parsed.data.hospitalityTag,
      varietyTag: parsed.data.varietyTag,
      note: parsed.data.note,
      photoUrl: parsed.data.photoUrl,
      sharedToFeed: parsed.data.sharedToFeed,
      paidEur: parsed.data.paidEur,
      retailValueEur: parsed.data.retailValueEur,
      foodKg: parsed.data.foodKg,
      co2Kg: Math.round(parsed.data.foodKg * 2 * 10) / 10,
    });
    res.status(201).json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to save review.';
    res.status(500).json({ error: message });
  }
});

// Community Posts, Comments, Reactions
app.post('/api/community/posts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = communityPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid haul post payload.' });
      return;
    }
    const [merchant] = await db
      .select()
      .from(merchants)
      .where(eq(merchants.id, parsed.data.merchantId))
      .limit(1);
    if (!merchant) {
      res.status(404).json({ error: 'Merchant not found.' });
      return;
    }
    const created = await createCommunityPostInDb({
      userUid: req.user!.uid,
      authorName: req.dbUser?.fullName || 'Cyprus Rescuer',
      authorAvatar: req.dbUser?.avatarUrl || '',
      city: parsed.data.city,
      merchantId: merchant.id,
      merchantName: `${merchant.name} • ${merchant.branch}`,
      title: parsed.data.title,
      caption: parsed.data.caption,
      photoUrl: parsed.data.photoUrl,
      paidEur: parsed.data.paidEur,
      retailValueEur: parsed.data.retailValueEur,
      foodKg: parsed.data.foodKg,
      co2Kg: Math.round(parsed.data.foodKg * 2 * 10) / 10,
      itemizedReveal: parsed.data.itemizedReveal,
    });
    res.status(201).json({ post: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to publish haul post.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/community/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      res.status(400).json({ error: 'Invalid post id.' });
      return;
    }
    const emoji = typeof req.body?.emoji === 'string' && req.body.emoji.length <= 8 ? req.body.emoji : undefined;
    const updated = await togglePostLikeInDb(postId, req.user!.uid, emoji);
    if (!updated) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    res.json({ post: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to update reaction.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/community/posts/:id/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!Number.isInteger(postId) || postId <= 0 || body.length < 1 || body.length > 400) {
      res.status(400).json({ error: 'Please write a short comment.' });
      return;
    }
    const created = await addCommunityCommentInDb({
      postId,
      userUid: req.user!.uid,
      authorName: req.dbUser?.fullName || 'Cyprus Rescuer',
      authorAvatar: req.dbUser?.avatarUrl || '',
      isMerchant: req.dbUser?.role === 'merchant',
      body,
    });
    res.status(201).json({ comment: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to add comment.';
    res.status(500).json({ error: message });
  }
});

// Merchant Portal API (requires merchant or admin role)
app.post('/api/merchant/listings', requireAuth, requireRole('merchant', 'admin'), async (req: AuthRequest, res) => {
  try {
    const parsed = createListingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid listing details.', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    if (data.salePrice >= data.retailPrice) {
      res.status(400).json({ error: 'Surplus sale price must be lower than retail value.' });
      return;
    }
    const normalizedPhotos = normalizePhotoGallery(data.photos, 10);
    const discountPct = calculateDiscountPct(data.retailPrice, data.salePrice);
    const created = await createListingInDb({
      ...data,
      discountPct,
      co2OffsetKg: Math.round(data.foodWeightKg * 2 * 10) / 10,
      photos: normalizedPhotos,
    });
    res.status(201).json({ listing: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to create listing.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/merchant/listings/:id', requireAuth, requireRole('merchant', 'admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid listing id.' });
      return;
    }
    const parsed = patchListingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid listing update.' });
      return;
    }
    const [existing] = await db.select().from(listings).where(eq(listings.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    const patch: Record<string, unknown> = { ...parsed.data };
    delete patch.stockDelta;

    if (typeof parsed.data.stockDelta === 'number') {
      const next = applyStockDelta(existing.stockQty, parsed.data.stockDelta, existing.isActive, true);
      patch.stockQty = next.stockQty;
      patch.isActive = next.isActive;
    } else if (typeof parsed.data.stockQty === 'number' && parsed.data.stockQty === 0) {
      patch.isActive = false;
    }

    const retail = parsed.data.retailPrice ?? existing.retailPrice;
    const sale = parsed.data.salePrice ?? existing.salePrice;
    if (parsed.data.retailPrice !== undefined || parsed.data.salePrice !== undefined) {
      patch.discountPct = calculateDiscountPct(retail, sale);
    }

    if (parsed.data.photos) {
      patch.photos = normalizePhotoGallery(parsed.data.photos, 10);
    }

    const updated = await updateListingInDb(id, patch);
    res.json({ listing: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to update listing.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/merchant/orders/:id/status', requireAuth, requireRole('merchant', 'admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['confirmed', 'packing', 'ready', 'collected', 'cancelled']),
      shelfLabel: z.string().max(40).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid status transition.' });
      return;
    }
    const updated = await updateOrderStatusInDb(id, parsed.data.status, parsed.data.shelfLabel);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to update order status.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/merchant/orders/verify-pin', requireAuth, requireRole('merchant', 'admin'), async (req: AuthRequest, res) => {
  try {
    const pin = String(req.body?.pin ?? '').replace(/\D/g, '').slice(0, 6);
    if (pin.length < 4) {
      res.status(400).json({ error: 'Enter the 4-digit counter PIN.' });
      return;
    }
    const [found] = await db.select().from(orders).where(eq(orders.pinCode, pin)).limit(1);
    if (!found) {
      res.status(404).json({ error: `No active order found with PIN #${pin}.` });
      return;
    }
    const updated = await updateOrderStatusInDb(found.id, 'collected');
    res.json({ order: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to verify pickup PIN.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/merchant/:id/settings', requireAuth, requireRole('merchant', 'admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      isOperational: z.boolean().optional(),
      pickupWindowStart: z.string().max(12).optional(),
      pickupWindowEnd: z.string().max(12).optional(),
      autoZeroStockShield: z.boolean().optional(),
      parkingNote: z.string().max(160).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid bakery settings.' });
      return;
    }
    const updated = await updateMerchantInDb(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Merchant not found.' });
      return;
    }
    res.json({ merchant: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to save settings.';
    res.status(500).json({ error: message });
  }
});

// Admin Console API (requires admin role)
app.patch('/api/admin/merchants/:id/kyc', requireAuth, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      kycStatus: z.enum(['verified', 'pending', 'info_requested']),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid KYC action.' });
      return;
    }
    const appliedLabel =
      parsed.data.kycStatus === 'verified'
        ? 'Verified Partner • Approved just now'
        : parsed.data.kycStatus === 'info_requested'
          ? 'Additional Info Requested'
          : 'Pending Verification';
    const updated = await updateMerchantInDb(id, {
      kycStatus: parsed.data.kycStatus,
      appliedLabel,
    });
    if (!updated) {
      res.status(404).json({ error: 'Merchant not found.' });
      return;
    }
    res.json({ merchant: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to update merchant KYC.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/governance', requireAuth, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const parsed = governanceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid governance policy values.' });
      return;
    }
    const result = await updateGovernanceInDb(parsed.data);
    res.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to publish governance policy.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/payouts/:id/approve', requireAuth, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid payout batch id.' });
      return;
    }
    const updated = await approvePayoutBatchInDb(id);
    if (!updated) {
      res.status(404).json({ error: 'Payout batch not found.' });
      return;
    }
    res.json({ batch: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to approve payout batch.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/customers/:id/status', requireAuth, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isInteger(id) || id <= 0 || (status !== 'active' && status !== 'suspended')) {
      res.status(400).json({ error: 'Invalid customer status.' });
      return;
    }
    const updated = await updateCustomerStatusInDb(id, status);
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ id: updated.id, status: updated.status });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to update customer status.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/customers/:id/sms', requireAuth, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const recipientName = typeof req.body?.recipientName === 'string' ? req.body.recipientName.trim() : 'Rescuer';
    if (message.length < 3 || message.length > 320) {
      res.status(400).json({ error: 'SMS message must be between 3 and 320 characters.' });
      return;
    }
    const created = await createNotificationInDb({
      userUid: 'broadcast',
      roleScope: 'customer',
      title: `SMS Notice to ${recipientName}`,
      body: message,
      kind: 'sms',
    });
    res.status(201).json({ notification: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to send SMS notice.';
    res.status(500).json({ error: message });
  }
});

// Mount Vite dev middleware or serve static production build
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const PORT = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CheapBytes Cyprus server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
