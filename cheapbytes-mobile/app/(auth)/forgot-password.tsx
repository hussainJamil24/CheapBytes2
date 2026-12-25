import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { Spacing } from '@/constants/theme';
import { forgotPasswordSchema } from '@/utils/validators';

export default function ForgotPasswordScreen() {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      Alert.alert('Invalid Email', parsed.error.issues[0]?.message ?? 'Enter a valid email.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(parsed.data.email);
      Alert.alert('Reset Link Sent', 'Check your inbox for a password reset link.', [
        { text: 'Back to Login', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Reset Failed', err instanceof Error ? err.message : 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Forgot Password" subtitle="Reset via Supabase Auth email" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        {!isConfigured && <ConfigBanner />}
        <Card style={{ gap: Spacing.md }}>
          <InputField
            label="Account Email"
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.cy"
            value={email}
            onChangeText={setEmail}
          />
          <AppButton title="Send Reset Link" onPress={() => void handleReset()} loading={loading} />
        </Card>
      </Screen>
    </>
  );
}
