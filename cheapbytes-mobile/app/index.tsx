import { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/features/authentication/AuthContext';
import { BRAND_LOGO } from '@/constants/media';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

const ONBOARDING_KEY = 'cheapbytes_onboarding_seen_v1';

export default function SplashEntryScreen() {
  const { profile, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const timer = setTimeout(async () => {
      if (profile?.role === 'admin') {
        router.replace('/(admin)/dashboard');
        return;
      }
      if (profile?.role === 'merchant') {
        router.replace('/(merchant)/dashboard');
        return;
      }
      if (profile?.role === 'customer') {
        router.replace('/(customer)/explore');
        return;
      }
      const seen = await AsyncStorage.getItem(ONBOARDING_KEY).catch(() => null);
      if (seen === 'true') {
        router.replace('/(auth)/login');
      } else {
        router.replace('/(auth)/onboarding');
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [isLoading, profile]);

  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Image source={BRAND_LOGO} style={styles.logo} resizeMode="cover" />
      </View>
      <Text style={styles.brand}>CheapBytes</Text>
      <Text style={styles.tagline}>Cyprus Surplus Food Rescue</Text>
      <ActivityIndicator color={Colors.primary} size="small" style={{ marginTop: Spacing.xxl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  logoWrap: {
    width: 104,
    height: 104,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    backgroundColor: Colors.logoCream,
    marginBottom: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.outlineVariant,
  },
  logo: { width: '100%', height: '100%' },
  brand: { ...Typography.h1, fontSize: 32, color: Colors.onSurface },
  tagline: { ...Typography.bodyMedium, color: Colors.primary, marginTop: 4 },
});
