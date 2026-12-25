import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, Screen } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

export default function OrderConfirmationScreen() {
  const { orderId, orderCode, pin } = useLocalSearchParams<{
    orderId: string;
    orderCode: string;
    pin: string;
  }>();

  return (
    <Screen contentStyle={styles.wrap}>
      <View style={styles.iconCircle}>
        <Ionicons name="checkmark-circle" size={64} color={Colors.primary} />
      </View>
      <Text style={[Typography.h1, { textAlign: 'center' }]}>Rescue Confirmed!</Text>
      <Text style={styles.sub}>
        The partner kitchen received your reservation. Show your QR pickup pass when collecting.
      </Text>

      <Card style={styles.codeCard}>
        <Text style={styles.label}>ORDER CODE</Text>
        <Text style={styles.code}>{orderCode || '#CB-0000-NIC'}</Text>
        <Text style={[styles.label, { marginTop: Spacing.md }]}>4-DIGIT COUNTER PIN</Text>
        <Text style={styles.pin}>{pin || '0000'}</Text>
      </Card>

      <View style={{ width: '100%', gap: Spacing.sm }}>
        <AppButton
          title="Open QR Collection Pass"
          icon="qr-code-outline"
          onPress={() =>
            router.replace({ pathname: '/(customer)/qr-pass/[id]', params: { id: orderId ?? '' } })
          }
        />
        <AppButton
          title="View Order History"
          variant="outline"
          onPress={() => router.replace('/(customer)/orders')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.lg },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sub: { ...Typography.body, textAlign: 'center', color: Colors.onSurfaceVariant },
  codeCard: { width: '100%', alignItems: 'center', gap: 4 },
  label: { fontSize: 11, fontWeight: '800', color: Colors.outline, letterSpacing: 1 },
  code: { fontSize: 22, fontWeight: '800', color: Colors.onSurface },
  pin: { fontSize: 38, fontWeight: '800', color: Colors.secondary, letterSpacing: 6 },
});
