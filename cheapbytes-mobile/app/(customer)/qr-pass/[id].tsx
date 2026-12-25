import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, Badge, Card, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { MarketplaceService } from '@/services/marketplace';
import type { Order } from '@/types/database';
import { statusLabel } from '@/utils/commerce';

const STEPS = ['confirmed', 'preparing', 'ready', 'collected'] as const;

export default function QrCollectionPassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    MarketplaceService.getOrderById(id)
      .then((data) => setOrder(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <>
        <AppHeader title="QR Collection Pass" showBack />
        <StateView loading title="Loading pickup pass..." message="Fetching verified QR token." />
      </>
    );
  }

  if (!order) {
    return (
      <>
        <AppHeader title="QR Collection Pass" showBack />
        <StateView icon="qr-code-outline" title="Pass Unavailable" message="Sign in and open an active order." />
      </>
    );
  }

  const activeIdx = Math.max(0, STEPS.indexOf(order.status as (typeof STEPS)[number]));

  const copyPin = async () => {
    await Clipboard.setStringAsync(order.pickup_pin);
    Alert.alert('Copied', `PIN ${order.pickup_pin} copied to clipboard.`);
  };

  return (
    <>
      <AppHeader title="QR Collection Pass" subtitle={order.order_code} showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={styles.passCard}>
          <View style={styles.passHeader}>
            <View>
              <Text style={styles.passCode}>{order.order_code}</Text>
              <Text style={styles.passBiz}>
                {order.business?.name ?? 'Partner Bakery'} • {order.business?.branch_name}
              </Text>
            </View>
            <Badge label={statusLabel(order.status)} tone={order.status === 'collected' ? 'success' : 'olive'} />
          </View>

          <View style={styles.qrBox}>
            <QRCode value={order.qr_payload} size={200} color={Colors.onSurface} backgroundColor={Colors.white} />
          </View>

          <Pressable onPress={() => void copyPin()} style={styles.pinBox}>
            <Text style={styles.pinLabel}>COUNTER VERIFICATION PIN</Text>
            <View style={styles.pinRow}>
              <Text style={styles.pinValue}># {order.pickup_pin}</Text>
              <Ionicons name="copy-outline" size={20} color={Colors.secondary} />
            </View>
            <Text style={styles.shelfText}>
              Assigned {order.shelf_label} • Window {order.pickup_window}
            </Text>
          </Pressable>
        </Card>

        <Card style={{ gap: Spacing.md }}>
          <Text style={Typography.title}>Collection Progress</Text>
          {STEPS.map((step, idx) => {
            const done = idx <= activeIdx;
            return (
              <View key={step} style={styles.stepRow}>
                <View style={[styles.stepCircle, done && styles.stepCircleDone]}>
                  <Ionicons name={done ? 'checkmark' : 'ellipse'} size={14} color={done ? Colors.white : Colors.outline} />
                </View>
                <Text style={[Typography.bodyMedium, !done && { color: Colors.outline }]}>
                  {statusLabel(step)}
                </Text>
              </View>
            );
          })}
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  passCard: { padding: 0, overflow: 'hidden' },
  passHeader: {
    backgroundColor: Colors.primary,
    padding: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  passCode: { fontSize: 20, fontWeight: '800', color: Colors.white },
  passBiz: { fontSize: 12, color: Colors.primaryFixed, marginTop: 2 },
  qrBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.xxl, backgroundColor: Colors.white },
  pinBox: {
    margin: Spacing.lg,
    marginTop: 0,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceLow,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.outlineVariant,
    alignItems: 'center',
    gap: 4,
  },
  pinLabel: { fontSize: 10, fontWeight: '800', color: Colors.outline, letterSpacing: 1 },
  pinRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  pinValue: { fontSize: 32, fontWeight: '800', color: Colors.secondary, letterSpacing: 4 },
  shelfText: { fontSize: 12, color: Colors.onSurfaceVariant },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: { backgroundColor: Colors.primary },
});
