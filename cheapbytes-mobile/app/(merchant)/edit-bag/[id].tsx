import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppButton, AppHeader, Card, InputField, Screen, StateView } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBag } from '@/types/database';

export default function EditFoodBagScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [bag, setBag] = useState<FoodBag | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [shelfCode, setShelfCode] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    MarketplaceService.getFoodBagById(id).then((b) => {
      if (!b) return;
      setBag(b);
      setTitle(b.title);
      setDescription(b.description);
      setSalePrice(String(b.sale_price_eur));
      setStockQty(String(b.stock_qty));
      setShelfCode(b.shelf_code);
    });
  }, [id]);

  const handleSave = async () => {
    if (!bag) return;
    setSaving(true);
    try {
      await MarketplaceService.saveFoodBag({
        id: bag.id,
        business_id: bag.business_id,
        title: title.trim(),
        description: description.trim(),
        sale_price_eur: Number(salePrice),
        stock_qty: Math.max(0, parseInt(stockQty, 10) || 0),
        shelf_code: shelfCode.trim(),
      });
      Alert.alert('Updated', 'Food bag updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to update bag.');
    } finally {
      setSaving(false);
    }
  };

  if (!bag) {
    return (
      <>
        <AppHeader title="Edit Food Bag" showBack />
        <StateView loading title="Loading listing..." message="Fetching bag details." />
      </>
    );
  }

  return (
    <>
      <AppHeader title="Edit Food Bag" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.md }}>
          <InputField label="Title" value={title} onChangeText={setTitle} />
          <InputField label="Description" multiline value={description} onChangeText={setDescription} />
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            <View style={{ flex: 1 }}>
              <InputField label="Sale Price (€)" keyboardType="decimal-pad" value={salePrice} onChangeText={setSalePrice} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Stock Qty" keyboardType="number-pad" value={stockQty} onChangeText={setStockQty} />
            </View>
          </View>
          <InputField label="Shelf Code" value={shelfCode} onChangeText={setShelfCode} />
          <AppButton title="Save Changes" loading={saving} onPress={() => void handleSave()} />
        </Card>
      </Screen>
    </>
  );
}
