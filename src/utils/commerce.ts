export interface CartLineInput {
  listingId: number;
  qty: number;
  salePrice: number;
  retailPrice: number;
  foodWeightKg: number;
  co2OffsetKg: number;
}

export interface CheckoutTotals {
  subtotalEur: number;
  retailTotalEur: number;
  savingsEur: number;
  deliveryFeeEur: number;
  totalEur: number;
  commissionRatePct: number;
  commissionEur: number;
  merchantPayoutEur: number;
  vatLowEur: number; // Cyprus 5% reduced VAT on food items
  vatStdEur: number; // Cyprus 19% standard VAT on commission/courier service
  foodKg: number;
  co2Kg: number;
  itemCount: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Computes discount percentage clamped between 0 and 95.
 */
export function calculateDiscountPct(retailPrice: number, salePrice: number): number {
  if (!Number.isFinite(retailPrice) || retailPrice <= 0) return 0;
  if (!Number.isFinite(salePrice) || salePrice <= 0) return 95;
  if (salePrice >= retailPrice) return 0;
  return Math.min(95, Math.max(0, Math.round(((retailPrice - salePrice) / retailPrice) * 100)));
}

/**
 * CheapBytes Cyprus commission rule:
 * - Default 25% platform commission calculated ONLY on food item subtotal (excluding delivery fee).
 * - 75% net payout goes to the partner bakery/tavern.
 * - Platform Eco-Fee is €0 (removed in v2 checkout).
 * - Cyprus VAT: 5% food portion included in subtotal; 19% standard VAT on delivery fee if applicable.
 */
export function calculateCheckoutTotals(
  items: CartLineInput[],
  options: {
    fulfilmentType: 'pickup' | 'courier';
    ecoCourierFeeEur?: number;
    commissionRatePct?: number;
  },
): CheckoutTotals {
  const commissionRatePct = options.commissionRatePct ?? 25;
  const courierFeeBase = options.ecoCourierFeeEur ?? 2.2;

  let subtotal = 0;
  let retailTotal = 0;
  let foodKg = 0;
  let co2Kg = 0;
  let itemCount = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.qty));
    if (qty === 0) continue;
    subtotal += item.salePrice * qty;
    retailTotal += item.retailPrice * qty;
    foodKg += item.foodWeightKg * qty;
    co2Kg += item.co2OffsetKg * qty;
    itemCount += qty;
  }

  const subtotalEur = round2(subtotal);
  const retailTotalEur = round2(retailTotal);
  const savingsEur = round2(Math.max(0, retailTotalEur - subtotalEur));
  const deliveryFeeEur = itemCount > 0 && options.fulfilmentType === 'courier' ? round2(courierFeeBase) : 0;
  const totalEur = round2(subtotalEur + deliveryFeeEur);

  // Commission excludes delivery fee
  const commissionEur = round2(subtotalEur * (commissionRatePct / 100));
  const merchantPayoutEur = round2(Math.max(0, subtotalEur - commissionEur));

  // VAT extracted from gross prices (Cyprus 5% reduced food VAT, 19% standard delivery VAT)
  const vatLowEur = round2(subtotalEur - subtotalEur / 1.05);
  const vatStdEur = deliveryFeeEur > 0 ? round2(deliveryFeeEur - deliveryFeeEur / 1.19) : 0;

  return {
    subtotalEur,
    retailTotalEur,
    savingsEur,
    deliveryFeeEur,
    totalEur,
    commissionRatePct,
    commissionEur,
    merchantPayoutEur,
    vatLowEur,
    vatStdEur,
    foodKg: round2(foodKg),
    co2Kg: round2(co2Kg),
    itemCount,
  };
}

/**
 * Automated Zero-Stock Shield:
 * When stock reaches 0 and shield is active, listing automatically delists (`isActive = false`).
 * When restocked above 0 from 0, listing automatically re-activates.
 */
export function applyStockDelta(
  currentQty: number,
  delta: number,
  currentActive: boolean,
  autoZeroStockShield = true,
): { stockQty: number; isActive: boolean; autoLocked: boolean; autoRelisted: boolean } {
  const nextQty = Math.max(0, Math.min(999, Math.floor(currentQty + delta)));
  if (autoZeroStockShield && nextQty === 0) {
    return {
      stockQty: 0,
      isActive: false,
      autoLocked: currentQty > 0 || currentActive,
      autoRelisted: false,
    };
  }
  if (autoZeroStockShield && currentQty === 0 && nextQty > 0) {
    return {
      stockQty: nextQty,
      isActive: true,
      autoLocked: false,
      autoRelisted: true,
    };
  }
  return {
    stockQty: nextQty,
    isActive: currentActive,
    autoLocked: false,
    autoRelisted: false,
  };
}

/**
 * Validates that a listing photo gallery enforces the 10-photo cap and always maintains a single cover photo.
 */
export function normalizePhotoGallery<T extends { id: string; url: string; alt: string; isCover: boolean }>(
  photos: T[],
  maxPhotos = 10,
): T[] {
  const trimmed = photos
    .filter((p) => p && typeof p.url === 'string' && isSafeImageUrl(p.url))
    .slice(0, maxPhotos)
    .map((p) => ({ ...p }));

  if (trimmed.length === 0) return [];
  const firstCoverIdx = trimmed.findIndex((p) => p.isCover);
  const activeCoverIdx = firstCoverIdx >= 0 ? firstCoverIdx : 0;
  return trimmed.map((p, idx) => ({ ...p, isCover: idx === activeCoverIdx }));
}

export function isSafeImageUrl(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  if (value.startsWith('/assets/') || value.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function cityToCode(city: string): string {
  const normalized = city.trim().toLowerCase();
  if (normalized.includes('nicosia') || normalized.includes('lefkosia')) return 'NIC';
  if (normalized.includes('limassol') || normalized.includes('lemesos')) return 'LIM';
  if (normalized.includes('larnaca') || normalized.includes('larnaka')) return 'LCA';
  if (normalized.includes('paphos') || normalized.includes('pafos')) return 'PFO';
  return 'CYP';
}

export function formatOrderCode(pin4: string, city: string): string {
  const cleanPin = pin4.replace(/\D/g, '').padStart(4, '0').slice(-4);
  return `#CB-${cleanPin}-${cityToCode(city)}`;
}

export function generatePin4(seed?: number): string {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const val = Math.abs(Math.floor(seed * 7919 + 104729)) % 9000 + 1000;
    return String(val);
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

export interface PasswordStrength {
  hasLength: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  score: 0 | 1 | 2 | 3;
  label: 'Weak' | 'Fair' | 'Strong';
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const hasLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const score = ((hasLength ? 1 : 0) + (hasNumber ? 1 : 0) + (hasSymbol ? 1 : 0)) as 0 | 1 | 2 | 3;
  const label = score === 3 ? 'Strong' : score === 2 ? 'Fair' : 'Weak';
  return { hasLength, hasNumber, hasSymbol, score, label };
}

export function validateCyprusPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('357') ? digits.slice(3) : digits;
  return /^(9[4-9]|2[2-6])\d{6}$/.test(local);
}

export function checkDiscountPolicyCompliance(
  discountPct: number,
  policy: { activeFloorPct: number; maxDiscountPct: number },
): { compliant: boolean; message: string } {
  if (discountPct < policy.activeFloorPct) {
    return {
      compliant: false,
      message: `Discount must be at least ${policy.activeFloorPct}% under Cyprus surplus policy.`,
    };
  }
  if (discountPct > policy.maxDiscountPct) {
    return {
      compliant: false,
      message: `Discount exceeds ${policy.maxDiscountPct}% category ceiling.`,
    };
  }
  return { compliant: true, message: 'Policy compliant' };
}

export function getNextOrderStatus(
  current: 'confirmed' | 'packing' | 'ready' | 'collected' | 'cancelled',
): 'packing' | 'ready' | 'collected' | null {
  if (current === 'confirmed') return 'packing';
  if (current === 'packing') return 'ready';
  if (current === 'ready') return 'collected';
  return null;
}

export function buildCsvContent(headers: string[], rows: Array<Array<string | number | boolean>>): string {
  const escapeCell = (val: string | number | boolean): string => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
}

export function formatEur(amount: number): string {
  const val = round2(amount);
  const abs = Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return val < 0 ? `-€${abs}` : `€${abs}`;
}
