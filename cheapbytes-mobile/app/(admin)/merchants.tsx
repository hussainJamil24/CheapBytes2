import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness, KycStatus } from '@/types/database';

const FILTERS: Array<{ key: 'all' | KycStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'verified', label: 'Verified' },
  { key: 'pending', label: 'Pending' },
  { key: 'info_requested', label: 'Info Needed' },
  { key: 'rejected', label: 'Rejected' },
];

function kycTone(status: KycStatus) {
  if (status === 'verified') return 'success' as const;
  if (status === 'pending') return 'warning' as const;
  if (status === 'info_requested') return 'terracotta' as const;
  return 'error' as const;
}

export default function AdminMerchantsScreen() {
  const { isConfigured } = useAuth();
  const [businesses, setBusinesses] = useState<FoodBusiness[]>([]);
  const [filter, setFilter] = useState<'all' | KycStatus>('all');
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
      const list = await MarketplaceService.adminListAllBusinesses();
      setBusinesses(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load partner kitchens.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatus = async (biz: FoodBusiness, status: KycStatus) => {
    try {
      setBusyId(biz.id);
      await MarketplaceService.adminUpdateBusinessKyc(biz.id, status);
      setBusinesses((prev) =>
        prev.map((b) => (b.id === biz.id ? { ...b, kyc_status: status, is_operational: status === 'verified' } : b)),
      );
    } catch (e) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update KYC status.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = filter === 'all' ? businesses : businesses.filter((b) => b.kyc_status === filter);
  const pendingCount = businesses.filter((b) => b.kyc_status === 'pending' || b.kyc_status === 'info_requested').length;

  return (
    <Screen scroll={false}>
      <AppHeader
        title="Partner Merchants"
        subtitle={`${businesses.length} kitchens • ${pendingCount} pending review`}
        right={
          <Pressable
            onPress={() => router.push('/(admin)/verification')}
            style={styles.kycBtn}
            accessibilityRole="button"
            accessibilityLabel="Open KYC queue"
          >
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.white} />
          </Pressable>
        }
      />

      {!isConfigured ? (
        <View style={styles.topPad}>
          <ConfigBanner />
        </View>
      ) : null}

      <View style={styles.filterWrap}>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const active = filter === item.key;
            return (
              <Pressable
                onPress={() => setFilter(item.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {loading ? (
        <StateView loading title="Loading merchants" message="Fetching partner kitchens across Cyprus..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Merchants unavailable" message={error} actionTitle="Retry" onAction={load} />
      ) : (
        <FlatList
          data={filtered}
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
            <StateView icon="storefront-outline" title="No merchants match" message="Partner businesses will appear here once registered." />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.flex}>
                  <Text style={Typography.title}>{item.name}</Text>
                  <Text style={styles.muted}>
                    {item.branch_name} • {item.city}
                  </Text>
                  <Text style={styles.meta}>VAT: {item.vat_number}</Text>
                </View>
                <Badge label={item.kyc_status.replace('_', ' ')} tone={kycTone(item.kyc_status)} />
              </View>

              <View style={styles.btnRow}>
                {item.kyc_status !== 'verified' ? (
                  <AppButton
                    title="Approve"
                    variant="primary"
                    loading={busyId === item.id}
                    onPress={() => handleStatus(item, 'verified')}
                    style={styles.halfBtn}
                  />
                ) : null}
                {item.kyc_status !== 'info_requested' ? (
                  <AppButton
                    title="Request Info"
                    variant="outline"
                    loading={busyId === item.id}
                    onPress={() => handleStatus(item, 'info_requested')}
                    style={styles.halfBtn}
                  />
                ) : null}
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
  kycBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterWrap: { paddingVertical: Spacing.sm },
  filterRow: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  chipTextActive: { color: Colors.white },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { gap: Spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  muted: { fontSize: 13, color: Colors.onSurfaceVariant, marginTop: 2 },
  meta: { fontSize: 12, color: Colors.outline, marginTop: 2, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: Spacing.sm },
  halfBtn: { flex: 1, minHeight: 40 },
});
