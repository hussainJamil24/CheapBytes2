/**
 * Pure commerce & Cyprus surplus marketplace calculation utilities.
 * Shared across Customer, Merchant, and Admin features.
 */

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatEur(amount: number): string {
  const val = round2(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return val < 0 ? `-€${abs}` : `€${abs}`;
}

export function calculateDiscountPct(retailPrice: number, salePrice: number): number {
  if (!Number.isFinite(retailPrice) || retailPrice <= 0) return 0;
  if (!Number.isFinite(salePrice) || salePrice <= 0) return 95;
  if (salePrice >= retailPrice) return 0;
  return Math.min(95, Math.max(0, Math.round(((retailPrice - salePrice) / retailPrice) * 100)));
}

export interface CheckoutLine {
  salePrice: number;
  retailPrice: number;
  qty: number;
  foodWeightKg: number;
  co2OffsetKg: number;
}

export interface CheckoutTotals {
  subtotalEur: number;
  retailTotalEur: number;
  savingsEur: number;
  discountEur: number;
  deliveryFeeEur: number;
  totalEur: number;
  commissionRatePct: number;
  commissionEur: number;
  merchantPayoutEur: number;
  vatLowEur: number; // Cyprus 5% reduced food VAT
  vatStdEur: number; // Cyprus 19% standard courier VAT
  foodKg: number;
  co2Kg: number;
  itemCount: number;
}

export function calculateCheckoutTotals(
  lines: CheckoutLine[],
  options: {
    fulfilmentType: 'pickup' | 'courier';
    ecoCourierFeeEur?: number;
    commissionRatePct?: number;
    promoDiscountEur?: number;
  },
): CheckoutTotals {
  const commissionRatePct = options.commissionRatePct ?? 25;
  const courierBase = options.ecoCourierFeeEur ?? 2.2;

  let subtotal = 0;
  let retailTotal = 0;
  let foodKg = 0;
  let co2Kg = 0;
  let itemCount = 0;

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.qty));
    if (qty === 0) continue;
    subtotal += line.salePrice * qty;
    retailTotal += line.retailPrice * qty;
    foodKg += line.foodWeightKg * qty;
    co2Kg += line.co2OffsetKg * qty;
    itemCount += qty;
  }

  const subtotalEur = round2(subtotal);
  const retailTotalEur = round2(retailTotal);
  const discountEur = round2(Math.min(subtotalEur, Math.max(0, options.promoDiscountEur ?? 0)));
  const netFoodEur = round2(Math.max(0, subtotalEur - discountEur));
  const deliveryFeeEur = itemCount > 0 && options.fulfilmentType === 'courier' ? round2(courierBase) : 0;
  const totalEur = round2(netFoodEur + deliveryFeeEur);
  const savingsEur = round2(Math.max(0, retailTotalEur - netFoodEur));

  // Platform 25% commission strictly excludes eco-courier delivery fee
  const commissionEur = round2(netFoodEur * (commissionRatePct / 100));
  const merchantPayoutEur = round2(Math.max(0, netFoodEur - commissionEur));

  // Extract Cyprus VAT included in gross totals
  const vatLowEur = round2(netFoodEur - netFoodEur / 1.05);
  const vatStdEur = deliveryFeeEur > 0 ? round2(deliveryFeeEur - deliveryFeeEur / 1.19) : 0;

  return {
    subtotalEur,
    retailTotalEur,
    savingsEur,
    discountEur,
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

export function applyStockDelta(
  currentQty: number,
  delta: number,
  currentActive: boolean,
  autoZeroStockShield = true,
): { stockQty: number; isActive: boolean; autoLocked: boolean; autoRelisted: boolean } {
  const nextQty = Math.max(0, Math.min(999, Math.floor(currentQty + delta)));
  if (autoZeroStockShield && nextQty === 0) {
    return { stockQty: 0, isActive: false, autoLocked: currentActive, autoRelisted: false };
  }
  if (autoZeroStockShield && currentQty === 0 && nextQty > 0) {
    return { stockQty: nextQty, isActive: true, autoLocked: false, autoRelisted: true };
  }
  return { stockQty: nextQty, isActive: currentActive, autoLocked: false, autoRelisted: false };
}

export function cityToCode(city: string): string {
  const n = city.trim().toLowerCase();
  if (n.includes('nicosia') || n.includes('lefkosia')) return 'NIC';
  if (n.includes('limassol') || n.includes('lemesos')) return 'LIM';
  if (n.includes('larnaca')) return 'LCA';
  if (n.includes('paphos') || n.includes('pafos')) return 'PFO';
  return 'CYP';
}

export function generatePin4(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function formatOrderCode(pin4: string, city: string): string {
  const clean = pin4.replace(/\D/g, '').padStart(4, '0').slice(-4);
  return `#CB-${clean}-${cityToCode(city)}`;
}

export function buildQrPayload(orderCode: string, orderId: string, pin: string): string {
  return JSON.stringify({ v: 1, app: 'cheapbytes-cy', code: orderCode, id: orderId, pin });
}

export function parseQrPayload(raw: string): { orderId?: string; orderCode?: string; pin?: string } | null {
  const trimmed = raw.trim();
  if (/^\d{4}$/.test(trimmed)) return { pin: trimmed };
  if (/^#?CB-\d{4}-[A-Z]{3}$/i.test(trimmed)) {
    const code = trimmed.startsWith('#') ? trimmed.toUpperCase() : `#${trimmed.toUpperCase()}`;
    return { orderCode: code, pin: code.slice(4, 8) };
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && parsed.app === 'cheapbytes-cy') {
      return { orderId: parsed.id, orderCode: parsed.code, pin: parsed.pin };
    }
  } catch {
    return null;
  }
  return null;
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return round2(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function getNextOrderStatus(
  current: 'pending_payment' | 'confirmed' | 'preparing' | 'ready' | 'collected' | 'cancelled',
): 'confirmed' | 'preparing' | 'ready' | 'collected' | null {
  if (current === 'pending_payment') return 'confirmed';
  if (current === 'confirmed') return 'preparing';
  if (current === 'preparing') return 'ready';
  if (current === 'ready') return 'collected';
  return null;
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'pending_payment':
      return 'Awaiting Payment';
    case 'confirmed':
      return 'Confirmed';
    case 'preparing':
      return 'Packing';
    case 'ready':
      return 'Ready for Pickup';
    case 'collected':
      return 'Collected';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}
