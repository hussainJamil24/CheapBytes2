import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  ConfigBanner,
  FoodBagCard,
  SectionHeader,
  StateView,
} from '@/components/ui';
import { BRAND_LOGO } from '@/constants/media';
import { CYPRUS_CITIES, Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { useCart } from '@/features/orders/CartContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Category, FoodBag } from '@/types/database';

export default function CustomerExploreScreen() {
  const { profile, isConfigured } = useAuth();
  const { addItem } = useCart();

  const [city, setCity] = useState<string>(profile?.city || 'All');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [bags, setBags] = useState<FoodBag[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setError(null);
      const [cats, foodBags] = await Promise.all([
        MarketplaceService.listCategories(),
        MarketplaceService.listFoodBags({ city, categoryId: selectedCategory ?? undefined }),
      ]);
      setCategories(cats);
      setBags(foodBags);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load surplus food bags.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [city, isConfigured, selectedCategory]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <FlatList
        data={loading || error ? [] : bags}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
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
        ListHeaderComponent={
          <View style={{ gap: Spacing.md }}>
            {/* Top Brand Header */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image source={BRAND_LOGO} style={styles.logo} />
                <View>
                  <Text style={Typography.title}>CheapBytes</Text>
                  <Text style={styles.locText}>
                    {city === 'All' ? 'All Cyprus' : city} • Rescue Live
                  </Text>
                </View>
              </View>
              <View style={styles.topActions}>
                <Pressable
                  onPress={() => router.push('/(customer)/community')}
                  style={styles.iconBtn}
                  accessibilityLabel="Community feed"
                >
                  <Ionicons name="sparkles-outline" size={20} color={Colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => router.push('/(customer)/notifications')}
                  style={styles.iconBtn}
                  accessibilityLabel="Notifications"
                >
                  <Ionicons name="notifications-outline" size={20} color={Colors.onSurface} />
                </Pressable>
              </View>
            </View>

            {!isConfigured && <ConfigBanner />}

            {/* Search Bar Trigger */}
            <Pressable
              onPress={() => router.push('/(customer)/search')}
              style={styles.searchTrigger}
            >
              <Ionicons name="search-outline" size={19} color={Colors.outline} />
              <Text style={styles.searchPlaceholder}>
                Search bakeries, halloumi pies, Nicosia...
              </Text>
              <View style={styles.filterBadge}>
                <Ionicons name="options-outline" size={16} color={Colors.primary} />
              </View>
            </Pressable>

            {/* Hero Impact Strip */}
            <View style={styles.heroCard}>
              <Badge label="Save up to 70% daily" tone="olive" />
              <Text style={[Typography.h2, { marginTop: Spacing.sm }]}>
                Rescue fresh surplus food from local Cypriot kitchens
              </Text>
              <Text style={[Typography.caption, { color: Colors.onSurfaceVariant, marginTop: 4 }]}>
                Zero platform eco-fees • Instant QR counter pickup pass
              </Text>
            </View>

            {/* City Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {CYPRUS_CITIES.map((c) => {
                const active = city === c.key;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => setCity(c.key)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && { color: Colors.white }]}>{c.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Category Chips */}
            {categories.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <Pressable
                  onPress={() => setSelectedCategory(null)}
                  style={[styles.catChip, !selectedCategory && styles.catChipActive]}
                >
                  <Text style={[styles.catText, !selectedCategory && { color: Colors.white }]}>All Types</Text>
                </Pressable>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setSelectedCategory(active ? null : cat.id)}
                      style={[styles.catChip, active && styles.catChipActive]}
                    >
                      <Text style={[styles.catText, active && { color: Colors.white }]}>{cat.name_en}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <SectionHeader
              title="Available Surplus Bags"
              actionLabel="Map View"
              onAction={() => router.push('/(customer)/map')}
            />
          </View>
        }
        renderItem={({ item }) => (
          <FoodBagCard
            bag={item}
            onPress={() => router.push({ pathname: '/(customer)/bag/[id]', params: { id: item.id } })}
            onQuickAdd={() => addItem(item, 1)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading surplus bags..." message="Fetching live offers from Supabase." />
          ) : error ? (
            <StateView icon="cloud-offline-outline" title="Could not load offers" message={error} actionTitle="Retry" onAction={() => void load()} />
          ) : !isConfigured ? (
            <StateView
              icon="server-outline"
              title="Connect Supabase to browse live bags"
              message="Run the SQL migrations in supabase/migrations/ and add your project credentials to .env."
            />
          ) : (
            <StateView
              icon="basket-outline"
              title="No surplus bags right now"
              message="Try switching Cyprus city or check back before evening bakery closing hours."
              actionTitle="Reset Filters"
              onAction={() => {
                setCity('All');
                setSelectedCategory(null);
              }}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  logo: { width: 42, height: 42, borderRadius: Radius.md, backgroundColor: Colors.logoCream },
  locText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
  topActions: { flexDirection: 'row', gap: Spacing.xs },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTrigger: {
    minHeight: 48,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    paddingLeft: Spacing.md,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchPlaceholder: { flex: 1, fontSize: 14, color: Colors.outline },
  filterBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: '#edf5ef',
    borderRadius: Radius.xxl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primaryFixedDim,
  },
  chipsRow: { gap: Spacing.sm, paddingVertical: 2 },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  catChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
  },
  catChipActive: { backgroundColor: Colors.secondary },
  catText: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
});
