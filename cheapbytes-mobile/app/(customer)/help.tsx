import { Alert, Linking, StyleSheet, Text } from 'react-native';
import { AppButton, AppHeader, Card, Screen } from '@/components/ui';
import { Colors, Spacing, Typography } from '@/constants/theme';

export default function HelpSupportScreen() {
  return (
    <>
      <AppHeader title="Help & Support" subtitle="CheapBytes Cyprus Support Desk" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.sm }}>
          <Text style={Typography.title}>How does a Mystery Bag work?</Text>
          <Text style={[Typography.body, { color: Colors.onSurfaceVariant }]}>
            Partner bakeries, cafés, and taverns pack fresh unsold food at the end of the day at 50–75% off regular retail value. Exact items vary daily based on surplus.
          </Text>
        </Card>

        <Card style={{ gap: Spacing.sm }}>
          <Text style={Typography.title}>Refund & Food Safety Guarantee</Text>
          <Text style={[Typography.body, { color: Colors.onSurfaceVariant }]}>
            All Cyprus partners hold EU 852/2004 sanitary compliance. If a store runs out or food quality does not meet our standards, contact us for a full refund.
          </Text>
        </Card>

        <AppButton
          title="Email Cyprus Support"
          icon="mail-outline"
          onPress={() =>
            Linking.openURL('mailto:support@cheapbytes.cy?subject=CheapBytes%20Support').catch(() =>
              Alert.alert('Email', 'support@cheapbytes.cy'),
            )
          }
        />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({});
