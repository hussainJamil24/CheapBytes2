import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader, Card, StateView } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { NotificationRecord } from '@/types/database';

export default function CustomerNotificationsScreen() {
  const { profile, isConfigured } = useAuth();
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!isConfigured || !profile) {
      setLoading(false);
      return;
    }
    try {
      setItems(await MarketplaceService.listNotifications(profile.id));
    } finally {
      setLoading(false);
    }
  }, [isConfigured, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  const markAll = async () => {
    if (!profile) return;
    await MarketplaceService.markAllNotificationsRead(profile.id);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <>
      <AppHeader
        title="Notifications"
        showBack
        right={
          items.some((i) => !i.is_read) ? (
            <Pressable onPress={() => void markAll()}>
              <Text style={styles.markAll}>Mark all</Text>
            </Pressable>
          ) : undefined
        }
      />
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              if (!item.is_read) {
                void MarketplaceService.markNotificationRead(item.id);
                setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
              }
            }}
          >
            <Card style={!item.is_read ? styles.unreadCard : undefined}>
              <Text style={Typography.title}>{item.title}</Text>
              <Text style={[Typography.body, { color: Colors.onSurfaceVariant, marginTop: 4 }]}>
                {item.body}
              </Text>
            </Card>
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <StateView loading title="Loading alerts..." message="Checking pickup updates." />
          ) : (
            <StateView icon="notifications-off-outline" title="All caught up" message="Pickup reminders and flash drops will appear here." />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.sm },
  markAll: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: Colors.secondary },
});
