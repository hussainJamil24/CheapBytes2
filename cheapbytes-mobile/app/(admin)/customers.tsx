import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Profile } from '@/types/database';

export default function AdminCustomersScreen() {
  const { isConfigured } = useAuth();
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [query, setQuery] = useState('');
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
      const list = await MarketplaceService.adminListProfiles('customer');
      setCustomers(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load customer directory.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSuspend = async (customer: Profile) => {
    const next = !customer.is_suspended;
    try {
      setBusyId(customer.id);
      await MarketplaceService.adminSetSuspended(customer.id, next);
      setCustomers((prev) => prev.map((c) => (c.id === customer.id ? { ...c, is_suspended: next } : c)));
    } catch (e) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update customer status.');
    } finally {
      setBusyId(null);
    }
  };

  const term = query.trim().toLowerCase();
  const filtered = term
    ? customers.filter(
        (c) =>
          c.full_name.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          c.city.toLowerCase().includes(term),
      )
    : customers;

  return (
    <Screen scroll={false}>
      <AppHeader title="Customer Directory" subtitle={`${customers.length} registered rescuers`} showBack />
      <View style={styles.topPad}>
        {!isConfigured ? <ConfigBanner /> : null}
        <InputField
          label="Search Customers"
          value={query}
          onChangeText={setQuery}
          placeholder="Name, email, or Cyprus city..."
          icon="search-outline"
        />
      </View>

      {loading ? (
        <StateView loading title="Loading directory" message="Fetching registered customer accounts..." />
      ) : error ? (
        <StateView icon="alert-circle-outline" title="Directory unavailable" message={error} actionTitle="Retry" onAction={load} />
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
            <StateView icon="people-outline" title="No customers found" message="Registered customers will appear here." />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.rowTop}>
                <View style={styles.flex}>
                  <Text style={Typography.title}>{item.full_name}</Text>
                  <Text style={styles.muted}>{item.email}</Text>
                  <Text style={styles.meta}>
                    {item.city} {item.phone ? `• ${item.phone}` : ''}
                  </Text>
                </View>
                <Badge label={item.is_suspended ? 'Suspended' : 'Active'} tone={item.is_suspended ? 'error' : 'success'} />
              </View>
              <AppButton
                title={item.is_suspended ? 'Reinstate Account' : 'Suspend Account'}
                variant={item.is_suspended ? 'primary' : 'outline'}
                loading={busyId === item.id}
                onPress={() => toggleSuspend(item)}
                style={styles.btn}
              />
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topPad: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, gap: Spacing.sm },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  card: { gap: Spacing.md },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  muted: { fontSize: 13, color: Colors.onSurfaceVariant, marginTop: 2 },
  meta: { fontSize: 12, color: Colors.outline, marginTop: 2 },
  btn: { minHeight: 40 },
});
