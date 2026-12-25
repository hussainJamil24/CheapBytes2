import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, Screen } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { formatEur } from '@/utils/commerce';

export default function CollectionConfirmScreen() {
  const params = useLocalSearchParams<{
    orderCode?: string;
    customerName?: string;
    method?: string;
    totalEur?: string;
    payoutEur?: string;
  }>();

  const totalEur = Number(params.totalEur ?? 0);
  const payoutEur = Number(params.payoutEur ?? 0);

  return (
    <Screen scroll={false}>
      <AppHeader title="Collection Confirmed" />
      <View style={styles.container}>
        <Card style={styles.card}>
          <View style={styles.checkWrap}>
            <Ionicons name="checkmark" size={44} color={Colors.white} />
          </View>
          <Text style={[Typography.h2, { textAlign: 'center' }]}>Bag Handed Over!</Text>
          <Text style={styles.orderCode}>{params.orderCode ?? '#CB-ORDER'}</Text>
          <Badge label={params.method ?? 'Verified'} tone="success" />

          <View style={styles.divider} />

          <View style={styles.row}>
            <Text style={styles.label}>Customer</Text>
            <Text style={styles.val}>{params.customerName ?? 'Rescuer'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Order Total</Text>
            <Text style={styles.val}>{formatEur(totalEur)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Your Net Payout (75%)</Text>
            <Text style={styles.payout}>{formatEur(payoutEur)}</Text>
          </View>

          <View style={styles.noteBox}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.primary} />
            <Text style={styles.noteText}>
              Collection recorded atomically in Supabase. Payout will settle on your next bi-weekly SEPA batch.
            </Text>
          </View>
        </Card>

        <View style={styles.actions}>
          <AppButton
            title="Scan Next Customer"
            variant="secondary"
            icon="qr-code-outline"
            onPress={() => router.replace('/(merchant)/scanner')}
          />
          <AppButton
            title="Back to Incoming Orders"
            variant="outline"
            icon="clipboard-outline"
            onPress={() => router.replace('/(merchant)/orders')}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.lg, justifyContent: 'center', gap: Spacing.xl },
  card: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.xl },
  checkWrap: {
    width: 82,
    height: 82,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  orderCode: { fontSize: 22, fontWeight: '800', color: Colors.secondary, letterSpacing: 0.4 },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(28, 28, 24, 0.08)',
    marginVertical: Spacing.sm,
  },
  row: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, color: Colors.onSurfaceVariant },
  val: { fontSize: 14, fontWeight: '700', color: Colors.onSurface },
  payout: { fontSize: 17, fontWeight: '800', color: Colors.primary },
  noteBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.successBg,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
  },
  noteText: { flex: 1, fontSize: 12, color: Colors.success, lineHeight: 17 },
  actions: { gap: Spacing.sm },
});
