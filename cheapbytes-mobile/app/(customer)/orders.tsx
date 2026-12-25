import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppHeader, Badge, Card, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Order } from '@/types/database';
import { formatEur, statusLabel } from '@/utils/commerce';

export default function CustomerOrdersScreen() {
  const { profile, isConfigured } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!isConfigured || !profile) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setOrders(await MarketplaceService.listCustomerOrders(profile.id));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <AppHeader title="Order History" subtitle="Track pickups & QR passes" />
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/(customer)/order/[id]', params: { id: item.id } })}
          >
            <Card style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={Typography.title}>{item.order_code}</Text>
                <Badge
                  label={statusLabel(item.status)}
                  tone={item.status === 'collected' ? 'success' : item.status === 'cancelled' ? 'error' : 'olive'}
                />
              </View>
              <Text style={Typography.bodyMedium}>{item.business?.name ?? 'Partner Kitchen'}</Text>
              <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]}>
                Window: {item.pickup_window} • PIN #{item.pickup_pin}
              </Text>
              <View style={[styles.rowBetween, { marginTop: 4 }]}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: Colors.secondary }}>
                  {formatEur(Number(item.total_eur))}
                </Text>
                <Pressable
                  onPress={() => router.push({ pathname: '/(customer)/qr-pass/[id]', params: { id: item.id } })}
                >
                  <Text style={styles.link}>Open QR Pass →</Text>
                </Pressable>
              </View>
            </Card>
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading orders..." message="Checking your reservations." />
          ) : !profile ? (
            <StateView
              icon="person-outline"
              title="Sign in to view orders"
              message="Your active pickup passes and history are protected by Supabase RLS."
              actionTitle="Sign In"
              onAction={() => router.push('/(auth)/login')}
            />
          ) : (
            <StateView
              icon="receipt-outline"
              title="No rescues yet"
              message="Reserve your first surplus bag to cut waste and save up to 70%."
              actionTitle="Explore Bags"
              onAction={() => router.push('/(customer)/explore')}
            />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontSize: 13, fontWeight: '800', color: Colors.primary },
});
