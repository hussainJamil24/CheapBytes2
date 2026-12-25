import * as Location from 'expo-location';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Default center: Old Town Nicosia (Ledras Street)
export const NICOSIA_DEFAULT_COORDS: Coordinates = {
  latitude: 35.1725,
  longitude: 33.3623,
};

export async function getUserLocation(): Promise<{ coords: Coordinates; granted: boolean }> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    return { coords: NICOSIA_DEFAULT_COORDS, granted: false };
  }
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    coords: {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    },
    granted: true,
  };
}
