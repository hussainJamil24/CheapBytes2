import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag, Order } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export default function MerchantRevenueScreen() {
  const { merchantProfile, isConfigured } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured || !merchantProfile) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const biz = await MarketplaceService.getMerchantBusiness(merchantProfile.id);
      if (biz) {
        const [oList, bList] = await Promise.all([
          MarketplaceService.listBusinessOrders(biz.id),
          MarketplaceService.listBusinessBags(biz.id),
        ]);
        setOrders(oList.filter((o) => o.status !== 'cancelled'));
        setBags(bList);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load revenue statistics.');
    } finally {
      setLoading(false);
    }
  }, [isConfigured, merchantProfile]);

  useEffect(() => {
    load();
  }, [load]);

  const totalRevenue = orders.reduce((s, o) => s + Number(o.subtotal_eur), 0);
  const totalPayout = orders.reduce((s, o) => s + Number(o.merchant_payout_eur), 0);
  const avgOrder = orders.length > 0 ? totalRevenue / orders.length : 0;

  // Group last 4 weekly buckets from order created_at timestamps
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const buckets = [3, 2, 1, 0].map((weeksAgo) => {
    const start = now - (weeksAgo + 1) * weekMs;
    const end = now - weeksAgo * weekMs;
    const sum = orders
      .filter((o) => {
        const ts = new Date(o.created_at).getTime();
        return ts >= start && ts < end;
      })
      .reduce((s, o) => s + Number(o.subtotal_eur), 0);
    return { label: `W${4 - weeksAgo}`, sum };
  });
  const maxBucket = Math.max(1, ...buckets.map((b) => b.sum));

  const bagKindMap = new Map(bags.map((b) => [b.id, b.bag_kind]));
  let mysteryTotal = 0;
  let individualTotal = 0;
  for (const order of orders) {
    for (const item of order.items ?? []) {
      const amt = Number(item.unit_sale_price_eur) * item.qty;
      if (bagKindMap.get(item.food_bag_id) === 'individual') individualTotal += amt;
      else mysteryTotal += amt;
    }
  }
  const splitDenom = Math.max(1, mysteryTotal + individualTotal);
  const mysteryPct = Math.round((mysteryTotal / splitDenom) * 100);
  const individualPct = Math.max(0, 100 - mysteryPct);

  return (
    <Screen scroll={false}>
      <AppHeader title="Revenue Statistics" subtitle="4-week partner performance" showBack />
      <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.content}>
        {!isConfigured ? <ConfigBanner /> : null}
        {loading ? (
          <StateView loading title="Loading analytics" message="Aggregating weekly revenue..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Analytics unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : (
          <>
            <Card style={styles.heroCard}>
              <Text style={styles.heroLabel}>PARTNER PAYOUT POOL (75%)</Text>
              <Text style={styles.heroValue}>{formatEur(totalPayout)}</Text>
              <Text style={styles.heroSub}>
                Gross {formatEur(totalRevenue)} • Avg order {formatEur(avgOrder)}
              </Text>
            </Card>

            <Card style={styles.chartCard}>
              <Text style={Typography.h3}>Weekly Gross Sales (Last 4 Weeks)</Text>
              <View style={styles.barRow}>
                {buckets.map((b) => {
                  const pct = Math.max(6, Math.round((b.sum / maxBucket) * 100));
                  return (
                    <View key={b.label} style={styles.barCol}>
                      <Text style={styles.barVal}>{b.sum > 0 ? formatEur(b.sum) : '€0'}</Text>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { height: `${pct}%` }]} />
                      </View>
                      <Text style={styles.barLabel}>{b.label}</Text>
                    </View>
                  );
                })}
              </View>
            </Card>

            <Card style={styles.splitCard}>
              <Text style={Typography.h3}>Category Sales Breakdown</Text>
              <View style={styles.progressItem}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressTitle}>Mystery Bags</Text>
                  <Text style={styles.progressVal}>
                    {formatEur(mysteryTotal)} ({mysteryPct}%)
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${mysteryPct}%`, backgroundColor: Colors.secondary }]} />
                </View>
              </View>
              <View style={styles.progressItem}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressTitle}>Individual Surplus Items</Text>
                  <Text style={styles.progressVal}>
                    {formatEur(individualTotal)} ({individualPct}%)
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${individualPct}%`, backgroundColor: Colors.primary }]} />
                </View>
              </View>
            </Card>
          </>
        )}
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  heroCard: { backgroundColor: Colors.primary, gap: 4 },
  heroLabel: { fontSize: 11, fontWeight: '800', color: Colors.primaryFixed, letterSpacing: 0.6 },
  heroValue: { fontSize: 32, fontWeight: '800', color: Colors.white },
  heroSub: { fontSize: 13, color: Colors.primaryFixed },
  chartCard: { gap: Spacing.lg },
  barRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 170 },
  barCol: { flex: 1, alignItems: 'center', gap: 6, height: '100%' },
  barVal: { fontSize: 10, fontWeight: '700', color: Colors.onSurfaceVariant },
  barTrack: {
    flex: 1,
    width: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainer,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', backgroundColor: Colors.secondary, borderRadius: Radius.sm },
  barLabel: { fontSize: 12, fontWeight: '800', color: Colors.onSurface },
  splitCard: { gap: Spacing.md },
  progressItem: { gap: 6 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTitle: { fontSize: 13, fontWeight: '700', color: Colors.onSurface },
  progressVal: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  track: { height: 10, borderRadius: Radius.pill, backgroundColor: Colors.surfaceContainer, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
