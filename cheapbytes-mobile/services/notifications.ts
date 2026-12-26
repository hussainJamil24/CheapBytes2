import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (Platform.OS === 'android' && finalStatus === 'granted') {
    await Notifications.setNotificationChannelAsync('pickups', {
      name: 'Pickup Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#426650',
    });
  }
  return finalStatus === 'granted';
}

export async function schedulePickupReminder(
  orderCode: string,
  businessName: string,
  pickupWindow: string,
  delaySeconds = 5,
): Promise<string | null> {
  const granted = await requestNotificationPermissions();
  if (!granted) return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Pickup Pass Ready • ${orderCode}`,
      body: `Head to ${businessName} during ${pickupWindow} with your QR code.`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: delaySeconds,
    },
  });
}

/**
 * NOTE: Remote push tokens via Expo Push Service require a Development Build (EAS)
 * and EXPO_PUBLIC_EAS_PROJECT_ID configured in .env.
 */
export async function registerForPushTokenAsync(): Promise<string | null> {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return null;
  const granted = await requestNotificationPermissions();
  if (!granted) return null;
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}
