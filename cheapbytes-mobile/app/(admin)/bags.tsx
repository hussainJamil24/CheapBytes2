import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export default function AdminBagsScreen() {
  const { isConfigured } = useAuth();
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const list = await MarketplaceService.adminListAllBags();
      setBags(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load food bag listings.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (bag: FoodBag) => {
    const nextActive = !bag.is_active;
    try {
      setBusyId(bag.id);
      await MarketplaceService.saveFoodBag({
        id: bag.id,
        business_id: bag.business_id,
        is_active: nextActive,
      });
      setBags((prev) => prev.map((b) => (b.id === bag.id ? { ...b, is_active: nextActive } : b)));
    } catch (e) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update listing visibility.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen scroll={false}>
      <AppHeader title="Food Bag Monitor" subtitle={`${bags.length} total listings`} showBack />
      {!isConfigured ? (
        <View style={styles.topPad}>
          <ConfigBanner />
        </View>
      ) : null}

      {loading ? (
        <StateView loading title="Loading listings" message="Auditing active and locked surplus bags..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Listings unavailable" message={error} actionTitle="Retry" onAction={load} />
      ) : (
        <FlatList
          data={bags}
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
            <StateView icon="basket-outline" title="No food bags listed" message="Partner surplus bags will appear here for monitoring." />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.flex}>
                  <Text style={Typography.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.muted}>
                    {item.business?.name ?? 'Partner'} • {item.business?.city ?? 'Cyprus'}
                  </Text>
                </View>
                <Badge
                  label={item.is_active ? `${item.stock_qty} live` : 'Locked'}
                  tone={item.is_active ? 'success' : 'neutral'}
                />
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.price}>
                  {formatEur(Number(item.sale_price_eur))}{' '}
                  <Text style={styles.strike}>{formatEur(Number(item.retail_price_eur))}</Text>
                </Text>
                <Badge label={`-${item.discount_pct}%`} tone="terracotta" />
              </View>
              <AppButton
                title={item.is_active ? 'Lock / Hide Listing' : 'Restore Listing'}
                variant={item.is_active ? 'outline' : 'primary'}
                loading={busyId === item.id}
                onPress={() => toggleActive(item)}
                style={styles.btn}
              />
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
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { gap: Spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  muted: { fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: 16, fontWeight: '800', color: Colors.secondary },
  strike: { fontSize: 12, color: Colors.outline, textDecorationLine: 'line-through', fontWeight: '500' },
  btn: { minHeight: 40, marginTop: 4 },
});
