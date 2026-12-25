import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, Badge, Card, ConfigBanner, Screen, SectionHeader, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag, FoodBusiness, Order, Profile } from '@/types/database';
import { formatEur } from '@/utils/commerce';

const QUICK_LINKS: Array<{
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  tone: string;
}> = [
  { title: 'KYC Verification', subtitle: 'Review partner docs', icon: 'shield-checkmark-outline', route: '/(admin)/verification', tone: Colors.secondary },
  { title: 'Customer Directory', subtitle: 'Accounts & access', icon: 'people-outline', route: '/(admin)/customers', tone: Colors.primary },
  { title: 'Food Bag Monitor', subtitle: 'Listings & stock locks', icon: 'basket-outline', route: '/(admin)/bags', tone: Colors.primary },
  { title: 'Payments Ledger', subtitle: '25/75 & Cyprus VAT', icon: 'wallet-outline', route: '/(admin)/payments', tone: Colors.secondary },
  { title: 'Platform Statistics', subtitle: 'City hubs & CO₂e', icon: 'analytics-outline', route: '/(admin)/statistics', tone: Colors.primary },
  { title: 'Discount Rules', subtitle: 'Promos & price floors', icon: 'pricetag-outline', route: '/(admin)/discounts', tone: Colors.secondary },
];

export default function AdminDashboardScreen() {
  const { isConfigured, profile } = useAuth();
  const [businesses, setBusinesses] = useState<FoodBusiness[]>([]);
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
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
      const [bList, fList, oList, cList] = await Promise.all([
        MarketplaceService.adminListAllBusinesses(),
        MarketplaceService.adminListAllBags(),
        MarketplaceService.adminListAllOrders(),
        MarketplaceService.adminListProfiles('customer'),
      ]);
      setBusinesses(bList);
      setBags(fList);
      setOrders(oList);
      setCustomers(cList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load admin metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const gmv = activeOrders.reduce((s, o) => s + Number(o.subtotal_eur), 0);
  const netCut = activeOrders.reduce((s, o) => s + Number(o.commission_eur), 0);
  const payoutPool = activeOrders.reduce((s, o) => s + Number(o.merchant_payout_eur), 0);
  const pendingKyc = businesses.filter((b) => b.kyc_status === 'pending' || b.kyc_status === 'info_requested').length;
  const activeBags = bags.filter((b) => b.is_active && b.stock_qty > 0).length;

  return (
    <Screen scroll={false}>
      <AppHeader
        title="CheapBytes Admin"
        subtitle={profile?.email ?? 'Cyprus platform command'}
        right={<Badge label="25% Rule" tone="terracotta" />}
      />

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
          <StateView loading title="Loading overview" message="Syncing island-wide GMV, partners, and KYC queue..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Dashboard unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : (
          <>
            <Card style={styles.heroCard}>
              <Text style={styles.heroLabel}>CYPRUS GROSS MERCHANDISE VALUE</Text>
              <Text style={styles.heroValue}>{formatEur(gmv)}</Text>
              <View style={styles.splitRow}>
                <View style={styles.splitBox}>
                  <Text style={styles.splitLabel}>25% Net Cut</Text>
                  <Text style={styles.splitCut}>{formatEur(netCut)}</Text>
                </View>
                <View style={styles.splitBox}>
                  <Text style={styles.splitLabel}>75% Partner Pool</Text>
                  <Text style={styles.splitPayout}>{formatEur(payoutPool)}</Text>
                </View>
              </View>
            </Card>

            <View style={styles.kpiRow}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiVal}>{pendingKyc}</Text>
                <Text style={styles.kpiLab}>Pending KYC</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiVal}>{activeBags}</Text>
                <Text style={styles.kpiLab}>Active Bags</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiVal}>{customers.length}</Text>
                <Text style={styles.kpiLab}>Customers</Text>
              </Card>
            </View>

            {pendingKyc > 0 ? (
              <Pressable onPress={() => router.push('/(admin)/verification')}>
                <Card style={styles.urgentCard}>
                  <Ionicons name="alert-circle" size={22} color={Colors.secondary} />
                  <View style={styles.flex}>
                    <Text style={Typography.title}>
                      {pendingKyc} Partner KYC Application{pendingKyc === 1 ? '' : 's'}
                    </Text>
                    <Text style={styles.muted}>Tap to inspect VAT numbers and approve kitchens.</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.secondary} />
                </Card>
              </Pressable>
            ) : null}

            <SectionHeader title="Admin Controls" />
            <View style={styles.grid}>
              {QUICK_LINKS.map((item) => (
                <Pressable
                  key={item.route}
                  onPress={() => router.push(item.route as any)}
                  style={styles.gridItem}
                >
                  <Card style={styles.linkCard}>
                    <Ionicons name={item.icon} size={22} color={item.tone} />
                    <Text style={Typography.bodyMedium} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.linkSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </Card>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  heroCard: { backgroundColor: Colors.primary, gap: Spacing.sm },
  heroLabel: { fontSize: 11, fontWeight: '800', color: Colors.primaryFixed, letterSpacing: 0.6 },
  heroValue: { fontSize: 34, fontWeight: '800', color: Colors.white },
  splitRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: 4 },
  splitBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 2,
  },
  splitLabel: { fontSize: 11, fontWeight: '700', color: Colors.primaryFixed },
  splitCut: { fontSize: 17, fontWeight: '800', color: Colors.logoCream },
  splitPayout: { fontSize: 17, fontWeight: '800', color: Colors.white },
  kpiRow: { flexDirection: 'row', gap: Spacing.sm },
  kpiCard: { flex: 1, alignItems: 'center', gap: 2, padding: Spacing.md },
  kpiVal: { fontSize: 22, fontWeight: '800', color: Colors.onSurface },
  kpiLab: { fontSize: 11, fontWeight: '700', color: Colors.outline },
  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.secondaryFixed,
    borderColor: Colors.secondary,
  },
  muted: { fontSize: 12, color: Colors.onSurfaceVariant },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  gridItem: { width: '48.5%' },
  linkCard: { gap: 4, padding: Spacing.md },
  linkSub: { fontSize: 11, color: Colors.outline },
});
