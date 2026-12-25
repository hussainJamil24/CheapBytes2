import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Badge, Card, Screen } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { formatEur } from '@/utils/commerce';

export default function CustomerProfileScreen() {
  const { profile, customerProfile, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of CheapBytes?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <>
      <AppHeader title="Profile & Impact" subtitle={profile?.city ?? 'Cyprus'} />
      <Screen edges={['left', 'right']}>
        <Card style={styles.hero}>
          <View style={styles.avatar}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person" size={32} color={Colors.primary} />
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={Typography.h2}>{profile?.full_name ?? 'Guest Rescuer'}</Text>
            <Text style={Typography.caption}>{profile?.email ?? 'Sign in to sync your impact'}</Text>
            <Badge label={customerProfile?.tier_label ?? 'Sunlit Saver'} tone="olive" />
          </View>
        </Card>

        {profile ? (
          <View style={styles.statsGrid}>
            <Card style={styles.statCard}>
              <Text style={styles.statVal}>{Number(customerProfile?.food_saved_kg ?? 0).toFixed(1)} kg</Text>
              <Text style={styles.statLabel}>Food Saved</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={[styles.statVal, { color: Colors.secondary }]}>
                {formatEur(Number(customerProfile?.money_saved_eur ?? 0))}
              </Text>
              <Text style={styles.statLabel}>Money Saved</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statVal}>{customerProfile?.rescuer_points ?? 0}</Text>
              <Text style={styles.statLabel}>Points</Text>
            </Card>
          </View>
        ) : (
          <AppButton title="Sign In or Register" onPress={() => router.push('/(auth)/login')} />
        )}

        <Card style={{ padding: Spacing.xs }}>
          {[
            { icon: 'create-outline' as const, label: 'Edit Profile', route: '/(customer)/edit-profile' as const },
            { icon: 'notifications-outline' as const, label: 'Notifications', route: '/(customer)/notifications' as const },
            { icon: 'sparkles-outline' as const, label: 'Community Hauls', route: '/(customer)/community' as const },
            { icon: 'settings-outline' as const, label: 'Settings & Language', route: '/(customer)/settings' as const },
            { icon: 'help-circle-outline' as const, label: 'Help & Support', route: '/(customer)/help' as const },
          ].map((row) => (
            <Pressable
              key={row.label}
              onPress={() => router.push(row.route)}
              style={styles.menuRow}
            >
              <Ionicons name={row.icon} size={20} color={Colors.primary} />
              <Text style={[Typography.bodyMedium, { flex: 1 }]}>{row.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.outline} />
            </Pressable>
          ))}
        </Card>

        {profile && (
          <AppButton title="Log Out" variant="outline" icon="log-out-outline" onPress={handleSignOut} />
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm },
  statCard: { flex: 1, alignItems: 'center', padding: Spacing.md, gap: 2 },
  statVal: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  statLabel: { fontSize: 11, fontWeight: '600', color: Colors.outline },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceContainer,
  },
});
