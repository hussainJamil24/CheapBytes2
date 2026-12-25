import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { useCart } from '@/features/orders/CartContext';
import { MarketplaceService } from '@/services/marketplace';
import { schedulePickupReminder } from '@/services/notifications';
import type { PaymentMethod } from '@/types/database';
import { formatEur } from '@/utils/commerce';

const METHODS: Array<{ key: PaymentMethod; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'apple_pay', title: 'Apple Pay / Card Online', sub: 'Requires Stripe Edge Function in production', icon: 'card-outline' },
  { key: 'cash_pickup', title: 'Cash on Collection', sub: 'Pay in cash at the bakery counter', icon: 'cash-outline' },
  { key: 'cash_delivery', title: 'Cash on Delivery', sub: 'Eco-courier collects upon arrival', icon: 'bicycle-outline' },
];

export default function CustomerCheckoutScreen() {
  const { profile, isConfigured } = useAuth();
  const { items, businessId, fulfilmentType, totals, clearCart } = useCart();

  const [method, setMethod] = useState<PaymentMethod>('cash_pickup');
  const [promoInput, setPromoInput] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePlaceOrder = async () => {
    if (!profile) {
      Alert.alert('Sign In Required', 'Please sign in to place a reservation.', [
        { text: 'Go to Login', onPress: () => router.push('/(auth)/login') },
      ]);
      return;
    }
    if (!businessId || items.length === 0) {
      Alert.alert('Cart Empty', 'Add a surplus bag before checking out.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await MarketplaceService.createOrderAtomic({
        businessId,
        items: items.map((i) => ({ food_bag_id: i.bag.id, qty: i.qty })),
        fulfilmentType,
        paymentMethod: method,
        discountCode: promoInput.trim() || undefined,
        customerNote: note.trim() || undefined,
      });

      await schedulePickupReminder(
        order.order_code,
        items[0].bag.business?.name ?? 'Partner Bakery',
        order.pickup_window,
      ).catch(() => {});

      clearCart();
      router.replace({
        pathname: '/(customer)/order-confirmation',
        params: { orderId: order.id, orderCode: order.order_code, pin: order.pickup_pin },
      });
    } catch (err) {
      Alert.alert('Checkout Error', err instanceof Error ? err.message : 'Order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AppHeader title="Checkout" subtitle="Confirm your surplus reservation" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}

        <Card style={{ gap: Spacing.sm }}>
          <Text style={Typography.title}>Payment Method</Text>
          {METHODS.map((m) => (
            <Pressable
              key={m.key}
              onPress={() => setMethod(m.key)}
              style={[styles.methodRow, method === m.key && styles.methodActive]}
            >
              <Ionicons name={m.icon} size={22} color={method === m.key ? Colors.primary : Colors.outline} />
              <View style={{ flex: 1 }}>
                <Text style={Typography.bodyMedium}>{m.title}</Text>
                <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]}>{m.sub}</Text>
              </View>
              <Ionicons
                name={method === m.key ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={Colors.primary}
              />
            </Pressable>
          ))}
        </Card>

        <Card style={{ gap: Spacing.md }}>
          <InputField
            label="Promo Code (Optional)"
            icon="pricetag-outline"
            placeholder="e.g. NICOSIA10 or ZERO2EUR"
            autoCapitalize="characters"
            value={promoInput}
            onChangeText={setPromoInput}
          />
          <InputField
            label="Collection Note (Optional)"
            icon="chatbubble-outline"
            placeholder="Dietary note or arrival ETA"
            value={note}
            onChangeText={setNote}
          />
        </Card>

        <Card style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text style={Typography.body}>Food Subtotal ({totals.itemCount} bags)</Text>
            <Text style={Typography.bodyMedium}>{formatEur(totals.subtotalEur)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={Typography.body}>Delivery Fee</Text>
            <Text style={Typography.bodyMedium}>{formatEur(totals.deliveryFeeEur)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={Typography.h3}>Total Due</Text>
            <Text style={[Typography.h2, { color: Colors.secondary }]}>{formatEur(totals.totalEur)}</Text>
          </View>
        </Card>

        <AppButton
          title={`Confirm Order • ${formatEur(totals.totalEur)}`}
          variant="secondary"
          icon="checkmark-circle-outline"
          loading={submitting}
          onPress={() => void handlePlaceOrder()}
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  methodActive: { borderColor: Colors.primary, backgroundColor: '#edf5ef' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
