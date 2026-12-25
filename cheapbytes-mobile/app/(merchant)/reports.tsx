import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, SectionHeader, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness, Order } from '@/types/database';
import { formatEur, statusLabel } from '@/utils/commerce';

export default function MerchantReportsScreen() {
  const { merchantProfile, isConfigured } = useAuth();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured || !merchantProfile) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const biz = await MarketplaceService.getMerchantBusiness(merchantProfile.id);
      setBusiness(biz);
      if (biz) {
        const list = await MarketplaceService.listBusinessOrders(biz.id);
        setOrders(list);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load sales reports.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured, merchantProfile]);

  useEffect(() => {
    load();
  }, [load]);

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const collected = orders.filter((o) => o.status === 'collected');
  const grossFood = activeOrders.reduce((s, o) => s + Number(o.subtotal_eur), 0);
  const commissionCut = activeOrders.reduce((s, o) => s + Number(o.commission_eur), 0);
  const netPayout = activeOrders.reduce((s, o) => s + Number(o.merchant_payout_eur), 0);
  const vatLow = activeOrders.reduce((s, o) => s + Number(o.vat_low_eur), 0);
  const foodRescuedKg = collected.reduce((s, o) => s + Number(o.food_kg), 0);

  return (
    <Screen scroll={false}>
      <AppHeader
        title="Sales Reports"
        subtitle={business ? business.branch_name : 'Cyprus tax & payout ledger'}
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
            tintColor={Colors.secondary}
          />
        }
      >
        {!isConfigured ? <ConfigBanner /> : null}

        {loading ? (
          <StateView loading title="Compiling report" message="Calculating gross sales, 25% cut, and Cyprus VAT..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Report unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : (
          <>
            <View style={styles.kpiGrid}>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>GROSS FOOD SALES</Text>
                <Text style={styles.kpiValue}>{formatEur(grossFood)}</Text>
                <Text style={styles.kpiSub}>{activeOrders.length} active/completed orders</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>NET PAYOUT (75%)</Text>
                <Text style={[styles.kpiValue, { color: Colors.primary }]}>{formatEur(netPayout)}</Text>
                <Text style={styles.kpiSub}>After 25% fee</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>PLATFORM FEE (25%)</Text>
                <Text style={[styles.kpiValue, { color: Colors.secondary }]}>{formatEur(commissionCut)}</Text>
                <Text style={styles.kpiSub}>Excludes courier fee</Text>
              </Card>
              <Card style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>CYPRUS 5% VAT</Text>
                <Text style={styles.kpiValue}>{formatEur(vatLow)}</Text>
                <Text style={styles.kpiSub}>Extracted from food</Text>
              </Card>
            </View>

            <Card style={styles.impactCard}>
              <Ionicons name="leaf" size={24} color={Colors.primary} />
              <View style={styles.flex}>
                <Text style={Typography.title}>
                  {collected.length} Collections • {foodRescuedKg.toFixed(1)} kg Rescued
                </Text>
                <Text style={styles.kpiSub}>
                  Keep listings updated to avoid unsold inventory at closing time.
                </Text>
              </View>
            </Card>

            <AppButton
              title="Open Revenue Statistics"
              variant="secondary"
              icon="trending-up-outline"
              onPress={() => router.push('/(merchant)/revenue')}
            />

            <SectionHeader title="Order Breakdown" />
            {activeOrders.length === 0 ? (
              <StateView
                icon="bar-chart-outline"
                title="No sales yet"
                message="Completed and confirmed customer orders will appear in your ledger."
              />
            ) : (
              activeOrders.slice(0, 25).map((order) => (
                <Card key={order.id} style={styles.rowCard}>
                  <View style={styles.rowTop}>
                    <Text style={Typography.title}>{order.order_code}</Text>
                    <Badge
                      label={statusLabel(order.status)}
                      tone={order.status === 'collected' ? 'success' : 'terracotta'}
                    />
                  </View>
                  <View style={styles.rowBottom}>
                    <Text style={styles.rowMeta}>
                      Gross {formatEur(Number(order.subtotal_eur))} • Fee -{formatEur(Number(order.commission_eur))}
                    </Text>
                    <Text style={styles.rowNet}>{formatEur(Number(order.merchant_payout_eur))}</Text>
                  </View>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  kpiCard: { width: '48.5%', gap: 4, padding: Spacing.md },
  kpiLabel: { fontSize: 10, fontWeight: '800', color: Colors.outline, letterSpacing: 0.4 },
  kpiValue: { fontSize: 20, fontWeight: '800', color: Colors.onSurface },
  kpiSub: { fontSize: 11, color: Colors.onSurfaceVariant },
  impactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.successBg,
    borderColor: 'rgba(45, 106, 79, 0.2)',
  },
  rowCard: { gap: Spacing.xs, padding: Spacing.md },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowMeta: { fontSize: 12, color: Colors.onSurfaceVariant },
  rowNet: { fontSize: 15, fontWeight: '800', color: Colors.primary },
});
