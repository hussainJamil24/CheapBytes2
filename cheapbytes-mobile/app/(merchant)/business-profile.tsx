import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, InputField, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness } from '@/types/database';

export default function MerchantBusinessProfileScreen() {
  const { merchantProfile } = useAuth();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [windowStart, setWindowStart] = useState('19:30');
  const [windowEnd, setWindowEnd] = useState('21:00');
  const [parkingNote, setParkingNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!merchantProfile) return;
    MarketplaceService.getMerchantBusiness(merchantProfile.id).then((biz) => {
      if (!biz) return;
      setBusiness(biz);
      setName(biz.name);
      setBranch(biz.branch_name);
      setAddress(biz.address);
      setPhone(biz.phone ?? '');
      setWindowStart(biz.pickup_window_start);
      setWindowEnd(biz.pickup_window_end);
      setParkingNote(biz.parking_note ?? '');
    });
  }, [merchantProfile]);

  const handleSave = async () => {
    if (!merchantProfile || !business) return;
    setSaving(true);
    try {
      await MarketplaceService.upsertBusiness({
        id: business.id,
        merchant_id: merchantProfile.id,
        name: name.trim(),
        branch_name: branch.trim(),
        address: address.trim(),
        phone: phone.trim(),
        pickup_window_start: windowStart.trim(),
        pickup_window_end: windowEnd.trim(),
        parking_note: parkingNote.trim(),
      });
      Alert.alert('Saved', 'Business profile updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AppHeader title="Business Profile" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.md }}>
          <InputField label="Business Name" value={name} onChangeText={setName} />
          <InputField label="Branch Name" value={branch} onChangeText={setBranch} />
          <InputField label="Address" value={address} onChangeText={setAddress} />
          <InputField label="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          <InputField label="Pickup Window Start (HH:MM)" value={windowStart} onChangeText={setWindowStart} />
          <InputField label="Pickup Window End (HH:MM)" value={windowEnd} onChangeText={setWindowEnd} />
          <InputField label="Parking / Entrance Note" value={parkingNote} onChangeText={setParkingNote} />
          <AppButton title="Save Business Profile" loading={saving} onPress={() => void handleSave()} />
        </Card>
      </Screen>
    </>
  );
}
