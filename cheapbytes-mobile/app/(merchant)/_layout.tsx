import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { t } from '@/utils/i18n';

export default function MerchantTabsLayout() {
  const { language } = useAuth();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.secondary,
        tabBarInactiveTintColor: Colors.outline,
        tabBarStyle: {
          backgroundColor: Colors.surfaceLowest,
          borderTopColor: 'rgba(28, 28, 24, 0.08)',
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: t(language, 'dashboard'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: t(language, 'inventory'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cube-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          title: t(language, 'scan'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="qr-code-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t(language, 'orders'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="clipboard-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t(language, 'reports'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />

      {/* Hidden secondary routes */}
      <Tabs.Screen name="business-profile" options={{ href: null }} />
      <Tabs.Screen name="add-bag" options={{ href: null }} />
      <Tabs.Screen name="edit-bag/[id]" options={{ href: null }} />
      <Tabs.Screen name="listings" options={{ href: null }} />
      <Tabs.Screen name="order/[id]" options={{ href: null }} />
      <Tabs.Screen name="collection-confirm" options={{ href: null }} />
      <Tabs.Screen name="revenue" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
