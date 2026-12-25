import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton, AppHeader, Card, Screen } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { requestNotificationPermissions } from '@/services/notifications';

export default function CustomerSettingsScreen() {
  const { language, setLanguage } = useAuth();
  const [pickupAlerts, setPickupAlerts] = useState(true);

  return (
    <>
      <AppHeader title="Settings" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.md }}>
          <Text style={Typography.title}>Language / Γλώσσα</Text>
          <View style={styles.row}>
            <AppButton
              title="English"
              variant={language === 'en' ? 'primary' : 'outline'}
              onPress={() => void setLanguage('en')}
              style={{ flex: 1 }}
            />
            <AppButton
              title="Ελληνικά"
              variant={language === 'el' ? 'primary' : 'outline'}
              onPress={() => void setLanguage('el')}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        <Card style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={Typography.title}>Pickup & Flash Alerts</Text>
            <Text style={[Typography.caption, { color: Colors.onSurfaceVariant }]}>
              Local notifications before evening pickup windows open
            </Text>
          </View>
          <Switch
            value={pickupAlerts}
            onValueChange={async (v) => {
              if (v) await requestNotificationPermissions();
              setPickupAlerts(v);
            }}
            trackColor={{ true: Colors.primary, false: Colors.outlineVariant }}
          />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
