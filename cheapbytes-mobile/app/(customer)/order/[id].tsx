import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppButton, AppHeader, Badge, Card, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Order } from '@/types/database';
import { formatEur, statusLabel } from '@/utils/commerce';

export default function CustomerOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewComment, setReviewComment] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    MarketplaceService.getOrderById(id)
      .then((o) => setOrder(o))
      .finally(() => setLoading(false));
  }, [id]);

  const submitReview = async () => {
    if (!order || !profile) return;
    setSubmitting(true);
    try {
      await MarketplaceService.createReview({
        customerId: profile.id,
        businessId: order.business_id,
        orderId: order.id,
        rating,
        freshnessTag: 'Fresh out of oven',
        valueTag: 'Great surplus deal',
        comment: reviewComment.trim() || undefined,
        sharedToCommunity: true,
      });
      Alert.alert('Review Shared', 'Thank you for rating your rescue!');
      setReviewComment('');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <AppHeader title="Order Details" showBack />
        <StateView loading title="Loading order..." message="Fetching receipt & items." />
      </>
    );
  }

  if (!order) {
    return (
      <>
        <AppHeader title="Order Details" showBack />
        <StateView icon="receipt-outline" title="Order Not Found" message="Unable to locate this order." />
      </>
    );
  }

  return (
    <>
      <AppHeader title="Order Details" subtitle={order.order_code} showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <Text style={Typography.h3}>{order.business?.name ?? 'Partner Bakery'}</Text>
            <Badge label={statusLabel(order.status)} tone={order.status === 'collected' ? 'success' : 'olive'} />
          </View>
          <Text style={Typography.caption}>{order.business?.address}</Text>
          <Text style={Typography.caption}>Window: {order.pickup_window} • {order.shelf_label}</Text>
        </Card>

        <Card style={{ gap: Spacing.sm }}>
          <Text style={Typography.title}>Items Rescued</Text>
          {(order.items ?? []).map((it) => (
            <View key={it.id} style={styles.rowBetween}>
              <Text style={Typography.body}>{it.qty}× {it.title_snapshot}</Text>
              <Text style={Typography.bodyMedium}>{formatEur(Number(it.unit_sale_price_eur) * it.qty)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={Typography.bodyMedium}>Total Paid</Text>
            <Text style={[Typography.h3, { color: Colors.secondary }]}>{formatEur(Number(order.total_eur))}</Text>
          </View>
          <Text style={styles.smallNote}>
            Saved {formatEur(Number(order.savings_eur))} • {order.food_kg} kg food • Cyprus 5% VAT {formatEur(Number(order.vat_low_eur))}
          </Text>
        </Card>

        <AppButton
          title="Open QR Collection Pass"
          icon="qr-code-outline"
          onPress={() => router.push({ pathname: '/(customer)/qr-pass/[id]', params: { id: order.id } })}
        />

        <Card style={{ gap: Spacing.md }}>
          <Text style={Typography.title}>Rate Your Rescue</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <AppButton
                key={star}
                title={`${star}★`}
                variant={rating === star ? 'secondary' : 'outline'}
                onPress={() => setRating(star)}
                style={{ flex: 1, minHeight: 40, paddingHorizontal: 0 }}
              />
            ))}
          </View>
          <InputField
            label="Share your haul note"
            placeholder="Warm halloumi pies and sourdough loaf!"
            multiline
            value={reviewComment}
            onChangeText={setReviewComment}
          />
          <AppButton title="Submit Review to Community" loading={submitting} onPress={() => void submitReview()} />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: 1, backgroundColor: Colors.surfaceContainer, marginVertical: 4 },
  smallNote: { fontSize: 11, color: Colors.outline },
});
