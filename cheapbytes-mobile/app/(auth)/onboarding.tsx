import { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui';
import { SAMPLE_FOOD_PHOTOS } from '@/constants/media';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

const { width } = Dimensions.get('window');
const ONBOARDING_KEY = 'cheapbytes_onboarding_seen_v1';

const SLIDES = [
  {
    id: '1',
    icon: 'basket-outline' as const,
    title: 'Rescue Fresh Surplus Across Cyprus',
    body: 'Save up to 70% on daily artisan loaves, halloumi pies, pastries, and meze boxes from local bakeries and taverns.',
    image: SAMPLE_FOOD_PHOTOS.zorbasSpread,
    badge: 'Nicosia • Limassol • Larnaca • Paphos',
  },
  {
    id: '2',
    icon: 'qr-code-outline' as const,
    title: 'One-Tap Reserve & QR Pickup Pass',
    body: 'Reserve your mystery bag in seconds, pick up during the evening slot, and verify at the counter with your QR code or 4-digit PIN.',
    image: SAMPLE_FOOD_PHOTOS.medLunch,
    badge: 'Zero platform eco-fees',
  },
  {
    id: '3',
    icon: 'leaf-outline' as const,
    title: 'Track Every Kilogram You Save',
    body: 'Grow your Cyprus impact score, cut landfill CO₂e, and share your rescued hauls with the local community.',
    image: SAMPLE_FOOD_PHOTOS.croissants,
    badge: 'Troodos Reforestation Rewards',
  },
];

export default function OnboardingScreen() {
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const finish = async (target: '/(auth)/login' | '/(auth)/register-customer') => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true').catch(() => {});
    router.replace(target);
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      void finish('/(auth)/register-customer');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brandText}>CheapBytes Cyprus</Text>
        <Pressable onPress={() => void finish('/(auth)/login')} hitSlop={10}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <View style={styles.imageCard}>
              <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
              <View style={styles.pill}>
                <Ionicons name={item.icon} size={14} color={Colors.onPrimaryContainer} />
                <Text style={styles.pillText}>{item.badge}</Text>
              </View>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>
        <AppButton
          title={activeIndex === SLIDES.length - 1 ? 'Create Free Account' : 'Next'}
          onPress={handleNext}
          icon={activeIndex === SLIDES.length - 1 ? 'arrow-forward' : undefined}
        />
        <AppButton
          title="I already have an account"
          variant="ghost"
          onPress={() => void finish('/(auth)/login')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  brandText: { ...Typography.title, color: Colors.primary },
  skipText: { ...Typography.bodyMedium, color: Colors.outline },
  slide: { width, paddingHorizontal: Spacing.xl, justifyContent: 'center', gap: Spacing.md },
  imageCard: {
    height: 300,
    borderRadius: Radius.xxl,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: Spacing.sm,
  },
  image: { width: '100%', height: '100%' },
  pill: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  pillText: { fontSize: 12, fontWeight: '800', color: Colors.onPrimaryContainer },
  title: { ...Typography.h1, textAlign: 'center', color: Colors.onSurface },
  body: {
    ...Typography.body,
    textAlign: 'center',
    color: Colors.onSurfaceVariant,
    paddingHorizontal: Spacing.sm,
  },
  footer: { padding: Spacing.xl, gap: Spacing.sm },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: Spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.outlineVariant },
  dotActive: { width: 24, backgroundColor: Colors.primary },
});
