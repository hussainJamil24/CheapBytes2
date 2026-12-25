import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness, Order, OrderStatus } from '@/types/database';
import { formatEur, getNextOrderStatus, statusLabel } from '@/utils/commerce';

const FILTERS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Packing' },
  { key: 'ready', label: 'Ready' },
  { key: 'collected', label: 'Collected' },
];

function statusTone(status: OrderStatus) {
  if (status === 'collected') return 'success' as const;
  if (status === 'ready') return 'olive' as const;
  if (status === 'preparing' || status === 'confirmed') return 'terracotta' as const;
  if (status === 'cancelled') return 'error' as const;
  return 'warning' as const;
}

export default function MerchantOrdersScreen() {
  const { merchantProfile, isConfigured } = useAuth();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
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
      } else {
        setOrders([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured, merchantProfile]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdvance = async (order: Order) => {
    const next = getNextOrderStatus(order.status);
    if (!next) return;
    if (next === 'collected') {
      router.push({ pathname: '/(merchant)/scanner', params: { orderCode: order.order_code } });
      return;
    }
    try {
      setBusyId(order.id);
      await MarketplaceService.updateOrderStatus(order.id, next);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    } catch (e) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const activeCount = orders.filter((o) => o.status !== 'collected' && o.status !== 'cancelled').length;

  return (
    <Screen scroll={false}>
      <AppHeader
        title="Incoming Orders"
        subtitle={business ? `${business.branch_name} • ${activeCount} active` : 'Live pickup queue'}
        right={
          <Pressable
            onPress={() => router.push('/(merchant)/scanner')}
            style={styles.scanShortcut}
            accessibilityRole="button"
            accessibilityLabel="Open QR scanner"
          >
            <Ionicons name="qr-code-outline" size={20} color={Colors.white} />
          </Pressable>
        }
      />

      {!isConfigured ? (
        <View style={styles.padded}>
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
              <Pressable
                onPress={() => setFilter(item.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{item.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {loading ? (
        <StateView loading title="Loading orders" message="Fetching your branch pickup queue..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Queue unavailable" message={error} actionTitle="Retry" onAction={load} />
      ) : !business ? (
        <StateView
          icon="storefront-outline"
          title="Finish store setup"
          message="Create your branch profile before receiving surplus bag orders."
          actionTitle="Set Up Business"
          onAction={() => router.push('/(merchant)/business-profile')}
        />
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
              tintColor={Colors.secondary}
            />
          }
          ListEmptyComponent={
            <StateView
              icon="clipboard-outline"
              title="No orders in this queue"
              message="New customer reservations for your surplus bags will appear here automatically."
            />
          }
          renderItem={({ item }) => {
            const next = getNextOrderStatus(item.status);
            const itemCount = item.items?.reduce((acc, it) => acc + it.qty, 0) ?? 0;
            return (
              <Pressable onPress={() => router.push(`/(merchant)/order/${item.id}`)}>
                <Card style={styles.orderCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.flex}>
                      <Text style={Typography.title}>{item.order_code}</Text>
                      <Text style={styles.metaText} numberOfLines={1}>
                        {item.customer?.full_name ?? 'Customer'} • {itemCount} bag{itemCount === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <Badge label={statusLabel(item.status)} tone={statusTone(item.status)} />
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.infoItem}>
                      <Ionicons name="time-outline" size={14} color={Colors.outline} />
                      <Text style={styles.infoText}>{item.pickup_window}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="pricetag-outline" size={14} color={Colors.outline} />
                      <Text style={styles.infoText}>Shelf {item.shelf_label || 'A1'}</Text>
                    </View>
                  </View>

                  <View style={styles.cardBottom}>
                    <View>
                      <Text style={styles.totalText}>{formatEur(Number(item.total_eur))}</Text>
                      <Text style={styles.payoutText}>
                        Net payout {formatEur(Number(item.merchant_payout_eur))}
                      </Text>
                    </View>
                    {next ? (
                      <AppButton
                        title={
                          next === 'collected'
                            ? 'Scan / Collect'
                            : next === 'ready'
                              ? 'Mark Ready'
                              : next === 'preparing'
                                ? 'Start Packing'
                                : 'Confirm'
                        }
                        variant={next === 'collected' ? 'secondary' : 'primary'}
                        loading={busyId === item.id}
                        onPress={() => handleAdvance(item)}
                        style={styles.actionBtn}
                      />
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  padded: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  scanShortcut: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterWrap: { paddingVertical: Spacing.sm },
  filterRow: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  filterChip: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1,
    borderColor: 'rgba(28, 28, 24, 0.06)',
  },
  filterChipActive: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  filterText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  filterTextActive: { color: Colors.white },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  orderCard: { gap: Spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.sm },
  metaText: { fontSize: 13, color: Colors.onSurfaceVariant, marginTop: 2 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { fontSize: 12, fontWeight: '600', color: Colors.onSurfaceVariant },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(28, 28, 24, 0.06)',
  },
  totalText: { fontSize: 17, fontWeight: '800', color: Colors.onSurface },
  payoutText: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  actionBtn: { minHeight: 40, paddingHorizontal: Spacing.lg },
});
