import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Card, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useCart } from '@/features/orders/CartContext';
import { formatEur } from '@/utils/commerce';

export default function CustomerCartScreen() {
  const { items, totals, fulfilmentType, setFulfilmentType, updateQty, removeItem } = useCart();

  return (
    <>
      <AppHeader title="Shopping Cart" subtitle="Zero platform eco-fees" />
      <Screen edges={['left', 'right']}>
        {items.length === 0 ? (
          <StateView
            icon="bag-handle-outline"
            title="Your rescue cart is empty"
            message="Explore fresh surplus bags from Nicosia, Limassol, Larnaca, and Paphos."
            actionTitle="Explore Surplus Bags"
            onAction={() => router.push('/(customer)/explore')}
          />
        ) : (
          <>
            <View style={styles.fulfilToggle}>
              <Pressable
                onPress={() => setFulfilmentType('pickup')}
                style={[styles.fulfilBtn, fulfilmentType === 'pickup' && styles.fulfilBtnActive]}
              >
                <Text style={[styles.fulfilText, fulfilmentType === 'pickup' && { color: Colors.white }]}>
                  Self Pickup (Free)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFulfilmentType('courier')}
                style={[styles.fulfilBtn, fulfilmentType === 'courier' && styles.fulfilBtnActive]}
              >
                <Text style={[styles.fulfilText, fulfilmentType === 'courier' && { color: Colors.white }]}>
                  Eco-Courier (+€2.20)
                </Text>
              </Pressable>
            </View>

            {items.map(({ bag, qty }) => {
              const cover = bag.images?.[0]?.public_url ?? bag.business?.cover_image_url;
              return (
                <Card key={bag.id} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    {cover ? (
                      <Image source={{ uri: cover }} style={styles.thumb} />
                    ) : (
                      <View style={[styles.thumb, { backgroundColor: Colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' }]}>
                        <Ionicons name="basket-outline" size={24} color={Colors.primary} />
                      </View>
                    )}
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.rowBetween}>
                        <Text style={Typography.title} numberOfLines={1}>{bag.title}</Text>
                        <Pressable onPress={() => removeItem(bag.id)} hitSlop={8}>
                          <Ionicons name="trash-outline" size={18} color={Colors.error} />
                        </Pressable>
                      </View>
                      <Text style={styles.meta}>
                        {bag.business?.name} • {bag.pickup_window_start}–{bag.pickup_window_end}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={styles.price}>{formatEur(Number(bag.sale_price_eur) * qty)}</Text>
                        <View style={styles.stepper}>
                          <Pressable onPress={() => updateQty(bag.id, -1)} style={styles.sBtn}>
                            <Ionicons name="remove" size={16} color={Colors.onSurface} />
                          </Pressable>
                          <Text style={styles.sQty}>{qty}</Text>
                          <Pressable onPress={() => updateQty(bag.id, 1)} style={styles.sBtn}>
                            <Ionicons name="add" size={16} color={Colors.onSurface} />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })}

            <Card style={{ gap: 8 }}>
              <Text style={Typography.h3}>Summary</Text>
              <View style={styles.rowBetween}><Text style={styles.muted}>Subtotal</Text><Text style={Typography.bodyMedium}>{formatEur(totals.subtotalEur)}</Text></View>
              <View style={styles.rowBetween}><Text style={styles.muted}>You Save</Text><Text style={{ color: Colors.primary, fontWeight: '800' }}>-{formatEur(totals.savingsEur)}</Text></View>
              {totals.deliveryFeeEur > 0 && (
                <View style={styles.rowBetween}><Text style={styles.muted}>Eco-Courier</Text><Text style={Typography.bodyMedium}>{formatEur(totals.deliveryFeeEur)}</Text></View>
              )}
              <View style={[styles.rowBetween, styles.totalRow]}>
                <Text style={Typography.h3}>Total</Text>
                <Text style={[Typography.h2, { color: Colors.secondary }]}>{formatEur(totals.totalEur)}</Text>
              </View>
              <Text style={styles.vatNote}>
                Includes Cyprus 5% food VAT ({formatEur(totals.vatLowEur)}) • Saving {totals.foodKg} kg food
              </Text>
            </Card>

            <AppButton
              title={`Proceed to Checkout • ${formatEur(totals.totalEur)}`}
              variant="secondary"
              icon="arrow-forward"
              onPress={() => router.push('/(customer)/checkout')}
            />
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  fulfilToggle: { flexDirection: 'row', backgroundColor: Colors.surfaceContainer, borderRadius: Radius.pill, padding: 4, gap: 4 },
  fulfilBtn: { flex: 1, paddingVertical: 10, borderRadius: Radius.pill, alignItems: 'center' },
  fulfilBtnActive: { backgroundColor: Colors.primary },
  fulfilText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  itemCard: { padding: Spacing.md },
  itemRow: { flexDirection: 'row', gap: Spacing.md },
  thumb: { width: 78, height: 78, borderRadius: Radius.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meta: { fontSize: 12, color: Colors.onSurfaceVariant },
  price: { fontSize: 16, fontWeight: '800', color: Colors.secondary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surfaceContainer, borderRadius: Radius.pill, padding: 2 },
  sBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceLowest, alignItems: 'center', justifyContent: 'center' },
  sQty: { fontSize: 14, fontWeight: '800' },
  muted: { fontSize: 14, color: Colors.onSurfaceVariant },
  totalRow: { borderTopWidth: 1, borderTopColor: Colors.surfaceContainer, paddingTop: Spacing.sm, marginTop: 4 },
  vatNote: { fontSize: 11, color: Colors.outline },
});
