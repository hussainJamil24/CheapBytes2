import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { merchantRegisterSchema } from '@/utils/validators';

const CITIES = ['Nicosia', 'Limassol', 'Larnaca', 'Paphos'] as const;

export default function MerchantRegisterScreen() {
  const { signUpMerchant, isConfigured } = useAuth();
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [vatNumber, setVatNumber] = useState('CY');
  const [phone, setPhone] = useState('+357 ');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState<(typeof CITIES)[number]>('Nicosia');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const parsed = merchantRegisterSchema.safeParse({
      ownerName,
      businessName,
      branchName,
      vatNumber,
      phone,
      email,
      address,
      city,
      password,
    });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v?.[0]])));
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signUpMerchant(parsed.data);
      Alert.alert(
        'Partner Application Submitted',
        'Your Cyprus business application is pending administrator verification. Once approved, your surplus bags go live.',
        [{ text: 'Merchant Login', onPress: () => router.replace('/(auth)/merchant-login') }],
      );
    } catch (err) {
      Alert.alert('Application Error', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Merchant Registration" subtitle="Partner with CheapBytes Cyprus (75% payout)" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        <Card style={{ gap: Spacing.md }}>
          <InputField label="Owner / Manager Name" value={ownerName} onChangeText={setOwnerName} error={errors.ownerName} />
          <InputField label="Business Name" placeholder="Zorbas Bakeries" value={businessName} onChangeText={setBusinessName} error={errors.businessName} />
          <InputField label="Branch Name" placeholder="Ledras Branch" value={branchName} onChangeText={setBranchName} error={errors.branchName} />
          <InputField label="Cyprus VAT Number" placeholder="CY10293848L" autoCapitalize="characters" value={vatNumber} onChangeText={setVatNumber} error={errors.vatNumber} />
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>City</Text>
            <View style={styles.row}>
              {CITIES.map((c) => (
                <Pressable key={c} onPress={() => setCity(c)} style={[styles.chip, city === c && styles.chipActive]}>
                  <Text style={[styles.chipText, city === c && { color: Colors.white }]}>{c}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <InputField label="Street Address" placeholder="Ledra St 142, Nicosia 1011" value={address} onChangeText={setAddress} error={errors.address} />
          <InputField label="Business Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} error={errors.phone} />
          <InputField label="Business Email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} error={errors.email} />
          <InputField label="Password" secureTextEntry value={password} onChangeText={setPassword} error={errors.password} />
          <AppButton title="Submit Partner Application" onPress={() => void handleSubmit()} loading={loading} icon="storefront-outline" />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
});
