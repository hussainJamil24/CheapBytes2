import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, InputField, Screen } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import { pickImageFromLibrary, takePhotoWithCamera, uploadImageToSupabase } from '@/services/storage';
import { calculateDiscountPct } from '@/utils/commerce';
import { foodBagFormSchema } from '@/utils/validators';
import type { ImagePickerAsset } from 'expo-image-picker';

export default function AddFoodBagScreen() {
  const { merchantProfile } = useAuth();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bagKind, setBagKind] = useState<'mystery_bag' | 'individual'>('mystery_bag');
  const [retailPrice, setRetailPrice] = useState('15.00');
  const [salePrice, setSalePrice] = useState('4.50');
  const [stockQty, setStockQty] = useState('4');
  const [windowStart, setWindowStart] = useState('19:30');
  const [windowEnd, setWindowEnd] = useState('21:00');
  const [shelfCode, setShelfCode] = useState('A-1');
  const [weightKg, setWeightKg] = useState('2.0');
  const [selectedAsset, setSelectedAsset] = useState<ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!merchantProfile) return;
    MarketplaceService.getMerchantBusiness(merchantProfile.id).then((b) => setBusinessId(b?.id ?? null));
  }, [merchantProfile]);

  const pct = calculateDiscountPct(Number(retailPrice), Number(salePrice));

  const handleSave = async () => {
    if (!businessId) {
      Alert.alert('Business Missing', 'Complete your business profile first.');
      return;
    }
    const parsed = foodBagFormSchema.safeParse({
      title,
      description,
      bagKind,
      retailPriceEur: Number(retailPrice),
      salePriceEur: Number(salePrice),
      stockQty: Number(stockQty),
      pickupWindowStart: windowStart,
      pickupWindowEnd: windowEnd,
      shelfCode,
      foodWeightKg: Number(weightKg),
    });
    if (!parsed.success) {
      Alert.alert('Check Listing', parsed.error.issues[0]?.message ?? 'Invalid form values.');
      return;
    }
    setSaving(true);
    try {
      let uploadedCover: { storagePath: string; publicUrl: string } | undefined;
      if (selectedAsset) {
        uploadedCover = await uploadImageToSupabase('food-bag-images', businessId, selectedAsset);
      }
      await MarketplaceService.saveFoodBag(
        {
          business_id: businessId,
          title: parsed.data.title,
          description: parsed.data.description,
          bag_kind: parsed.data.bagKind,
          retail_price_eur: parsed.data.retailPriceEur,
          sale_price_eur: parsed.data.salePriceEur,
          stock_qty: parsed.data.stockQty,
          initial_stock_qty: parsed.data.stockQty,
          pickup_window_start: parsed.data.pickupWindowStart,
          pickup_window_end: parsed.data.pickupWindowEnd,
          shelf_code: parsed.data.shelfCode,
          food_weight_kg: parsed.data.foodWeightKg,
          co2_offset_kg: parsed.data.foodWeightKg * 2,
          is_active: parsed.data.stockQty > 0,
        },
        uploadedCover,
      );
      Alert.alert('Published!', `${parsed.data.title} (${pct}% off) is saved.`, [
        { text: 'OK', onPress: () => router.replace('/(merchant)/inventory') },
      ]);
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Unable to publish bag.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AppHeader title="Add Food Bag" subtitle={`Discount preview: -${pct}%`} showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.md }}>
          <View style={styles.photoRow}>
            <AppButton
              title="Library Photo"
              variant="outline"
              icon="image-outline"
              onPress={async () => {
                const a = await pickImageFromLibrary().catch((e) => {
                  Alert.alert('Permission', e.message);
                  return null;
                });
                if (a) setSelectedAsset(a);
              }}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Camera"
              variant="outline"
              icon="camera-outline"
              onPress={async () => {
                const a = await takePhotoWithCamera().catch((e) => {
                  Alert.alert('Permission', e.message);
                  return null;
                });
                if (a) setSelectedAsset(a);
              }}
              style={{ flex: 1 }}
            />
          </View>
          {selectedAsset ? (
            <Image source={{ uri: selectedAsset.uri }} style={styles.preview} resizeMode="cover" />
          ) : null}

          <View style={styles.photoRow}>
            {(['mystery_bag', 'individual'] as const).map((k) => (
              <Pressable
                key={k}
                onPress={() => setBagKind(k)}
                style={[styles.kindChip, bagKind === k && styles.kindActive]}
              >
                <Text style={[styles.kindText, bagKind === k && { color: Colors.white }]}>
                  {k === 'mystery_bag' ? 'Mystery Bag' : 'Individual Item'}
                </Text>
              </Pressable>
            ))}
          </View>

          <InputField label="Bag Title" placeholder="Daily Bake Surplus Bag" value={title} onChangeText={setTitle} />
          <InputField label="Description" multiline value={description} onChangeText={setDescription} placeholder="Warm sourdough loaves, koulouri, and pastries..." />
          <View style={styles.photoRow}>
            <View style={{ flex: 1 }}>
              <InputField label="Retail (€)" keyboardType="decimal-pad" value={retailPrice} onChangeText={setRetailPrice} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Sale (€)" keyboardType="decimal-pad" value={salePrice} onChangeText={setSalePrice} />
            </View>
          </View>
          <View style={styles.photoRow}>
            <View style={{ flex: 1 }}>
              <InputField label="Stock Qty" keyboardType="number-pad" value={stockQty} onChangeText={setStockQty} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Weight (kg)" keyboardType="decimal-pad" value={weightKg} onChangeText={setWeightKg} />
            </View>
          </View>
          <View style={styles.photoRow}>
            <View style={{ flex: 1 }}>
              <InputField label="Window Start" value={windowStart} onChangeText={setWindowStart} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Window End" value={windowEnd} onChangeText={setWindowEnd} />
            </View>
          </View>
          <InputField label="Shelf Code" value={shelfCode} onChangeText={setShelfCode} />
          <AppButton title="Publish Food Bag" variant="secondary" loading={saving} onPress={() => void handleSave()} />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  photoRow: { flexDirection: 'row', gap: Spacing.sm },
  preview: { width: '100%', height: 170, borderRadius: Radius.lg },
  kindChip: { flex: 1, paddingVertical: 10, borderRadius: Radius.pill, backgroundColor: Colors.surfaceContainer, alignItems: 'center' },
  kindActive: { backgroundColor: Colors.primary },
  kindText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
});
