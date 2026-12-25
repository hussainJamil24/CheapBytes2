import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { customerRegisterSchema } from '@/utils/validators';

const CITIES = ['Nicosia', 'Limassol', 'Larnaca', 'Paphos'] as const;

export default function CustomerRegisterScreen() {
  const { signUpCustomer, isConfigured } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+357 ');
  const [city, setCity] = useState<(typeof CITIES)[number]>('Nicosia');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const parsed = customerRegisterSchema.safeParse({ fullName, email, phone, city, password });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({
        fullName: f.fullName?.[0],
        email: f.email?.[0],
        phone: f.phone?.[0],
        password: f.password?.[0],
      });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await signUpCustomer(parsed.data);
      Alert.alert(
        'Account Created',
        'Please confirm your email if required by your Supabase Auth settings, then sign in.',
        [{ text: 'Go to Login', onPress: () => router.replace('/(auth)/login') }],
      );
    } catch (err) {
      Alert.alert('Registration Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Customer Registration" subtitle="Join food rescuers across Cyprus" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        <Card style={styles.form}>
          <InputField
            label="Full Name"
            icon="person-outline"
            placeholder="Elena Michaelides"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
          />
          <InputField
            label="Cyprus Mobile Number (Optional)"
            icon="call-outline"
            keyboardType="phone-pad"
            placeholder="+357 99 123456"
            value={phone}
            onChangeText={setPhone}
            error={errors.phone}
          />
          <InputField
            label="Email Address"
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="elena@example.cy"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
          />
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Primary City in Cyprus</Text>
            <View style={styles.cityGrid}>
              {CITIES.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCity(c)}
                  style={[styles.cityChip, city === c && styles.cityChipActive]}
                >
                  <Text style={[styles.cityText, city === c && styles.cityTextActive]}>{c}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <InputField
            label="Password"
            icon="lock-closed-outline"
            secureTextEntry
            placeholder="Min 8 characters & 1 number"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
          />
          <AppButton
            title="Create Customer Account"
            variant="secondary"
            onPress={() => void handleRegister()}
            loading={loading}
          />
        </Card>
        <Pressable onPress={() => router.push('/(auth)/register-merchant')} style={styles.merchantLink}>
          <Text style={Typography.bodyMedium}>Own a bakery, café, or tavern? </Text>
          <Text style={[Typography.bodyMedium, { color: Colors.primary }]}>Register as Merchant</Text>
        </Pressable>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.md },
  label: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  cityChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  cityChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  cityText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
  cityTextActive: { color: Colors.white },
  merchantLink: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: Spacing.sm },
});
