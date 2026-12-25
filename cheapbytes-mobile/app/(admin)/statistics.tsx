import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Card, ConfigBanner, Screen, SectionHeader, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness, Order } from '@/types/database';
import { formatEur } from '@/utils/commerce';

const HUBS = ['Nicosia', 'Limassol', 'Larnaca', 'Paphos'] as const;

export default function AdminStatisticsScreen() {
  const { isConfigured } = useAuth();
  const [businesses, setBusinesses] = useState<FoodBusiness[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const [bList, oList] = await Promise.all([
        MarketplaceService.adminListAllBusinesses(),
        MarketplaceService.adminListAllOrders(),
      ]);
      setBusinesses(bList);
      setOrders(oList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load platform statistics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const collected = orders.filter((o) => o.status === 'collected');
  const foodKg = collected.reduce((s, o) => s + Number(o.food_kg), 0);
  const co2Kg = collected.reduce((s, o) => s + Number(o.co2_kg), 0);
  const completionRate = activeOrders.length > 0 ? Math.round((collected.length / activeOrders.length) * 100) : 0;
  const totalGmv = Math.max(1, activeOrders.reduce((s, o) => s + Number(o.subtotal_eur), 0));

  const cityStats = HUBS.map((city) => {
    const partners = businesses.filter((b) => b.city === city).length;
    const gmv = activeOrders
      .filter((o) => o.business?.city === city)
      .reduce((s, o) => s + Number(o.subtotal_eur), 0);
    const pct = Math.round((gmv / totalGmv) * 100);
    return { city, partners, gmv, pct };
  });

  return (
    <Screen scroll={false}>
      <AppHeader title="Platform Statistics" subtitle="Cyprus impact & regional hubs" showBack />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={Colors.primary}
          />
        }
      >
        {!isConfigured ? <ConfigBanner /> : null}
        {loading ? (
          <StateView loading title="Computing metrics" message="Aggregating rescued food and CO₂e across Cyprus..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Statistics unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : (
          <>
            <Card style={styles.impactCard}>
              <Text style={styles.impactTitle}>Cyprus Sustainability Impact</Text>
              <View style={styles.impactRow}>
                <View style={styles.impactCol}>
                  <Text style={styles.impactVal}>{foodKg.toFixed(1)} kg</Text>
                  <Text style={styles.impactLab}>Surplus Rescued</Text>
                </View>
                <View style={styles.impactCol}>
                  <Text style={styles.impactVal}>{co2Kg.toFixed(1)} kg</Text>
                  <Text style={styles.impactLab}>CO₂e Avoided</Text>
                </View>
                <View style={styles.impactCol}>
                  <Text style={styles.impactVal}>{completionRate}%</Text>
                  <Text style={styles.impactLab}>Collected</Text>
                </View>
              </View>
            </Card>

            <SectionHeader title="Regional Hub Breakdown" />
            <Card style={styles.hubCard}>
              {cityStats.map((hub) => (
                <View key={hub.city} style={styles.hubItem}>
                  <View style={styles.hubTop}>
                    <View>
                      <Text style={Typography.title}>{hub.city}</Text>
                      <Text style={styles.hubMeta}>
                        {hub.partners} partner kitchen{hub.partners === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <View style={styles.alignRight}>
                      <Text style={styles.hubGmv}>{formatEur(hub.gmv)}</Text>
                      <Text style={styles.hubMeta}>{hub.pct}% share</Text>
                    </View>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.max(4, hub.pct)}%` }]} />
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  impactCard: { backgroundColor: Colors.primary, gap: Spacing.md },
  impactTitle: { fontSize: 16, fontWeight: '800', color: Colors.white },
  impactRow: { flexDirection: 'row', gap: Spacing.sm },
  impactCol: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  impactVal: { fontSize: 19, fontWeight: '800', color: Colors.white },
  impactLab: { fontSize: 11, fontWeight: '700', color: Colors.primaryFixed, marginTop: 2 },
  hubCard: { gap: Spacing.lg },
  hubItem: { gap: 6 },
  hubTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hubMeta: { fontSize: 12, color: Colors.outline },
  alignRight: { alignItems: 'flex-end' },
  hubGmv: { fontSize: 15, fontWeight: '800', color: Colors.onSurface },
  track: { height: 10, borderRadius: Radius.pill, backgroundColor: Colors.surfaceContainer, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill, backgroundColor: Colors.secondary },
});
