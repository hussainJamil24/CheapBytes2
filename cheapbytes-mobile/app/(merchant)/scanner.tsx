import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppHeader, Card, ConfigBanner, InputField, Screen, StateView } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness } from '@/types/database';
import { parseQrPayload } from '@/utils/commerce';

export default function MerchantScannerScreen() {
  const { orderCode: initialCode } = useLocalSearchParams<{ orderCode?: string }>();
  const { merchantProfile, isConfigured } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [business, setBusiness] = useState<FoodBusiness | null>(null);
  const [pinInput, setPinInput] = useState(initialCode ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [scanLocked, setScanLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !merchantProfile) return;
    MarketplaceService.getMerchantBusiness(merchantProfile.id)
      .then(setBusiness)
      .catch(() => {});
  }, [isConfigured, merchantProfile]);

  const confirmOrder = useCallback(
    async (rawCode: string, method: 'qr_scan' | 'pin_entry') => {
      if (!isConfigured) {
        Alert.alert('Not Configured', 'Connect Supabase in .env to verify customer pickup passes.');
        return;
      }
      if (!business) {
        Alert.alert('Store Required', 'Set up your branch profile before scanning customer passes.');
        return;
      }

      const parsed = parseQrPayload(rawCode);
      const token = parsed?.pin ?? parsed?.orderCode ?? rawCode.trim();
      if (!token) {
        setError('Invalid QR code or pickup PIN. Enter a 4-digit PIN or #CB order code.');
        return;
      }

      try {
        setSubmitting(true);
        setError(null);
        const order = await MarketplaceService.confirmCollectionAtomic(token, business.id, method);
        router.replace({
          pathname: '/(merchant)/collection-confirm',
          params: {
            orderCode: order.order_code,
            customerName: order.customer?.full_name ?? 'Customer',
            method: method === 'qr_scan' ? 'QR Code Scan' : '4-Digit PIN Entry',
            totalEur: String(order.total_eur),
            payoutEur: String(order.merchant_payout_eur),
          },
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to confirm this collection pass.');
        setScanLocked(false);
      } finally {
        setSubmitting(false);
      }
    },
    [business, isConfigured],
  );

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanLocked || submitting) return;
    setScanLocked(true);
    confirmOrder(data, 'qr_scan');
  };

  return (
    <Screen scroll={false}>
      <AppHeader
        title="QR Collection Scanner"
        subtitle={business ? business.branch_name : 'Verify customer pickup passes'}
      />

      <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.content}>
        {!isConfigured ? <ConfigBanner /> : null}

        <Card style={styles.cameraCard}>
          {!permission ? (
            <StateView loading title="Checking camera" message="Preparing QR scanner permissions..." />
          ) : !permission.granted ? (
            <View style={styles.permissionBox}>
              <View style={styles.iconCircle}>
                <Ionicons name="camera-outline" size={30} color={Colors.secondary} />
              </View>
              <Text style={Typography.h3}>Camera Access Needed</Text>
              <Text style={styles.permText}>
                Allow camera access to scan customer CheapBytes QR pickup passes at the counter.
              </Text>
              <AppButton title="Grant Camera Permission" variant="secondary" onPress={requestPermission} />
            </View>
          ) : (
            <View style={styles.cameraWrap}>
              <CameraView
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={scanLocked ? undefined : handleBarcodeScanned}
              />
              <View style={styles.reticleOverlay}>
                <View style={styles.reticle} />
                <Text style={styles.reticleText}>
                  {submitting ? 'Verifying pass...' : 'Align customer QR code inside the frame'}
                </Text>
              </View>
            </View>
          )}
        </Card>

        <Card style={styles.manualCard}>
          <Text style={Typography.h3}>Manual 4-Digit PIN Fallback</Text>
          <Text style={styles.muted}>
            If a customer&apos;s screen is dimmed or damaged, enter their 4-digit PIN or #CB order code.
          </Text>
          <InputField
            label="Pickup PIN or Order Code"
            value={pinInput}
            onChangeText={(v) => {
              setPinInput(v);
              if (error) setError(null);
            }}
            placeholder="e.g. 4821 or #CB-4821-NIC"
            autoCapitalize="characters"
            icon="keypad-outline"
            error={error ?? undefined}
          />
          <AppButton
            title="Verify & Confirm Collection"
            variant="primary"
            icon="checkmark-circle-outline"
            loading={submitting}
            onPress={() => confirmOrder(pinInput, 'pin_entry')}
          />
        </Card>

        {scanLocked && !submitting ? (
          <AppButton
            title="Scan Another QR Code"
            variant="outline"
            icon="refresh-outline"
            onPress={() => setScanLocked(false)}
          />
        ) : null}
      </Screen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  cameraCard: { padding: 0, overflow: 'hidden' },
  cameraWrap: { height: 290, position: 'relative', backgroundColor: Colors.black },
  camera: { flex: 1 },
  reticleOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17, 17, 14, 0.25)',
    gap: Spacing.md,
  },
  reticle: {
    width: 190,
    height: 190,
    borderRadius: Radius.xl,
    borderWidth: 3,
    borderColor: Colors.logoCream,
  },
  reticleText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: 'rgba(28, 28, 24, 0.7)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  permissionBox: { padding: Spacing.xl, alignItems: 'center', gap: Spacing.sm },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    backgroundColor: Colors.secondaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permText: { fontSize: 13, color: Colors.onSurfaceVariant, textAlign: 'center', marginBottom: 4 },
  manualCard: { gap: Spacing.sm },
  muted: { fontSize: 13, color: Colors.onSurfaceVariant },
});
