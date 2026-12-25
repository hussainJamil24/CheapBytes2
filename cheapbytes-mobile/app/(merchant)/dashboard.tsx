import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag, FoodBusiness, Order } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export default function MerchantDashboardScreen() {
  const { merchantProfile, isConfigured } = useAuth();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!isConfigured || !merchantProfile) {
      setLoading(false);
      return;
    }
    try {
      const biz = await MarketplaceService.getMerchantBusiness(merchantProfile.id);
      setBusiness(biz);
      if (biz) {
        const [bList, oList] = await Promise.all([
          MarketplaceService.listBusinessBags(biz.id),
          MarketplaceService.listBusinessOrders(biz.id),
        ]);
        setBags(bList);
        setOrders(oList);
      }
    } finally {
      setLoading(false);
    }
  }, [isConfigured, merchantProfile]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleOperational = async (next: boolean) => {
    if (!business) return;
    const updated = await MarketplaceService.upsertBusiness({
      id: business.id,
      merchant_id: business.merchant_id,
      name: business.name,
      is_operational: next,
    });
    setBusiness(updated);
  };

  const activeOrders = orders.filter((o) => o.status !== 'collected' && o.status !== 'cancelled').length;
  const grossRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.subtotal_eur), 0);
  const netRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.merchant_payout_eur), 0);

  return (
    <>
      <AppHeader title="Merchant Dashboard" subtitle={business?.name ?? 'Partner Portal'} />
      <Screen edges={['left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        {loading ? (
          <StateView loading title="Loading kitchen..." message="Syncing orders and stock." />
        ) : (
          <>
            <Card style={styles.opRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Badge
                  label={business?.kyc_status === 'verified' ? 'Verified Partner' : 'Pending KYC Review'}
                  tone={business?.kyc_status === 'verified' ? 'success' : 'warning'}
                />
                <Text style={Typography.h3}>{business?.name ?? 'Set up your bakery'}</Text>
                <Text style={Typography.caption}>
                  Window: {business?.pickup_window_start ?? '19:30'}–{business?.pickup_window_end ?? '21:00'}
                </Text>
              </View>
              {business && (
                <Switch
                  value={business.is_operational}
                  onValueChange={(v) => void toggleOperational(v)}
                  trackColor={{ true: Colors.primary, false: Colors.outlineVariant }}
                />
              )}
            </Card>

            <View style={styles.grid}>
              <Card style={styles.kpi}>
                <Text style={styles.kpiLabel}>GROSS SALES</Text>
                <Text style={styles.kpiValue}>{formatEur(grossRevenue)}</Text>
                <Text style={styles.kpiSub}>Net 75%: {formatEur(netRevenue)}</Text>
              </Card>
              <Card style={styles.kpi}>
                <Text style={styles.kpiLabel}>PENDING PICKUPS</Text>
                <Text style={[styles.kpiValue, { color: Colors.secondary }]}>{activeOrders}</Text>
                <Text style={styles.kpiSub}>{bags.filter((b) => b.is_active).length} live bags</Text>
              </Card>
            </View>

            <View style={styles.actions}>
              <AppButton title="+ Add Food Bag" variant="secondary" icon="add-circle-outline" onPress={() => router.push('/(merchant)/add-bag')} />
              <AppButton title="Scan Customer QR / PIN" icon="qr-code-outline" onPress={() => router.push('/(merchant)/scanner')} />
              <AppButton title="Available Listings" variant="outline" icon="pricetags-outline" onPress={() => router.push('/(merchant)/listings')} />
              <AppButton title="Revenue Statistics" variant="outline" icon="trending-up-outline" onPress={() => router.push('/(merchant)/revenue')} />
              <AppButton title="Business Profile" variant="outline" icon="storefront-outline" onPress={() => router.push('/(merchant)/business-profile')} />
              <AppButton title="Merchant Settings" variant="outline" icon="settings-outline" onPress={() => router.push('/(merchant)/settings')} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  opRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  grid: { flexDirection: 'row', gap: Spacing.sm },
  kpi: { flex: 1, gap: 4 },
  kpiLabel: { fontSize: 10, fontWeight: '800', color: Colors.outline, letterSpacing: 0.6 },
  kpiValue: { fontSize: 22, fontWeight: '800', color: Colors.primary },
  kpiSub: { fontSize: 11, color: Colors.onSurfaceVariant, fontWeight: '600' },
  actions: { gap: Spacing.sm },
});
