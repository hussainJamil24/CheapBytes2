import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Card, ConfigBanner } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { getUserLocation, NICOSIA_DEFAULT_COORDS } from '@/services/location';
import { MarketplaceService } from '@/services/marketplace';
import type { FoodBusiness } from '@/types/database';
import { distanceKm } from '@/utils/commerce';

export default function CustomerMapDiscoveryScreen() {
  const { isConfigured } = useAuth();
  const [region, setRegion] = useState<Region>({
    latitude: NICOSIA_DEFAULT_COORDS.latitude,
    longitude: NICOSIA_DEFAULT_COORDS.longitude,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [businesses, setBusinesses] = useState<FoodBusiness[]>([]);
  const [selected, setSelected] = useState<FoodBusiness | null>(null);
  const [userCoords, setUserCoords] = useState(NICOSIA_DEFAULT_COORDS);

  useEffect(() => {
    getUserLocation().then(({ coords }) => {
      setUserCoords(coords);
      setRegion((prev) => ({ ...prev, latitude: coords.latitude, longitude: coords.longitude }));
    });
    if (isConfigured) {
      MarketplaceService.listBusinesses()
        .then((rows) => {
          setBusinesses(rows);
          if (rows[0]) setSelected(rows[0]);
        })
        .catch(() => {});
    }
  }, [isConfigured]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <MapView style={styles.map} region={region} showsUserLocation showsMyLocationButton>
        {businesses.map((biz) => (
          <Marker
            key={biz.id}
            coordinate={{ latitude: biz.latitude, longitude: biz.longitude }}
            title={biz.name}
            description={`${biz.pickup_window_start}–${biz.pickup_window_end}`}
            pinColor={selected?.id === biz.id ? Colors.secondary : Colors.primary}
            onPress={() => setSelected(biz)}
          />
        ))}
      </MapView>

      <View style={styles.topOverlay}>
        <View style={styles.topPill}>
          <Ionicons name="location" size={16} color={Colors.primary} />
          <Text style={Typography.bodyMedium}>
            {businesses.length} verified kitchens across Cyprus
          </Text>
        </View>
        {!isConfigured && (
          <View style={{ marginTop: Spacing.sm }}>
            <ConfigBanner />
          </View>
        )}
      </View>

      {selected && (
        <View style={styles.bottomSheet}>
          <Card style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <Badge label={selected.city} tone="olive" />
              <Text style={styles.distText}>
                {distanceKm(userCoords.latitude, userCoords.longitude, selected.latitude, selected.longitude)} km away
              </Text>
            </View>
            <Text style={Typography.h3}>{selected.name}</Text>
            <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]}>
              {selected.address} • Pickup {selected.pickup_window_start}–{selected.pickup_window_end}
            </Text>
            <Pressable
              onPress={() => router.push('/(customer)/explore')}
              style={styles.ctaBtn}
            >
              <Text style={styles.ctaText}>Browse Surplus Bags</Text>
              <Ionicons name="arrow-forward" size={16} color={Colors.white} />
            </Pressable>
          </Card>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  map: { flex: 1 },
  topOverlay: { position: 'absolute', top: Spacing.lg, left: Spacing.lg, right: Spacing.lg },
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceLowest,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  bottomSheet: { position: 'absolute', bottom: Spacing.lg, left: Spacing.lg, right: Spacing.lg },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  distText: { fontSize: 12, fontWeight: '700', color: Colors.secondary },
  ctaBtn: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ctaText: { color: Colors.white, fontSize: 14, fontWeight: '700' },
});
