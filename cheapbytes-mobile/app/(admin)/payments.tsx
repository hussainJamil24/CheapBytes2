import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Card, ConfigBanner, Screen, SectionHeader, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Order } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export default function AdminPaymentsScreen() {
  const { isConfigured } = useAuth();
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
      const list = await MarketplaceService.adminListAllOrders();
      setOrders(list.filter((o) => o.status !== 'cancelled'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load financial overview.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const grossFood = orders.reduce((s, o) => s + Number(o.subtotal_eur), 0);
  const netCommission = orders.reduce((s, o) => s + Number(o.commission_eur), 0);
  const partnerPool = orders.reduce((s, o) => s + Number(o.merchant_payout_eur), 0);
  const deliveryFees = orders.reduce((s, o) => s + Number(o.delivery_fee_eur), 0);
  const vatLow = orders.reduce((s, o) => s + Number(o.vat_low_eur), 0);
  const vatStd = orders.reduce((s, o) => s + Number(o.vat_std_eur), 0);
  const onlineTotal = orders
    .filter((o) => o.payment_method === 'card' || o.payment_method === 'apple_pay')
    .reduce((s, o) => s + Number(o.total_eur), 0);
  const cashTotal = orders
    .filter((o) => o.payment_method === 'cash_pickup' || o.payment_method === 'cash_delivery')
    .reduce((s, o) => s + Number(o.total_eur), 0);

  return (
    <Screen scroll={false}>
      <AppHeader title="Payments & Tax" subtitle="25/75 reconciliation & Cyprus VAT" showBack />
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
          <StateView loading title="Loading ledger" message="Reconciling payouts, fees, and VAT..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Ledger unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : (
          <>
            <Card style={styles.heroCard}>
              <Text style={styles.heroLabel}>CHEAPBYTES NET COMMISSION (25%)</Text>
              <Text style={styles.heroVal}>{formatEur(netCommission)}</Text>
              <Text style={styles.heroSub}>Partner payout pool (75%): {formatEur(partnerPool)}</Text>
            </Card>

            <View style={styles.grid}>
              <Card style={styles.statCard}>
                <Text style={styles.statLab}>GROSS FOOD GMV</Text>
                <Text style={styles.statVal}>{formatEur(grossFood)}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLab}>COURIER FEES (0% CUT)</Text>
                <Text style={styles.statVal}>{formatEur(deliveryFees)}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLab}>CYPRUS 5% FOOD VAT</Text>
                <Text style={styles.statVal}>{formatEur(vatLow)}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLab}>CYPRUS 19% STD VAT</Text>
                <Text style={styles.statVal}>{formatEur(vatStd)}</Text>
              </Card>
            </View>

            <SectionHeader title="Payment Channel Mix" />
            <Card style={styles.channelCard}>
              <View style={styles.channelRow}>
                <Text style={Typography.bodyMedium}>Online (Card / Apple Pay)</Text>
                <Text style={styles.channelVal}>{formatEur(onlineTotal)}</Text>
              </View>
              <View style={styles.channelRow}>
                <Text style={Typography.bodyMedium}>Cash (Pickup / Delivery)</Text>
                <Text style={[styles.channelVal, { color: Colors.secondary }]}>{formatEur(cashTotal)}</Text>
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  heroCard: { backgroundColor: Colors.secondary, gap: 4 },
  heroLabel: { fontSize: 11, fontWeight: '800', color: Colors.secondaryFixed, letterSpacing: 0.6 },
  heroVal: { fontSize: 32, fontWeight: '800', color: Colors.white },
  heroSub: { fontSize: 13, color: Colors.secondaryFixed },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  statCard: { width: '48.5%', padding: Spacing.md, gap: 4 },
  statLab: { fontSize: 10, fontWeight: '800', color: Colors.outline },
  statVal: { fontSize: 19, fontWeight: '800', color: Colors.onSurface },
  channelCard: { gap: Spacing.sm },
  channelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  channelVal: { fontSize: 16, fontWeight: '800', color: Colors.primary },
});
