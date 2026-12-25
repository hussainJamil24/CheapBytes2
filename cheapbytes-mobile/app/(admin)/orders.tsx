import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Order, OrderStatus } from '@/types/database';
import { formatEur, statusLabel } from '@/utils/commerce';

const FILTERS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'ready', label: 'Ready' },
  { key: 'collected', label: 'Collected' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function AdminOrdersScreen() {
  const { isConfigured } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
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
      setOrders(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load platform orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <Screen scroll={false}>
      <AppHeader title="Platform Orders" subtitle={`${orders.length} island-wide transactions`} />
      {!isConfigured ? (
        <View style={styles.topPad}>
          <ConfigBanner />
        </View>
      ) : null}

      <View style={styles.filterWrap}>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const active = filter === item.key;
            return (
              <Pressable onPress={() => setFilter(item.key)} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {loading ? (
        <StateView loading title="Loading orders" message="Fetching platform order ledger..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Orders unavailable" message={error} actionTitle="Retry" onAction={load} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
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
          ListEmptyComponent={
            <StateView icon="receipt-outline" title="No orders found" message="Transactions across Cyprus hubs will appear here." />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.flex}>
                  <Text style={Typography.title}>{item.order_code}</Text>
                  <Text style={styles.muted}>
                    {item.business?.name ?? 'Partner'} • {item.business?.city ?? 'Cyprus'}
                  </Text>
                </View>
                <Badge
                  label={statusLabel(item.status)}
                  tone={
                    item.status === 'collected'
                      ? 'success'
                      : item.status === 'cancelled'
                        ? 'error'
                        : 'terracotta'
                  }
                />
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.meta}>
                  Customer: {item.customer?.full_name ?? 'Rescuer'} • {item.payment_method.replace('_', ' ')}
                </Text>
                <View style={styles.rightTotals}>
                  <Text style={styles.total}>{formatEur(Number(item.total_eur))}</Text>
                  <Text style={styles.cut}>+{formatEur(Number(item.commission_eur))} cut</Text>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topPad: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  filterWrap: { paddingVertical: Spacing.sm },
  filterRow: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  chipTextActive: { color: Colors.white },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { gap: Spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  muted: { fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 2 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(28, 28, 24, 0.06)',
    paddingTop: Spacing.xs,
  },
  meta: { fontSize: 12, color: Colors.outline, flex: 1 },
  rightTotals: { alignItems: 'flex-end' },
  total: { fontSize: 15, fontWeight: '800', color: Colors.onSurface },
  cut: { fontSize: 11, fontWeight: '700', color: Colors.secondary },
});
