import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { AppHeader, FoodBagCard, StateView } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';

export default function MerchantAvailableListingsScreen() {
  const { merchantProfile } = useAuth();
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!merchantProfile) {
      setLoading(false);
      return;
    }
    MarketplaceService.getMerchantBusiness(merchantProfile.id)
      .then((b) => (b ? MarketplaceService.listBusinessBags(b.id) : []))
      .then((all) => setBags(all.filter((x) => x.is_active && x.stock_qty > 0)))
      .finally(() => setLoading(false));
  }, [merchantProfile]);

  return (
    <>
      <AppHeader title="Available Listings" subtitle="Currently visible to customers" showBack />
      <FlatList
        data={bags}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable>
            <FoodBagCard
              bag={item}
              onPress={() => router.push({ pathname: '/(merchant)/edit-bag/[id]', params: { id: item.id } })}
            />
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading..." message="Checking live listings." />
          ) : (
            <StateView icon="pricetags-outline" title="No active listings" message="Restock or add a new surplus bag." />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
});
