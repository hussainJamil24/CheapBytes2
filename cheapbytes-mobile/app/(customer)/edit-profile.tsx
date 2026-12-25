import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppHeader, Card, InputField, Screen } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/features/authentication/AuthContext';
import { pickImageFromLibrary, uploadImageToSupabase } from '@/services/storage';

const CITIES = ['Nicosia', 'Limassol', 'Larnaca', 'Paphos'] as const;

export default function EditProfileScreen() {
  const { profile, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [city, setCity] = useState(profile?.city ?? 'Nicosia');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '');
  const [saving, setSaving] = useState(false);

  const handlePickAvatar = async () => {
    if (!profile) return;
    try {
      const asset = await pickImageFromLibrary();
      if (!asset) return;
      const uploaded = await uploadImageToSupabase('avatars', profile.id, asset);
      setAvatarUrl(uploaded.publicUrl);
    } catch (err) {
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Unable to upload avatar.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        avatar_url: avatarUrl || null,
      });
      Alert.alert('Saved', 'Your profile has been updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (err) {
      Alert.alert('Save Failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AppHeader title="Edit Profile" showBack />
      <Screen edges={['bottom', 'left', 'right']}>
        <Card style={{ gap: Spacing.md }}>
          <Pressable onPress={() => void handlePickAvatar()} style={styles.avatarBtn}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={{ color: Colors.primary, fontWeight: '700' }}>Upload Photo</Text>
              </View>
            )}
          </Pressable>
          <InputField label="Full Name" value={fullName} onChangeText={setFullName} />
          <InputField label="Cyprus Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          <View style={styles.row}>
            {CITIES.map((c) => (
              <Pressable key={c} onPress={() => setCity(c)} style={[styles.chip, city === c && styles.chipActive]}>
                <Text style={[styles.chipText, city === c && { color: Colors.white }]}>{c}</Text>
              </Pressable>
            ))}
          </View>
          <AppButton title="Save Changes" loading={saving} onPress={() => void handleSave()} />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  avatarBtn: { alignSelf: 'center', marginBottom: Spacing.sm },
  avatar: { width: 92, height: 92, borderRadius: 46 },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: Colors.surfaceContainer },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.onSurfaceVariant },
});
