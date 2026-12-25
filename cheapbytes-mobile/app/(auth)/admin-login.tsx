import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { Colors, Spacing } from '@/constants/theme';
import { loginSchema } from '@/utils/validators';

export default function AdminLoginScreen() {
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
      if (profile.role !== 'admin') {
        await signOut();
        Alert.alert('Restricted Console', 'Administrator privileges are required to sign in here.');
        return;
      }
      router.replace('/(admin)/dashboard');
    } catch (err) {
      Alert.alert('Login Failed', err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Administrator Login" subtitle="CheapBytes Cyprus Platform Console" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        <Card style={{ gap: Spacing.md }}>
          <InputField label="Admin Email" icon="shield-checkmark-outline" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <InputField label="Password" icon="lock-closed-outline" secureTextEntry value={password} onChangeText={setPassword} />
          <AppButton title="Open Admin Console" variant="secondary" onPress={() => void handleLogin()} loading={loading} />
        </Card>
        <Text style={styles.note}>Authorized administrators must also be listed in the Supabase admin_roles table.</Text>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  note: { textAlign: 'center', fontSize: 12, color: Colors.outline, marginTop: Spacing.sm },
});
