import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { Colors, Spacing } from '@/constants/theme';
import { loginSchema } from '@/utils/validators';

export default function MerchantLoginScreen() {
  const { signIn, signOut, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      Alert.alert('Check Input', parsed.error.issues[0]?.message ?? 'Invalid credentials.');
      return;
    }
    setLoading(true);
    try {
      const profile = await signIn(parsed.data.email, parsed.data.password);
      if (profile.role !== 'merchant' && profile.role !== 'admin') {
        await signOut();
        Alert.alert('Partner Access Only', 'This account is registered as a customer.');
        return;
      }
      router.replace('/(merchant)/dashboard');
    } catch (err) {
      Alert.alert('Login Failed', err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Merchant Login" subtitle="Bakeries, cafés & tavern partners" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        <Card style={{ gap: Spacing.md }}>
          <InputField label="Business Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <InputField label="Password" icon="lock-closed-outline" secureTextEntry value={password} onChangeText={setPassword} />
          <AppButton title="Sign In to Partner Portal" onPress={() => void handleLogin()} loading={loading} icon="storefront-outline" />
          <AppButton title="Register Your Food Business" variant="outline" onPress={() => router.push('/(auth)/register-merchant')} />
        </Card>
        <Text style={styles.note}>Partners receive 75% net payout on every surplus bag rescued.</Text>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  note: { textAlign: 'center', fontSize: 12, color: Colors.outline, marginTop: Spacing.sm },
});
