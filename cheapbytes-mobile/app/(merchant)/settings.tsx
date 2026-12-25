import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Card, ConfigBanner, Screen } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import { requestNotificationPermissions } from '@/services/notifications';
import type { FoodBusiness } from '@/types/database';

export default function MerchantSettingsScreen() {
  const { profile, merchantProfile, language, setLanguage, signOut, isConfigured } = useAuth();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [zeroStockShield, setZeroStockShield] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isConfigured || !merchantProfile) return;
    MarketplaceService.getMerchantBusiness(merchantProfile.id)
      .then((biz) => {
        setBusiness(biz);
        if (biz) setZeroStockShield(biz.auto_zero_stock_shield);
      })
      .catch(() => {});
  }, [isConfigured, merchantProfile]);

  const toggleShield = async (next: boolean) => {
    setZeroStockShield(next);
    if (!business || !isConfigured) return;
    try {
      setSaving(true);
      await MarketplaceService.upsertBusiness({
        id: business.id,
        merchant_id: business.merchant_id,
        name: business.name,
        auto_zero_stock_shield: next,
      });
    } catch (e) {
      setZeroStockShield(!next);
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update Zero-Stock Shield.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermissions();
    Alert.alert(
      granted ? 'Notifications Enabled' : 'Permission Needed',
      granted
        ? 'Order alerts are now allowed on this device.'
        : 'Enable notifications in your phone settings to receive pickup alerts.',
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <Screen scroll={false}>
      <AppHeader title="Merchant Settings" subtitle={profile?.email ?? 'Partner controls'} showBack />
      <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.content}>
        {!isConfigured ? <ConfigBanner /> : null}

        <Card style={styles.section}>
          <Text style={Typography.h3}>Store Automation</Text>
          <View style={styles.toggleRow}>
            <View style={styles.flex}>
              <Text style={Typography.bodyMedium}>Auto Zero-Stock Shield</Text>
              <Text style={styles.muted}>
                Automatically hide listings when stock hits 0 to prevent overselling.
              </Text>
            </View>
            <Switch
              value={zeroStockShield}
              disabled={saving || !business}
              onValueChange={toggleShield}
              trackColor={{ false: Colors.outlineVariant, true: Colors.primary }}
              thumbColor={Colors.white}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={Typography.h3}>Language & Region</Text>
          <View style={styles.langRow}>
            <Pressable
              onPress={() => setLanguage('en')}
              style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
            >
              <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>English (CY)</Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage('el')}
              style={[styles.langBtn, language === 'el' && styles.langBtnActive]}
            >
              <Text style={[styles.langText, language === 'el' && styles.langTextActive]}>Ελληνικά</Text>
            </Pressable>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={Typography.h3}>Alerts & Profile</Text>
          <Pressable style={styles.linkRow} onPress={() => router.push('/(merchant)/business-profile')}>
            <Ionicons name="storefront-outline" size={20} color={Colors.primary} />
            <Text style={[Typography.bodyMedium, styles.flex]}>Edit Business Profile</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.outline} />
          </Pressable>
          <Pressable style={styles.linkRow} onPress={handleEnableNotifications}>
            <Ionicons name="notifications-outline" size={20} color={Colors.secondary} />
            <Text style={[Typography.bodyMedium, styles.flex]}>Local Order Notifications</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.outline} />
          </Pressable>
        </Card>

        <AppButton title="Sign Out of Partner Portal" variant="danger" icon="log-out-outline" onPress={handleSignOut} />
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  section: { gap: Spacing.md },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  muted: { fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 2 },
  langRow: { flexDirection: 'row', gap: Spacing.sm },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
  },
  langBtnActive: { backgroundColor: Colors.primary },
  langText: { fontSize: 14, fontWeight: '700', color: Colors.onSurfaceVariant },
  langTextActive: { color: Colors.white },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(28, 28, 24, 0.05)',
  },
});
