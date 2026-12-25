import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { useCart } from '@/features/orders/CartContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export default function FoodBagDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { addItem } = useCart();

  const [bag, setBag] = useState<FoodBag | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    if (!id) return;
    MarketplaceService.getFoodBagById(id)
      .then((data) => setBag(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleToggleFav = async () => {
    if (!profile || !bag?.business_id) {
      Alert.alert('Sign In Required', 'Sign in to save favourite bakeries.');
      return;
    }
    try {
      const next = await MarketplaceService.toggleFavourite(profile.id, bag.business_id);
      setIsFav(next);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to update favourite.');
    }
  };

  if (loading) {
    return (
      <>
        <AppHeader title="Food Bag Details" showBack />
        <StateView loading title="Loading details..." message="Fetching live stock and pickup window." />
      </>
    );
  }

  if (!bag) {
    return (
      <>
        <AppHeader title="Food Bag Details" showBack />
        <StateView icon="alert-circle-outline" title="Bag Not Found" message="This listing may have sold out." />
      </>
    );
  }

  const images = bag.images && bag.images.length > 0
    ? bag.images.map((i) => i.public_url)
    : bag.business?.cover_image_url
      ? [bag.business.cover_image_url]
      : [];

  return (
    <>
      <AppHeader
        title="Mystery Bag Details"
        showBack
        right={
          <Pressable onPress={() => void handleToggleFav()} style={styles.favBtn}>
            <Ionicons
              name={isFav ? 'heart' : 'heart-outline'}
              size={22}
              color={isFav ? Colors.secondary : Colors.onSurface}
            />
          </Pressable>
        }
      />
      <Screen edges={['left', 'right']}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
          {images.map((uri, idx) => (
            <Image key={idx} source={{ uri }} style={styles.heroImg} resizeMode="cover" />
          ))}
        </ScrollView>

        <View style={styles.titleRow}>
          <Badge label={`-${bag.discount_pct}% OFF`} tone="terracotta" />
          <Badge label={`${bag.stock_qty} left`} tone={bag.stock_qty > 0 ? 'olive' : 'error'} />
        </View>

        <Text style={Typography.h1}>{bag.title}</Text>
        <Text style={styles.merchantLine}>
          {bag.business?.name} • {bag.business?.branch_name} ({bag.business?.city})
        </Text>

        <Card style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.sale}>{formatEur(Number(bag.sale_price_eur))}</Text>
            <Text style={styles.retail}>{formatEur(Number(bag.retail_price_eur))}</Text>
          </View>
          <Text style={styles.impactText}>
            Rescuing this bag saves ~{bag.food_weight_kg} kg of food and ~{bag.co2_offset_kg} kg CO₂e.
          </Text>
        </Card>

        <Card style={{ gap: Spacing.sm }}>
          <Text style={Typography.title}>What is inside?</Text>
          <Text style={[Typography.body, { color: Colors.onSurfaceVariant }]}>{bag.description}</Text>
          {bag.likely_items.length > 0 && (
            <View style={styles.tagsWrap}>
              {bag.likely_items.map((item) => (
                <Badge key={item} label={item} tone="neutral" />
              ))}
            </View>
          )}
          {bag.allergens.length > 0 && (
            <Text style={[Typography.caption, { color: Colors.tertiary }]}>
              Contains: {bag.allergens.join(', ')}
            </Text>
          )}
        </Card>

        <Card style={{ gap: 6 }}>
          <Text style={Typography.title}>Collection Window & Location</Text>
          <Text style={Typography.bodyMedium}>
            {bag.pickup_date_label}, {bag.pickup_window_start} – {bag.pickup_window_end}
          </Text>
          <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]}>
            {bag.business?.address}
          </Text>
          {bag.business?.parking_note ? (
            <Text style={[Typography.caption, { color: Colors.primary }]}>
              {bag.business.parking_note}
            </Text>
          ) : null}
        </Card>
      </Screen>

      <View style={styles.bottomBar}>
        <View style={styles.stepper}>
          <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={styles.stepBtn}>
            <Ionicons name="remove" size={18} color={Colors.onSurface} />
          </Pressable>
          <Text style={styles.stepQty}>{qty}</Text>
          <Pressable
            onPress={() => setQty((q) => Math.min(bag.stock_qty, q + 1))}
            style={styles.stepBtn}
          >
            <Ionicons name="add" size={18} color={Colors.onSurface} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
          <AppButton
            title={`Reserve • ${formatEur(Number(bag.sale_price_eur) * qty)}`}
            variant="secondary"
            disabled={bag.stock_qty === 0}
            onPress={() => {
              addItem(bag, qty);
              router.push('/(customer)/cart');
            }}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  favBtn: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  gallery: { height: 230, borderRadius: Radius.xl, overflow: 'hidden' },
  heroImg: { width: 340, height: 230, borderRadius: Radius.xl, marginRight: Spacing.sm },
  titleRow: { flexDirection: 'row', gap: Spacing.sm },
  merchantLine: { ...Typography.bodyMedium, color: Colors.primary },
  priceCard: { gap: Spacing.xs, backgroundColor: '#edf5ef' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
  sale: { fontSize: 28, fontWeight: '800', color: Colors.secondary },
  retail: { fontSize: 16, color: Colors.outline, textDecorationLine: 'line-through' },
  impactText: { fontSize: 12, fontWeight: '600', color: Colors.onPrimaryContainer },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surfaceLowest,
    borderTopWidth: 1,
    borderTopColor: 'rgba(28, 28, 24, 0.08)',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.pill,
    padding: 4,
  },
  stepBtn: { width: 36, height: 36, borderRadius: Radius.pill, backgroundColor: Colors.surfaceLowest, alignItems: 'center', justifyContent: 'center' },
  stepQty: { fontSize: 16, fontWeight: '800', minWidth: 22, textAlign: 'center' },
});
