import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStockDelta,
  buildCsvContent,
  calculateCheckoutTotals,
  calculateDiscountPct,
  checkDiscountPolicyCompliance,
  evaluatePasswordStrength,
  formatEur,
  formatOrderCode,
  getNextOrderStatus,
  isSafeImageUrl,
  normalizePhotoGallery,
  validateCyprusPhone,
} from './commerce';

test('calculateDiscountPct computes accurate surplus discounts', () => {
  assert.equal(calculateDiscountPct(15, 4.5), 70);
  assert.equal(calculateDiscountPct(16.5, 5.5), 67);
  assert.equal(calculateDiscountPct(10, 10), 0);
  assert.equal(calculateDiscountPct(0, 5), 0);
});

test('calculateCheckoutTotals applies 25% commission excluding courier fee and zero eco-fee', () => {
  const pickupTotals = calculateCheckoutTotals(
    [
      { listingId: 1, qty: 1, salePrice: 4.5, retailPrice: 15.0, foodWeightKg: 2.1, co2OffsetKg: 4.2 },
      { listingId: 2, qty: 1, salePrice: 5.5, retailPrice: 16.5, foodWeightKg: 2.0, co2OffsetKg: 4.0 },
    ],
    { fulfilmentType: 'pickup' },
  );

  assert.equal(pickupTotals.subtotalEur, 10.0);
  assert.equal(pickupTotals.retailTotalEur, 31.5);
  assert.equal(pickupTotals.savingsEur, 21.5);
  assert.equal(pickupTotals.deliveryFeeEur, 0);
  assert.equal(pickupTotals.totalEur, 10.0);
  assert.equal(pickupTotals.commissionEur, 2.5);
  assert.equal(pickupTotals.merchantPayoutEur, 7.5);
  assert.equal(pickupTotals.foodKg, 4.1);
  assert.equal(pickupTotals.co2Kg, 8.2);

  const courierTotals = calculateCheckoutTotals(
    [{ listingId: 1, qty: 2, salePrice: 5.0, retailPrice: 16.0, foodWeightKg: 2.0, co2OffsetKg: 4.0 }],
    { fulfilmentType: 'courier', ecoCourierFeeEur: 2.2, commissionRatePct: 25 },
  );

  assert.equal(courierTotals.subtotalEur, 10.0);
  assert.equal(courierTotals.deliveryFeeEur, 2.2);
  assert.equal(courierTotals.totalEur, 12.2);
  // Commission MUST exclude delivery fee
  assert.equal(courierTotals.commissionEur, 2.5);
  assert.equal(courierTotals.merchantPayoutEur, 7.5);
  assert.ok(courierTotals.vatLowEur > 0);
  assert.ok(courierTotals.vatStdEur > 0);
});

test('applyStockDelta auto-locks at zero and auto-relists on restock', () => {
  const locked = applyStockDelta(1, -1, true, true);
  assert.deepEqual(locked, {
    stockQty: 0,
    isActive: false,
    autoLocked: true,
    autoRelisted: false,
  });

  const floored = applyStockDelta(0, -3, false, true);
  assert.equal(floored.stockQty, 0);
  assert.equal(floored.isActive, false);

  const relisted = applyStockDelta(0, 4, false, true);
  assert.deepEqual(relisted, {
    stockQty: 4,
    isActive: true,
    autoLocked: false,
    autoRelisted: true,
  });
});

test('normalizePhotoGallery caps at 10 photos, filters unsafe URLs, and guarantees one cover', () => {
  const raw = Array.from({ length: 12 }, (_, i) => ({
    id: `p-${i}`,
    url: `https://example.com/photo-${i}.jpg`,
    alt: `Photo ${i}`,
    isCover: i === 2 || i === 5,
  }));
  raw.unshift({ id: 'bad', url: 'javascript:alert(1)', alt: 'xss', isCover: true });

  const normalized = normalizePhotoGallery(raw, 10);
  assert.equal(normalized.length, 10);
  assert.equal(normalized.filter((p) => p.isCover).length, 1);
  assert.equal(normalized[2].isCover, true);
  assert.equal(isSafeImageUrl('/assets/aistudio/screen__41__e55f0d77.png'), true);
  assert.equal(isSafeImageUrl('javascript:void(0)'), false);
});

test('Cyprus phone, order code, password strength, policy compliance, and CSV export', () => {
  assert.equal(formatOrderCode('7824', 'Nicosia'), '#CB-7824-NIC');
  assert.equal(formatOrderCode('912', 'Limassol'), '#CB-0912-LIM');
  assert.equal(formatOrderCode('4411', 'Larnaca'), '#CB-4411-LCA');
  assert.equal(formatOrderCode('5501', 'Paphos'), '#CB-5501-PFO');

  assert.equal(validateCyprusPhone('99 123456'), true);
  assert.equal(validateCyprusPhone('+357 96 554433'), true);
  assert.equal(validateCyprusPhone('12345'), false);

  assert.equal(evaluatePasswordStrength('abc').label, 'Weak');
  assert.equal(evaluatePasswordStrength('nicosia2025').label, 'Fair');
  assert.equal(evaluatePasswordStrength('Nicosia!2025').label, 'Strong');

  assert.equal(
    checkDiscountPolicyCompliance(70, { activeFloorPct: 60, maxDiscountPct: 80 }).compliant,
    true,
  );
  assert.equal(
    checkDiscountPolicyCompliance(45, { activeFloorPct: 60, maxDiscountPct: 80 }).compliant,
    false,
  );

  assert.equal(getNextOrderStatus('confirmed'), 'packing');
  assert.equal(getNextOrderStatus('packing'), 'ready');
  assert.equal(getNextOrderStatus('ready'), 'collected');
  assert.equal(getNextOrderStatus('collected'), null);

  const csv = buildCsvContent(['Name', 'Note'], [['Zorbas, Ledras', 'Quote "warm"']]);
  assert.equal(csv, 'Name,Note\n"Zorbas, Ledras","Quote ""warm"""');

  assert.equal(formatEur(4.5), '€4.50');
  assert.equal(formatEur(24850), '€24,850.00');
  assert.equal(formatEur(-21.5), '-€21.50');
});
