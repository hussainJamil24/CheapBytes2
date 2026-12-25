import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Order } from '@/types/database';
import { formatEur, getNextOrderStatus, statusLabel } from '@/utils/commerce';

export default function MerchantOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isConfigured } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [shelfLabel, setShelfLabel] = useState('A1');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured || !id) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const data = await MarketplaceService.getOrderById(id);
      setOrder(data);
      if (data?.shelf_label) setShelfLabel(data.shelf_label);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id, isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveShelf = async () => {
    if (!order) return;
    try {
      setSaving(true);
      await MarketplaceService.updateOrderStatus(order.id, order.status, shelfLabel.trim() || 'A1');
      setOrder({ ...order, shelf_label: shelfLabel.trim() || 'A1' });
      Alert.alert('Shelf Updated', `Order ${order.order_code} assigned to Shelf ${shelfLabel.trim() || 'A1'}.`);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save shelf label.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdvance = async () => {
    if (!order) return;
    const next = getNextOrderStatus(order.status);
    if (!next) return;
    if (next === 'collected') {
      router.push({ pathname: '/(merchant)/scanner', params: { orderCode: order.order_code } });
      return;
    }
    try {
      setSaving(true);
      await MarketplaceService.updateOrderStatus(order.id, next, shelfLabel.trim() || order.shelf_label);
      setOrder({ ...order, status: next, shelf_label: shelfLabel.trim() || order.shelf_label });
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not update order status.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDirect = async () => {
    if (!order) return;
    try {
      setSaving(true);
      const confirmed = await MarketplaceService.confirmCollectionAtomic(
        order.pickup_pin,
        order.business_id,
        'manual',
        `Shelf ${shelfLabel.trim() || order.shelf_label}`,
      );
      router.replace({
        pathname: '/(merchant)/collection-confirm',
        params: {
          orderCode: confirmed.order_code,
          customerName: order.customer?.full_name ?? 'Customer',
          method: 'Manual Counter Confirmation',
          totalEur: String(confirmed.total_eur),
          payoutEur: String(confirmed.merchant_payout_eur),
        },
      });
    } catch (e) {
      Alert.alert('Collection Error', e instanceof Error ? e.message : 'Could not confirm collection.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen scroll={false}>
        <AppHeader title="Order Details" showBack />
        <StateView loading title="Loading order" message="Retrieving customer reservation..." />
      </Screen>
    );
  }

  if (error || !order) {
    return (
      <Screen scroll={false}>
        <AppHeader title="Order Details" showBack />
        <StateView icon="receipt-outline" title="Order not found" message={error ?? 'This order could not be loaded.'} actionTitle="Retry" onAction={load} />
      </Screen>
    );
  }

  const next = getNextOrderStatus(order.status);

  return (
    <Screen scroll={false}>
      <AppHeader
        title={order.order_code}
        subtitle={order.pickup_window}
        showBack
        right={
          <Badge
            label={statusLabel(order.status)}
            tone={order.status === 'collected' ? 'success' : order.status === 'ready' ? 'olive' : 'terracotta'}
          />
        }
      />

      <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.content}>
        <Card style={styles.section}>
          <Text style={Typography.h3}>Customer & Fulfilment</Text>
          <View style={styles.row}>
            <Ionicons name="person-outline" size={16} color={Colors.primary} />
            <Text style={styles.bodyBold}>{order.customer?.full_name ?? 'Customer'}</Text>
          </View>
          {order.customer?.phone ? (
            <View style={styles.row}>
              <Ionicons name="call-outline" size={16} color={Colors.outline} />
              <Text style={styles.muted}>{order.customer.phone}</Text>
            </View>
          ) : null}
          <View style={styles.row}>
            <Ionicons name="bag-handle-outline" size={16} color={Colors.outline} />
            <Text style={styles.muted}>
              {order.fulfilment_type === 'courier' ? 'Eco-Courier Delivery' : 'In-Store Pickup'} •{' '}
              {order.payment_method.replace('_', ' ')}
            </Text>
          </View>
          {order.customer_note ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteLabel}>Customer Note</Text>
              <Text style={styles.noteText}>{order.customer_note}</Text>
            </View>
          ) : null}
        </Card>

        <Card style={styles.section}>
          <Text style={Typography.h3}>Items to Pack</Text>
          {(order.items ?? []).map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.qtyPill}>
                <Text style={styles.qtyText}>{item.qty}×</Text>
              </View>
              <Text style={[Typography.bodyMedium, styles.flex]}>{item.title_snapshot}</Text>
              <Text style={styles.itemPrice}>{formatEur(Number(item.unit_sale_price_eur) * item.qty)}</Text>
            </View>
          ))}
        </Card>

        <Card style={styles.section}>
          <Text style={Typography.h3}>Shelf Assignment</Text>
          <View style={styles.shelfRow}>
            <View style={styles.flex}>
              <InputField
                label="Counter / Shelf Code"
                value={shelfLabel}
                onChangeText={setShelfLabel}
                placeholder="e.g. A1, Chiller 2"
                icon="location-outline"
              />
            </View>
            <AppButton
              title="Save"
              variant="outline"
              onPress={handleSaveShelf}
              loading={saving}
              style={styles.saveBtn}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={Typography.h3}>Revenue Split (25% / 75%)</Text>
          <View style={styles.splitRow}>
            <Text style={styles.muted}>Food Subtotal</Text>
            <Text style={styles.valueText}>{formatEur(Number(order.subtotal_eur))}</Text>
          </View>
          <View style={styles.splitRow}>
            <Text style={styles.muted}>Eco-Courier Fee (excluded from cut)</Text>
            <Text style={styles.valueText}>{formatEur(Number(order.delivery_fee_eur))}</Text>
          </View>
          <View style={styles.splitRow}>
            <Text style={styles.muted}>Platform Commission ({order.commission_rate_pct}%)</Text>
            <Text style={styles.cutText}>-{formatEur(Number(order.commission_eur))}</Text>
          </View>
          <View style={[styles.splitRow, styles.totalDivider]}>
            <Text style={Typography.title}>Your Net Payout (75%)</Text>
            <Text style={styles.payoutTotal}>{formatEur(Number(order.merchant_payout_eur))}</Text>
          </View>
          <Text style={styles.vatNote}>
            Includes Cyprus 5% reduced food VAT ({formatEur(Number(order.vat_low_eur))})
            {Number(order.vat_std_eur) > 0
              ? ` and 19% courier VAT (${formatEur(Number(order.vat_std_eur))})`
              : ''}
            .
          </Text>
        </Card>

        {order.status !== 'collected' && order.status !== 'cancelled' ? (
          <View style={styles.actions}>
            {next && next !== 'collected' ? (
              <AppButton
                title={next === 'preparing' ? 'Mark as Packing' : 'Mark Ready for Pickup'}
                icon="checkmark-circle-outline"
                onPress={handleAdvance}
                loading={saving}
              />
            ) : null}
            <AppButton
              title="Open QR Code Scanner"
              variant="secondary"
              icon="qr-code-outline"
              onPress={() =>
                router.push({ pathname: '/(merchant)/scanner', params: { orderCode: order.order_code } })
              }
            />
            <AppButton
              title="Confirm Collection Manually"
              variant="outline"
              icon="hand-left-outline"
              onPress={handleConfirmDirect}
              loading={saving}
            />
          </View>
        ) : null}
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  section: { gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  bodyBold: { fontSize: 15, fontWeight: '700', color: Colors.onSurface },
  muted: { fontSize: 13, color: Colors.onSurfaceVariant },
  noteBox: {
    marginTop: Spacing.xs,
    backgroundColor: Colors.surfaceLow,
    padding: Spacing.md,
    borderRadius: Radius.md,
    gap: 2,
  },
  noteLabel: { fontSize: 11, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase' },
  noteText: { fontSize: 13, color: Colors.onSurface },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 4 },
  qtyPill: {
    minWidth: 32,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.secondaryFixed,
    alignItems: 'center',
  },
  qtyText: { fontSize: 12, fontWeight: '800', color: Colors.onSecondaryContainer },
  itemPrice: { fontSize: 14, fontWeight: '700', color: Colors.onSurface },
  shelfRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
  saveBtn: { minHeight: 48, paddingHorizontal: Spacing.lg },
  splitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3 },
  valueText: { fontSize: 13, fontWeight: '700', color: Colors.onSurface },
  cutText: { fontSize: 13, fontWeight: '700', color: Colors.secondary },
  totalDivider: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(28, 28, 24, 0.08)',
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
  },
  payoutTotal: { fontSize: 19, fontWeight: '800', color: Colors.primary },
  vatNote: { fontSize: 11, color: Colors.outline, marginTop: 2 },
  actions: { gap: Spacing.sm, marginTop: Spacing.xs },
});
