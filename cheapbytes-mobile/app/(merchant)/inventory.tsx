import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';
import { applyStockDelta, formatEur } from '@/utils/commerce';

export default function MerchantInventoryScreen() {
  const { merchantProfile, isConfigured } = useAuth();
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!isConfigured || !merchantProfile) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const biz = await MarketplaceService.getMerchantBusiness(merchantProfile.id);
      if (biz) setBags(await MarketplaceService.listBusinessBags(biz.id));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured, merchantProfile]);

  useEffect(() => {
    void load();
  }, [load]);

  const adjustStock = async (bag: FoodBag, delta: number) => {
    const next = applyStockDelta(bag.stock_qty, delta, bag.is_active, true);
    try {
      await MarketplaceService.saveFoodBag({
        id: bag.id,
        business_id: bag.business_id,
        stock_qty: next.stockQty,
        is_active: next.isActive,
      });
      setBags((prev) =>
        prev.map((b) =>
          b.id === bag.id ? { ...b, stock_qty: next.stockQty, is_active: next.isActive } : b,
        ),
      );
      if (next.autoLocked) {
        Alert.alert('Zero-Stock Shield', `"${bag.title}" reached 0 stock and was auto-locked.`);
      }
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Unable to update stock.');
    }
  };

  return (
    <>
      <AppHeader
        title="Inventory Management"
        subtitle="Zero-Stock Shield auto-locks at 0"
        right={
          <Pressable onPress={() => router.push('/(merchant)/add-bag')} style={styles.addBtn}>
            <Ionicons name="add" size={22} color={Colors.white} />
          </Pressable>
        }
      />
      <FlatList
        data={bags}
        keyExtractor={(b) => b.id}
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
        renderItem={({ item }) => {
          const locked = item.stock_qty === 0 || !item.is_active;
          return (
            <Card style={{ gap: Spacing.sm }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.title, { flex: 1 }]} numberOfLines={1}>{item.title}</Text>
                <Badge label={locked ? 'Zero-Stock Locked' : `${item.stock_qty} Live`} tone={locked ? 'error' : 'success'} />
              </View>
              <Text style={Typography.caption}>
                {formatEur(Number(item.sale_price_eur))} (was {formatEur(Number(item.retail_price_eur))}) • Shelf {item.shelf_code}
              </Text>
              <View style={styles.rowBetween}>
                <View style={styles.stepper}>
                  <Pressable onPress={() => void adjustStock(item, -1)} style={styles.stepBtn}>
                    <Ionicons name="remove" size={18} color={Colors.onSurface} />
                  </Pressable>
                  <Text style={styles.qty}>{item.stock_qty}</Text>
                  <Pressable onPress={() => void adjustStock(item, 1)} style={styles.stepBtn}>
                    <Ionicons name="add" size={18} color={Colors.onSurface} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', gap: Spacing.xs }}>
                  {locked && (
                    <AppButton
                      title="+4"
                      variant="primary"
                      onPress={() => void adjustStock(item, 4)}
                      style={{ minHeight: 38, paddingHorizontal: Spacing.md }}
                    />
                  )}
                  <AppButton
                    title="Edit"
                    variant="outline"
                    onPress={() => router.push({ pathname: '/(merchant)/edit-bag/[id]', params: { id: item.id } })}
                    style={{ minHeight: 38, paddingHorizontal: Spacing.md }}
                  />
                </View>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading inventory..." message="Syncing surplus bags." />
          ) : (
            <StateView
              icon="cube-outline"
              title="No listings yet"
              message="Add your first Mystery Bag to start rescuing evening surplus."
              actionTitle="Add Food Bag"
              onAction={() => router.push('/(merchant)/add-bag')}
            />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  addBtn: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.surfaceContainer, borderRadius: Radius.pill, padding: 3 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.surfaceLowest, alignItems: 'center', justifyContent: 'center' },
  qty: { fontSize: 16, fontWeight: '800', minWidth: 20, textAlign: 'center' },
});
