import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import type { FoodBag } from '@/types/database';
import { formatEur } from '@/utils/commerce';

export function Screen({
  children,
  scroll = true,
  edges = ['top', 'left', 'right'],
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
  contentStyle?: ViewStyle;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  right,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {showBack && (
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
          </Pressable>
        )}
        <View style={styles.flex}>
          <Text style={Typography.h2} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? Colors.primary
      : variant === 'secondary'
        ? Colors.secondary
        : variant === 'danger'
          ? Colors.error
          : variant === 'outline'
            ? Colors.surfaceLowest
            : 'transparent';

  const fg =
    variant === 'outline'
      ? Colors.onSurface
      : variant === 'ghost'
        ? Colors.primary
        : Colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        variant === 'outline' && styles.buttonOutline,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Badge({
  label,
  tone = 'olive',
}: {
  label: string;
  tone?: 'olive' | 'terracotta' | 'neutral' | 'error' | 'success' | 'warning';
}) {
  const map = {
    olive: { bg: Colors.primaryFixed, fg: Colors.onPrimaryContainer },
    terracotta: { bg: Colors.secondaryFixed, fg: Colors.onSecondaryContainer },
    neutral: { bg: Colors.surfaceContainer, fg: Colors.onSurfaceVariant },
    error: { bg: Colors.errorContainer, fg: Colors.onErrorContainer },
    success: { bg: Colors.successBg, fg: Colors.success },
    warning: { bg: Colors.warningBg, fg: Colors.warning },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: map.bg }]}>
      <Text style={[styles.badgeText, { color: map.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function InputField({
  label,
  error,
  icon,
  style,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputBox, Boolean(error) && styles.inputBoxError]}>
        {icon ? <Ionicons name={icon} size={18} color={Colors.outline} /> : null}
        <TextInput
          placeholderTextColor={Colors.outline}
          style={[styles.input, style]}
          {...props}
        />
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function ConfigBanner() {
  return (
    <View style={styles.configBanner}>
      <Ionicons name="information-circle" size={20} color={Colors.warning} />
      <View style={styles.flex}>
        <Text style={styles.configTitle}>Supabase Credentials Required</Text>
        <Text style={styles.configBody}>
          Copy .env.example to .env and add your Supabase URL and anon key to enable live auth, orders, and storage.
        </Text>
      </View>
    </View>
  );
}

export function StateView({
  icon,
  title,
  message,
  actionTitle,
  onAction,
  loading = false,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionTitle?: string;
  onAction?: () => void;
  loading?: boolean;
}) {
  return (
    <View style={styles.stateWrap}>
      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} />
      ) : (
        <View style={styles.stateIcon}>
          <Ionicons name={icon ?? 'leaf-outline'} size={32} color={Colors.primary} />
        </View>
      )}
      <Text style={[Typography.h3, { textAlign: 'center', marginTop: Spacing.md }]}>{title}</Text>
      <Text style={styles.stateMessage}>{message}</Text>
      {actionTitle && onAction ? (
        <AppButton
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          style={{ marginTop: Spacing.lg, paddingHorizontal: Spacing.xxl }}
        />
      ) : null}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={Typography.h3}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function FoodBagCard({
  bag,
  onPress,
  onQuickAdd,
}: {
  bag: FoodBag;
  onPress: () => void;
  onQuickAdd?: () => void;
}) {
  const cover =
    bag.images?.find((i) => i.is_cover)?.public_url ??
    bag.images?.[0]?.public_url ??
    bag.business?.cover_image_url;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.bagCard, pressed && { opacity: 0.94 }]}>
      <View style={styles.bagImageWrap}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.bagImage} resizeMode="cover" />
        ) : (
          <View style={[styles.bagImage, styles.bagImageFallback]}>
            <Ionicons name="basket-outline" size={32} color={Colors.primary} />
          </View>
        )}
        <View style={styles.discountTag}>
          <Text style={styles.discountTagText}>-{bag.discount_pct}%</Text>
        </View>
        <View style={styles.stockTag}>
          <Text style={styles.stockTagText}>{bag.stock_qty} left</Text>
        </View>
      </View>

      <View style={styles.bagBody}>
        <Text style={styles.bagMerchant} numberOfLines={1}>
          {bag.business?.name ?? 'Partner Bakery'} • {bag.business?.city ?? 'Cyprus'}
        </Text>
        <Text style={Typography.title} numberOfLines={1}>
          {bag.title}
        </Text>
        <View style={styles.bagMetaRow}>
          <Ionicons name="time-outline" size={13} color={Colors.outline} />
          <Text style={styles.bagMetaText}>
            {bag.pickup_date_label} {bag.pickup_window_start}–{bag.pickup_window_end}
          </Text>
        </View>
        <View style={styles.bagPriceRow}>
          <View style={styles.priceGroup}>
            <Text style={styles.salePrice}>{formatEur(Number(bag.sale_price_eur))}</Text>
            <Text style={styles.retailPrice}>{formatEur(Number(bag.retail_price_eur))}</Text>
          </View>
          {onQuickAdd ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onQuickAdd();
              }}
              style={styles.quickAddBtn}
              accessibilityRole="button"
              accessibilityLabel={`Add ${bag.title} to cart`}
            >
              <Ionicons name="add" size={18} color={Colors.white} />
              <Text style={styles.quickAddText}>Add</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: Colors.surface },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl, gap: Spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(28, 28, 24, 0.06)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Colors.surfaceLowest,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(28, 28, 24, 0.06)',
    ...Shadows.card,
  },
  button: {
    minHeight: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  buttonOutline: {
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  buttonText: { fontSize: 15, fontWeight: '700' },
  badge: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '800' },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: Colors.onSurfaceVariant },
  inputBox: {
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceLowest,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  inputBoxError: { borderColor: Colors.error },
  input: { flex: 1, fontSize: 14, color: Colors.onSurface, paddingVertical: 10 },
  fieldError: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  configBanner: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.warningBg,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  configTitle: { fontSize: 13, fontWeight: '800', color: Colors.warning },
  configBody: { fontSize: 12, color: '#78350f', marginTop: 2 },
  stateWrap: { alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl, gap: 4 },
  stateIcon: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateMessage: {
    ...Typography.body,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionAction: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  bagCard: {
    backgroundColor: Colors.surfaceLowest,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(28, 28, 24, 0.06)',
    ...Shadows.card,
  },
  bagImageWrap: { height: 156, position: 'relative', backgroundColor: Colors.surfaceContainer },
  bagImage: { width: '100%', height: '100%' },
  bagImageFallback: { alignItems: 'center', justifyContent: 'center' },
  discountTag: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
  },
  discountTagText: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  stockTag: {
    position: 'absolute',
    bottom: Spacing.sm,
    right: Spacing.md,
    backgroundColor: 'rgba(28, 28, 24, 0.78)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
  },
  stockTagText: { color: Colors.white, fontSize: 11, fontWeight: '700' },
  bagBody: { padding: Spacing.md, gap: 4 },
  bagMerchant: { fontSize: 11, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase' },
  bagMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  bagMetaText: { fontSize: 12, color: Colors.onSurfaceVariant, fontWeight: '500' },
  bagPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  priceGroup: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
  salePrice: { fontSize: 19, fontWeight: '800', color: Colors.secondary },
  retailPrice: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.outline,
    textDecorationLine: 'line-through',
  },
  quickAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  quickAddText: { color: Colors.white, fontSize: 13, fontWeight: '700' },
});
