import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton, AppHeader, Badge, Card, ConfigBanner, InputField, Screen, SectionHeader, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { Discount } from '@/types/database';
import { discountFormSchema } from '@/utils/validators';

export default function AdminDiscountsScreen() {
  const { isConfigured } = useAuth();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<Discount['discount_type']>('percentage');
  const [value, setValue] = useState('10');
  const [minOrder, setMinOrder] = useState('0');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const list = await MarketplaceService.listDiscounts();
      setDiscounts(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load discounts.');
    } finally {
      setLoading(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    const parsed = discountFormSchema.safeParse({
      title,
      code: code.trim() || undefined,
      discountType,
      value: Number(value),
      minOrderEur: Number(minOrder || 0),
    });
    if (!parsed.success) {
      Alert.alert('Validation Error', parsed.error.issues[0]?.message ?? 'Check discount details.');
      return;
    }
    try {
      setSaving(true);
      const created = await MarketplaceService.adminSaveDiscount({
        title: parsed.data.title,
        code: parsed.data.code ? parsed.data.code.toUpperCase() : null,
        discount_type: parsed.data.discountType,
        value: parsed.data.value,
        min_order_eur: parsed.data.minOrderEur,
        is_active: true,
      });
      setDiscounts((prev) => [created, ...prev]);
      setTitle('');
      setCode('');
      setValue('10');
      setMinOrder('0');
      Alert.alert('Discount Created', `${created.title} is now live.`);
    } catch (e) {
      Alert.alert('Save Failed', e instanceof Error ? e.message : 'Could not create discount.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (discount: Discount) => {
    const next = !discount.is_active;
    try {
      await MarketplaceService.adminSaveDiscount({
        id: discount.id,
        title: discount.title,
        discount_type: discount.discount_type,
        value: discount.value,
        is_active: next,
      });
      setDiscounts((prev) => prev.map((d) => (d.id === discount.id ? { ...d, is_active: next } : d)));
    } catch (e) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Could not update discount.');
    }
  };

  return (
    <Screen scroll={false}>
      <AppHeader title="Discounts & Floors" subtitle="Promo codes & surplus rules" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!isConfigured ? <ConfigBanner /> : null}

        <Card style={styles.formCard}>
          <Text style={Typography.h3}>Create New Discount Rule</Text>
          <InputField label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Weekend Bakery Rescue" />
          <InputField
            label="Promo Code (optional)"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="e.g. SAVE2CY"
          />
          <View style={styles.typeRow}>
            {(['percentage', 'fixed_eur', 'policy_floor'] as const).map((tp) => {
              const active = discountType === tp;
              return (
                <Pressable
                  key={tp}
                  onPress={() => setDiscountType(tp)}
                  style={[styles.typeChip, active && styles.typeChipActive]}
                >
                  <Text style={[styles.typeText, active && styles.typeTextActive]}>
                    {tp === 'percentage' ? '% Off' : tp === 'fixed_eur' ? '€ Off' : 'Floor %'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.pairRow}>
            <View style={styles.flex}>
              <InputField
                label={discountType === 'fixed_eur' ? 'Amount (€)' : 'Percent (%)'}
                value={value}
                onChangeText={setValue}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.flex}>
              <InputField
                label="Min Order (€)"
                value={minOrder}
                onChangeText={setMinOrder}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <AppButton title="Publish Discount Rule" icon="add-circle-outline" loading={saving} onPress={handleCreate} />
        </Card>

        <SectionHeader title="Active & Saved Rules" />
        {loading ? (
          <StateView loading title="Loading discounts" message="Fetching promo codes and floor policies..." />
        ) : error ? (
          <StateView icon="alert-circle-outline" title="Discounts unavailable" message={error} actionTitle="Retry" onAction={load} />
        ) : discounts.length === 0 ? (
          <StateView icon="pricetag-outline" title="No discounts yet" message="Create a promo code or platform discount floor above." />
        ) : (
          discounts.map((d) => (
            <Card key={d.id} style={styles.ruleCard}>
              <View style={styles.ruleRow}>
                <View style={styles.flex}>
                  <Text style={Typography.title}>{d.title}</Text>
                  <View style={styles.badges}>
                    {d.code ? <Badge label={d.code} tone="olive" /> : null}
                    <Badge
                      label={
                        d.discount_type === 'fixed_eur'
                          ? `-€${Number(d.value).toFixed(2)}`
                          : d.discount_type === 'policy_floor'
                            ? `Floor ${d.value}%`
                            : `-${d.value}%`
                      }
                      tone="terracotta"
                    />
                  </View>
                </View>
                <Switch
                  value={d.is_active}
                  onValueChange={() => toggleActive(d)}
                  trackColor={{ false: Colors.outlineVariant, true: Colors.primary }}
                  thumbColor={Colors.white}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  formCard: { gap: Spacing.sm },
  typeRow: { flexDirection: 'row', gap: Spacing.sm },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
  },
  typeChipActive: { backgroundColor: Colors.secondary },
  typeText: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  typeTextActive: { color: Colors.white },
  pairRow: { flexDirection: 'row', gap: Spacing.sm },
  ruleCard: { padding: Spacing.md },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badges: { flexDirection: 'row', gap: Spacing.xs, marginTop: 4 },
});
