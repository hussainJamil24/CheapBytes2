import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, Card, ConfigBanner, InputField, Screen } from '@/components/ui';
import { useAuth } from '@/features/authentication/AuthContext';
import { BRAND_LOGO } from '@/constants/media';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { loginSchema } from '@/utils/validators';

export default function CustomerLoginScreen() {
  const { signIn, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ email: f.email?.[0], password: f.password?.[0] });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const profile = await signIn(parsed.data.email, parsed.data.password);
      if (profile.role === 'admin') router.replace('/(admin)/dashboard');
      else if (profile.role === 'merchant') router.replace('/(merchant)/dashboard');
      else router.replace('/(customer)/explore');
    } catch (err) {
      Alert.alert('Sign In Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen contentStyle={styles.wrap}>
      <View style={styles.brandBlock}>
        <Image source={BRAND_LOGO} style={styles.logo} />
        <Text style={Typography.h1}>Welcome back</Text>
        <Text style={styles.sub}>Sign in to rescue daily surplus across Cyprus.</Text>
      </View>

      {!isConfigured && <ConfigBanner />}

      <Card style={styles.form}>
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
        <InputField
          label="Password"
          icon="lock-closed-outline"
          secureTextEntry
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />
        <Pressable onPress={() => router.push('/(auth)/forgot-password')} style={{ alignSelf: 'flex-end' }}>
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        <AppButton title="Sign In" onPress={() => void handleLogin()} loading={loading} />
      </Card>

      <View style={styles.linksRow}>
        <Text style={styles.muted}>New to CheapBytes?</Text>
        <Pressable onPress={() => router.push('/(auth)/register-customer')}>
          <Text style={styles.linkBold}>Create Customer Account</Text>
        </Pressable>
      </View>

      <View style={styles.portalLinks}>
        <AppButton
          title="Merchant Portal Login"
          variant="outline"
          icon="storefront-outline"
          onPress={() => router.push('/(auth)/merchant-login')}
        />
        <AppButton
          title="Administrator Login"
          variant="ghost"
          icon="shield-checkmark-outline"
          onPress={() => router.push('/(auth)/admin-login')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: 'center', gap: Spacing.lg, paddingTop: Spacing.xxxl },
  brandBlock: { alignItems: 'center', gap: 6 },
  logo: { width: 76, height: 76, borderRadius: Radius.xl, marginBottom: Spacing.xs },
  sub: { ...Typography.body, color: Colors.onSurfaceVariant, textAlign: 'center' },
  form: { gap: Spacing.md },
  link: { fontSize: 13, fontWeight: '700', color: Colors.secondary },
  linkBold: { fontSize: 14, fontWeight: '800', color: Colors.primary },
  linksRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  muted: { fontSize: 14, color: Colors.onSurfaceVariant },
  portalLinks: { gap: Spacing.xs, marginTop: Spacing.sm },
});
