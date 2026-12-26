import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { useCart } from '@/features/orders/CartContext';
import { t } from '@/utils/i18n';

export default function CustomerTabsLayout() {
  const { language } = useAuth();
  const { itemCount } = useCart();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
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
        name="explore"
        options={{
          title: t(language, 'explore'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="storefront-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t(language, 'map'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t(language, 'cart'),
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: Colors.secondary, color: Colors.white },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bag-handle-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t(language, 'orders'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t(language, 'profile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={typeof color === 'string' ? color : Colors.outline} />
          ),
        }}
      />

      {/* Hidden pushed / modal routes inside customer group */}
      <Tabs.Screen name="community" options={{ href: null }} />
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="bag/[id]" options={{ href: null }} />
      <Tabs.Screen name="checkout" options={{ href: null }} />
      <Tabs.Screen name="order-confirmation" options={{ href: null }} />
      <Tabs.Screen name="qr-pass/[id]" options={{ href: null }} />
      <Tabs.Screen name="order/[id]" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="edit-profile" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="help" options={{ href: null }} />
    </Tabs>
  );
}