import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Badge, Card, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Review } from '@/types/database';

export default function CustomerCommunityScreen() {
  const { isConfigured } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setReviews(await MarketplaceService.listCommunityReviews());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <AppHeader title="Community Hauls" subtitle="Verified rescues across Cyprus" showBack />
      <FlatList
        data={reviews}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item }) => (
          <Card style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={Typography.title}>{item.author?.full_name ?? 'Cyprus Rescuer'}</Text>
                <Text style={[Typography.caption, { color: Colors.primary }]}>
                  {item.business?.name ?? 'Partner Bakery'} • {item.business?.city ?? item.author?.city ?? 'Cyprus'}
                </Text>
              </View>
              <Badge label={`${item.rating} ★`} tone="terracotta" />
            </View>
            {item.photo_url ? (
              <Image source={{ uri: item.photo_url }} style={styles.photo} resizeMode="cover" />
            ) : null}
            {item.comment ? <Text style={Typography.body}>{item.comment}</Text> : null}
            <View style={styles.tags}>
              {item.freshness_tag ? <Badge label={item.freshness_tag} tone="olive" /> : null}
              {item.value_tag ? <Badge label={item.value_tag} tone="neutral" /> : null}
            </View>
          </Card>
        )}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading community..." message="Fetching recent rescue hauls." />
          ) : (
            <StateView
              icon="sparkles-outline"
              title="No community hauls yet"
              message="Complete a rescue and rate your bag to be the first to share!"
            />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photo: { width: '100%', height: 190, borderRadius: Radius.lg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
});
