import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';

export default function AdminSettingsScreen() {
  const { isConfigured, language, setLanguage, signOut, profile } = useAuth();
  const [commissionPct, setCommissionPct] = useState('25');
  const [courierFee, setCourierFee] = useState('2.20');
  const [strictUrbanFloor, setStrictUrbanFloor] = useState(true);
  const [zeroStockAutoDelist, setZeroStockAutoDelist] = useState(true);
  const [sepaB2bReconcile, setSepaB2bReconcile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    try {
      const s = await MarketplaceService.getPlatformSettings();
      setCommissionPct(String(s.base_commission_pct));
      setCourierFee(String(s.eco_courier_fee_eur));
      setStrictUrbanFloor(s.strict_urban_floor);
      setZeroStockAutoDelist(s.zero_stock_auto_delist);
      setSepaB2bReconcile(s.sepa_b2b_reconcile);
    } catch {
      // Keep defaults displayed when settings row cannot be fetched
    } finally {
      setLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    const comm = Number(commissionPct);
    const fee = Number(courierFee);
    if (!Number.isFinite(comm) || comm < 0 || comm > 60) {
      Alert.alert('Invalid Commission', 'Base commission must be between 0% and 60%.');
      return;
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 25) {
      Alert.alert('Invalid Courier Fee', 'Eco-courier fee must be between €0 and €25.');
      return;
    }
    try {
      setSaving(true);
      await MarketplaceService.adminUpdatePlatformSettings({
        base_commission_pct: comm,
        eco_courier_fee_eur: fee,
        strict_urban_floor: strictUrbanFloor,
        zero_stock_auto_delist: zeroStockAutoDelist,
        sepa_b2b_reconcile: sepaB2bReconcile,
      });
      Alert.alert('Settings Saved', 'Platform commission and policy toggles updated.');
    } catch (e) {
      Alert.alert('Save Failed', e instanceof Error ? e.message : 'Could not update platform settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <Screen scroll={false}>
      <AppHeader title="Admin Settings" subtitle={profile?.email ?? 'Platform configuration'} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!isConfigured ? <ConfigBanner /> : null}
        {loading ? (
          <StateView loading title="Loading settings" message="Fetching platform rules..." />
        ) : (
          <>
            <Card style={styles.section}>
              <Text style={Typography.h3}>Commission & Delivery Pricing</Text>
              <InputField
                label="Base Platform Commission (%)"
                value={commissionPct}
                onChangeText={setCommissionPct}
                keyboardType="decimal-pad"
              />
              <InputField
                label="Eco-Courier Delivery Fee (€)"
                value={courierFee}
                onChangeText={setCourierFee}
                keyboardType="decimal-pad"
              />
            </Card>

            <Card style={styles.section}>
              <Text style={Typography.h3}>Marketplace Policy Toggles</Text>
              <View style={styles.toggleRow}>
                <View style={styles.flex}>
                  <Text style={Typography.bodyMedium}>Strict Urban Price Floor</Text>
                  <Text style={styles.muted}>Require minimum surplus discount across Cyprus hubs.</Text>
                </View>
                <Switch
                  value={strictUrbanFloor}
                  onValueChange={setStrictUrbanFloor}
                  trackColor={{ false: Colors.outlineVariant, true: Colors.primary }}
                  thumbColor={Colors.white}
                />
              </View>
              <View style={styles.toggleRow}>
                <View style={styles.flex}>
                  <Text style={Typography.bodyMedium}>Zero-Stock Auto-Delist</Text>
                  <Text style={styles.muted}>Hide bags automatically once available stock reaches zero.</Text>
                </View>
                <Switch
                  value={zeroStockAutoDelist}
                  onValueChange={setZeroStockAutoDelist}
                  trackColor={{ false: Colors.outlineVariant, true: Colors.primary }}
                  thumbColor={Colors.white}
                />
              </View>
              <View style={styles.toggleRow}>
                <View style={styles.flex}>
                  <Text style={Typography.bodyMedium}>SEPA B2B Auto-Reconciliation</Text>
                  <Text style={styles.muted}>Group partner payouts into bi-weekly Cyprus SEPA batches.</Text>
                </View>
                <Switch
                  value={sepaB2bReconcile}
                  onValueChange={setSepaB2bReconcile}
                  trackColor={{ false: Colors.outlineVariant, true: Colors.primary }}
                  thumbColor={Colors.white}
                />
              </View>
              <AppButton title="Save Platform Settings" loading={saving} onPress={handleSave} />
            </Card>

            <Card style={styles.section}>
              <Text style={Typography.h3}>Language</Text>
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

            <AppButton title="Sign Out of Admin Portal" variant="danger" icon="log-out-outline" onPress={handleSignOut} />
          </>
        )}
      </ScrollView>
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
});
