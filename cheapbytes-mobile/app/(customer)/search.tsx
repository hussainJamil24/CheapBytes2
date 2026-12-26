import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, FoodBagCard, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { useCart } from '@/features/orders/CartContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';

export default function CustomerSearchScreen() {
  const { isConfigured } = useAuth();
  const { addItem } = useCart();

  const [query, setQuery] = useState('');
  const [mysteryOnly, setMysteryOnly] = useState(false);
  const [underFive, setUnderFive] = useState(false);
  const [vegetarianOnly, setVegetarianOnly] = useState(false);
  const [minDiscount, setMinDiscount] = useState(0);
  const [results, setResults] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = async () => {
    if (!isConfigured) return;
    setLoading(true);
    setSearched(true);
    try {
      const rows = await MarketplaceService.listFoodBags({
        query,
        mysteryOnly,
        underFive,
        vegetarianOnly,
        minDiscount,
      });
      setResults(rows);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Search & Filters" subtitle="Find surplus bags across Cyprus" showBack />
      <Screen scroll={false} edges={['bottom', 'left', 'right']}>
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <Card style={{ gap: Spacing.md }}>
              <InputField
                label="Search"
                icon="search-outline"
                placeholder="Sourdough, spanakopita, Zorbas..."
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                onSubmitEditing={() => void runSearch()}
              />
              <View style={styles.toggleRow}>
                {[
                  { label: 'Mystery Only', active: mysteryOnly, toggle: () => setMysteryOnly((v) => !v) },
                  { label: 'Under €5', active: underFive, toggle: () => setUnderFive((v) => !v) },
                  { label: 'Vegetarian', active: vegetarianOnly, toggle: () => setVegetarianOnly((v) => !v) },
                ].map((f) => (
                  <Pressable
                    key={f.label}
                    onPress={f.toggle}
                    style={[styles.pill, f.active && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, f.active && { color: Colors.white }]}>{f.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.filterLabel}>Minimum Discount</Text>
                <View style={styles.toggleRow}>
                  {[0, 50, 60, 70].map((pct) => (
                    <Pressable
                      key={pct}
                      onPress={() => setMinDiscount(pct)}
                      style={[styles.pill, minDiscount === pct && styles.pillSecondary]}
                    >
                      <Text style={[styles.pillText, minDiscount === pct && { color: Colors.white }]}>
                        {pct === 0 ? 'Any' : `${pct}%+`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <AppButton title="Apply Filters" onPress={() => void runSearch()} loading={loading} icon="search-outline" />
            </Card>
          }
          renderItem={({ item }) => (
            <FoodBagCard
              bag={item}
              onPress={() => router.push({ pathname: '/(customer)/bag/[id]', params: { id: item.id } })}
              onQuickAdd={() => addItem(item, 1)}
            />
          )}
          ListEmptyComponent={
            searched && !loading ? (
              <StateView
                icon="search-outline"
                title="No matching bags"
                message="Try widening your discount or price filters."
              />
            ) : undefined
          }
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  filterLabel: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  pill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
  },
  pillActive: { backgroundColor: Colors.primary },
  pillSecondary: { backgroundColor: Colors.secondary },
  pillText: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
});
