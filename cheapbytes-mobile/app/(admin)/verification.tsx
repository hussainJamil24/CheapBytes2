import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness, KycStatus } from '@/types/database';

export default function AdminVerificationScreen() {
  const { isConfigured } = useAuth();
  const [queue, setQueue] = useState<FoodBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const all = await MarketplaceService.adminListAllBusinesses();
      setQueue(all.filter((b) => b.kyc_status === 'pending' || b.kyc_status === 'info_requested'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load KYC queue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecision = async (biz: FoodBusiness, status: KycStatus) => {
    try {
      setBusyId(biz.id);
      await MarketplaceService.adminUpdateBusinessKyc(biz.id, status);
      setQueue((prev) => prev.filter((item) => item.id !== biz.id || status === 'info_requested'));
      Alert.alert(
        status === 'verified' ? 'Partner Approved' : status === 'rejected' ? 'Application Rejected' : 'Info Requested',
        `${biz.name} updated to ${status.replace('_', ' ')}.`,
      );
      if (status === 'info_requested') load();
    } catch (e) {
      Alert.alert('Decision Failed', e instanceof Error ? e.message : 'Could not update KYC status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen scroll={false}>
      <AppHeader title="KYC Verification" subtitle="Cyprus VAT & hygiene compliance" showBack />
      {!isConfigured ? (
        <View style={styles.topPad}>
          <ConfigBanner />
        </View>
      ) : null}

      {loading ? (
        <StateView loading title="Loading queue" message="Fetching pending business applications..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Queue unavailable" message={error} actionTitle="Retry" onAction={load} />
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <StateView
              icon="shield-checkmark-outline"
              title="All caught up!"
              message="There are no pending merchant KYC applications awaiting review."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.flex}>
                  <Text style={Typography.h3}>{item.name}</Text>
                  <Text style={styles.muted}>
                    {item.branch_name} • {item.city}
                  </Text>
                </View>
                <Badge
                  label={item.kyc_status === 'pending' ? 'Pending Review' : 'Info Requested'}
                  tone={item.kyc_status === 'pending' ? 'warning' : 'terracotta'}
                />
              </View>

              <View style={styles.docBox}>
                <View style={styles.infoRow}>
                  <Ionicons name="document-text-outline" size={16} color={Colors.primary} />
                  <Text style={styles.docText}>Cyprus VAT: {item.vat_number}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={16} color={Colors.primary} />
                  <Text style={styles.docText}>{item.address}</Text>
                </View>
                {item.phone ? (
                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={16} color={Colors.primary} />
                    <Text style={styles.docText}>{item.phone}</Text>
                  </View>
                ) : null}
              </View>

              <AppButton
                title="Approve & Verify Partner"
                variant="primary"
                icon="checkmark-circle-outline"
                loading={busyId === item.id}
                onPress={() => handleDecision(item, 'verified')}
              />
              <View style={styles.btnRow}>
                <AppButton
                  title="Request Info"
                  variant="outline"
                  loading={busyId === item.id}
                  onPress={() => handleDecision(item, 'info_requested')}
                  style={styles.halfBtn}
                />
                <AppButton
                  title="Reject"
                  variant="danger"
                  loading={busyId === item.id}
                  onPress={() => handleDecision(item, 'rejected')}
                  style={styles.halfBtn}
                />
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topPad: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { gap: Spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  muted: { fontSize: 13, color: Colors.onSurfaceVariant, marginTop: 2 },
  docBox: {
    backgroundColor: Colors.surfaceLow,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  docText: { fontSize: 13, fontWeight: '600', color: Colors.onSurface, flex: 1 },
  btnRow: { flexDirection: 'row', gap: Spacing.sm },
  halfBtn: { flex: 1, minHeight: 42 },
});
