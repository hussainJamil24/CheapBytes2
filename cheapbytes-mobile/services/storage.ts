import * as ImagePicker from 'expo-image-picker';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export type StorageBucket = 'food-bag-images' | 'avatars' | 'community-hauls' | 'merchant-kyc';

export async function pickImageFromLibrary(): Promise<ImagePicker.ImagePickerAsset | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Photo library permission is required to choose an image.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.82,
    aspect: [4, 3],
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return result.assets[0];
}

export async function takePhotoWithCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Camera permission is required to capture a photo.');
  }
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.82,
    aspect: [4, 3],
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return result.assets[0];
}

export async function uploadImageToSupabase(
  bucket: StorageBucket,
  folderPrefix: string,
  asset: ImagePicker.ImagePickerAsset,
): Promise<{ storagePath: string; publicUrl: string }> {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env to upload images.',
    );
  }

  const ext = asset.uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const storagePath = `${folderPrefix}/${filename}`;

  const response = await fetch(asset.uri);
  const blob = await response.blob();

  const { error } = await supabase.storage.from(bucket).upload(storagePath, blob, {
    contentType: asset.mimeType || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Image upload failed.');
  }

  if (bucket === 'merchant-kyc') {
    return { storagePath, publicUrl: storagePath };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
  return { storagePath, publicUrl: data.publicUrl };
}
